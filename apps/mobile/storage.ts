import { openDatabaseAsync } from 'expo-sqlite';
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
