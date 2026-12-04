import { openDatabaseAsync } from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import { emptyPractice, reconcile, transferGuestDay } from '@repo/shared';
import type { Catalogs, CatalogSnapshot, CatalogStorage, PracticeState, PracticeUpdate } from '@repo/shared';

let database: ReturnType<typeof openDatabaseAsync> | undefined;
function openStorage() {
  database ??= (async () => {
    const db = await openDatabaseAsync('dhamma-vijaya.db');
    try {
      await db.execAsync('CREATE TABLE IF NOT EXISTS app_storage (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    } catch (error) {
      await db.closeAsync();
      throw error;
    }
    return db;
  })().catch(error => {
    database = undefined;
    throw error;
  });
  return database;
}

let lastWrite = Promise.resolve<unknown>(undefined);
function queueWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = lastWrite.then(write);
  lastWrite = result.catch(() => {});
  return result;
}

const upsert = 'INSERT INTO app_storage (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value';
const catalogKey = (origin: string, kind: keyof Catalogs) => JSON.stringify(['catalog', origin, kind]);

export type DownloadRecord = { bookId: string; uri: string; bytes: number; sha256: string; version: string; updatedAt: number };
let downloadsDirectory: Directory | undefined;
function getDownloadsDirectory() {
  downloadsDirectory ??= new Directory(Paths.document, 'books');
  if (!downloadsDirectory.exists) downloadsDirectory.create({ idempotent: true, intermediates: true });
  return downloadsDirectory;
}

export async function getDownloadedBook(bookId: string): Promise<DownloadRecord | null> {
  const db = await openStorage();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_storage WHERE key = ?', `download:${bookId}`);
  if (!row) return null;
  const record = JSON.parse(row.value) as DownloadRecord;
  const file = new File(record.uri);
  if (!file.exists) return null;
  if (await file.digest('SHA-256').catch(() => '') !== record.sha256) {
    await removeDownloadedBook(bookId);
    return null;
  }
  return record;
}

export async function listDownloadedBooks(): Promise<DownloadRecord[]> {
  const db = await openStorage();
  const rows = await db.getAllAsync<{ value: string }>("SELECT value FROM app_storage WHERE key LIKE 'download:%'");
  const records = rows.map(row => JSON.parse(row.value) as DownloadRecord);
  return records.filter(record => new File(record.uri).exists);
}

export async function saveDownloadedBook(record: DownloadRecord) {
  return queueWrite(async () => {
    const db = await openStorage();
    await db.runAsync(upsert, `download:${record.bookId}`, JSON.stringify(record));
  });
}

export async function removeDownloadedBook(bookId: string) {
  return queueWrite(async () => {
    const db = await openStorage();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_storage WHERE key = ?', `download:${bookId}`);
    if (row) {
      try { new File((JSON.parse(row.value) as DownloadRecord).uri).delete(); } catch { /* already absent */ }
    }
    await db.runAsync('DELETE FROM app_storage WHERE key = ?', `download:${bookId}`);
  });
}

export async function downloadBook(bookId: string, url: string, expectedBytes?: number, expectedSha256?: string,
  version = '1', onProgress?: (written: number, total?: number) => void, signal?: AbortSignal): Promise<DownloadRecord> {
  const existing = await getDownloadedBook(bookId);
  if (existing) return existing;
  if (signal?.aborted) throw new Error('DOWNLOAD_CANCELLED');
  const directory = getDownloadsDirectory();
  const temporary = new File(directory, `${bookId}.part`);
  const complete = new File(directory, `${bookId}.pdf`);
  const task = File.createDownloadTask(url, temporary, {
    signal,
    onProgress: progress => onProgress?.(progress.bytesWritten, progress.totalBytes || expectedBytes),
  });
  try {
    const result = await task.downloadAsync();
    if (!result) throw new Error('DOWNLOAD_EMPTY_FILE');
    const written = result.size ?? 0;
    if (!written) throw new Error('DOWNLOAD_EMPTY_FILE');
    if (expectedBytes && written !== expectedBytes) throw new Error('DOWNLOAD_SIZE_MISMATCH');
    const hash = await result.digest('SHA-256');
    if (expectedSha256 && hash.toLowerCase() !== expectedSha256.toLowerCase()) throw new Error('DOWNLOAD_CHECKSUM_MISMATCH');
    if (complete.exists) complete.delete();
    temporary.move(complete);
    const record: DownloadRecord = { bookId, uri: complete.uri, bytes: written, sha256: hash, version, updatedAt: Date.now() };
    await saveDownloadedBook(record);
    return record;
  } catch (error) {
    if (temporary.exists) temporary.delete();
    throw error;
  }
}

export function persistentPdfUri(uri: string) { return uri; }

export const localStorage: CatalogStorage & { updatePractice(update: PracticeUpdate, accountId?: string): Promise<PracticeState> } = {
  updatePractice(update, accountId) {
    const practiceKey = accountId ? `practice:${accountId}` : 'practice';
    return queueWrite(async () => {
      const db = await openStorage();
      let next!: PracticeState;
      await db.withExclusiveTransactionAsync(async transaction => {
        const row = await transaction.getFirstAsync<{ value: string }>(
          'SELECT value FROM app_storage WHERE key = ?', practiceKey,
        );
        const previous: PracticeState = row ? JSON.parse(row.value) : emptyPractice();
        next = update(previous);
        if (next !== previous) await transaction.runAsync(upsert, practiceKey, JSON.stringify(next));
      });
      return next;
    });
  },
  async readCatalog<K extends keyof Catalogs>(origin: string, kind: K): Promise<CatalogSnapshot<Catalogs[K]> | null> {
    const db = await openStorage();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_storage WHERE key = ?', catalogKey(origin, kind),
    );
    return row ? JSON.parse(row.value) : null;
  },
  writeCatalog(origin, kind, snapshot) {
    return queueWrite(async () => {
      const db = await openStorage();
      await db.runAsync(upsert, catalogKey(origin, kind), JSON.stringify(snapshot));
    });
  },
};

export function importGuestDay(accountId: string, day: string) {
  return queueWrite(async () => {
    const db = await openStorage();
    await db.withExclusiveTransactionAsync(async tx => {
      const accountKey = 'practice:' + accountId;
      const receipt = 'guest-import:' + accountId;
      const read = (key: string) => tx.getFirstAsync<{ value: string }>('SELECT value FROM app_storage WHERE key = ?', key);
      if (await read(receipt)) return;
      const guest = await read('practice');
      if (guest) {
        const account = await read(accountKey);
        const result = transferGuestDay(reconcile(JSON.parse(guest.value), Date.now()),
          account ? JSON.parse(account.value) : emptyPractice(), day);
        await tx.runAsync(upsert, accountKey, JSON.stringify(result.account));
        await tx.runAsync(upsert, 'practice', JSON.stringify(result.guest));
      }
      await tx.runAsync(upsert, receipt, day);
    });
  });
}
