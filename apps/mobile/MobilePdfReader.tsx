import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { burmeseNumber, colors, radii, spacing, touchTargets, typography, type Book } from '@repo/shared';
import GlassButton from './GlassButton';
import IconButton, { type ActionIcon } from './IconButton';
import { ReaderSkeleton } from './BookLoading';
import { pdfReaderHtml } from './pdfReaderHtml';

import pdfLibrary from './assets/pdfjs/pdf.min.pdfjs';
import pdfWorker from './assets/pdfjs/pdf.worker.min.pdfjs';

const chunkSize = 128 * 1024;

let viewerFile: Promise<string> | undefined;
function prepareViewer() {
  viewerFile ??= (async () => {
    const directory = new Directory(Paths.cache, 'pdf-viewer');
    directory.create({ idempotent: true, intermediates: true });
    const assets = await Promise.all([Asset.fromModule(pdfLibrary).downloadAsync(), Asset.fromModule(pdfWorker).downloadAsync()]);
    const [library, worker] = await Promise.all(assets.map(asset => {
      if (!asset.localUri) throw new Error('PDF viewer asset unavailable');
      return new File(asset.localUri).base64();
    }));
    const html = new File(directory, 'index.html');
    html.create({ overwrite: true });
    html.write(pdfReaderHtml(library, worker));
    return html.uri;
  })().catch(error => {
    viewerFile = undefined;
    throw error;
  });
  return viewerFile;
}

type PreparedPdf = { viewer: string; pdf: File; size: number };
type ViewerMessage =
  | { type: 'ready' | 'error' }
  | { type: 'range'; begin: number; end: number }
  | { type: 'page'; page: number; total: number };

const copy = {
  my: {
    close: 'ပိတ်ရန်', loading: 'PDF ဖွင့်နေသည်…', error: 'PDF ဖွင့်၍ မရပါ။', retry: 'ပြန်စမ်းမည်',
    previous: 'ယခင်စာမျက်နှာ', next: 'နောက်စာမျက်နှာ', page: 'စာမျက်နှာနံပါတ်', go: 'သွားမည်', zoomOut: 'ချုံ့ရန်', zoomIn: 'ချဲ့ရန်',
    actions: 'ဖတ်ရှုမှု မှတ်တမ်းတင်ရန်', finish: 'ဖတ်ပြီး ပိတ်မည်', write: 'Journal မှာ မှတ်စုရေးမည်',
    memo: 'ဖတ်ပြီး မှတ်သားမိတာ', save: 'Journal မှာ သိမ်းမည်', cancel: 'မလုပ်တော့ပါ', saveError: 'မှတ်တမ်းသိမ်း၍ မရပါ။ ပြန်စမ်းပါ။',
  },
  en: {
    close: 'Close', loading: 'Opening PDF…', error: 'Unable to open this PDF.', retry: 'Try again',
    previous: 'Previous page', next: 'Next page', page: 'Page number', go: 'Go', zoomOut: 'Zoom out', zoomIn: 'Zoom in',
    actions: 'Reading actions', finish: 'Finish reading and close', write: 'Write a Journal note',
    memo: 'Reading note', save: 'Save to Journal', cancel: 'Cancel', saveError: 'Unable to save your reading record. Try again.',
  },
};

export default function MobilePdfReader({ book, my, onClose, onRecord }: {
  book: Book;
  my: boolean;
  onClose: () => void;
  onRecord: (book: Book, note: string) => Promise<boolean>;
}) {
  const t = copy[my ? 'my' : 'en'];
  const browser = useRef<WebView<unknown>>(null);
  const savingRef = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [prepared, setPrepared] = useState<PreparedPdf>();
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageInput, setPageInput] = useState('1');
  const [editingPage, setEditingPage] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [panel, setPanel] = useState<'closed' | 'actions' | 'memo'>('closed');
  const [memo, setMemo] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      if (active) setFailed(true);
    }, 60_000);
    const temporary = book.url.startsWith('file:') ? undefined : new File(Paths.cache, `reader-${encodeURIComponent(book.id)}-${Date.now()}.pdf`);
    function discard() {
      if (temporary?.exists) temporary.delete();
    }

    async function prepare() {
      const pdf = temporary
        ? await File.createDownloadTask(book.url, temporary, { signal: controller.signal, onProgress: progress => {
          if (active) setLoadProgress(progress.totalBytes ? Math.min(100, Math.round(progress.bytesWritten / progress.totalBytes * 100)) : null);
        } }).downloadAsync()
        : new File(book.url);
      if (!pdf) throw new Error('PDF download returned no file');
      if (!active || controller.signal.aborted) {
        discard();
        return;
      }
      const size = pdf.size ?? 0;
      const handle = pdf.open();
      try {
        const header = await handle.readBytes(Math.min(size, 1024));
        if (!String.fromCharCode(...header).includes('%PDF-')) throw new Error('Invalid PDF');
      } finally {
        handle.close();
      }
      const viewer = await prepareViewer();
      if (active && !controller.signal.aborted) setPrepared({ viewer, pdf, size });
    }

    void prepare().catch(() => { if (active) setFailed(true); }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
      discard();
    };
  }, [book.id, book.url, attempt]);

  useEffect(() => {
    if (!prepared || total || failed) return;
    const timeout = setTimeout(() => setFailed(true), 45_000);
    return () => clearTimeout(timeout);
  }, [prepared, total, failed]);

  async function receive(event: WebViewMessageEvent) {
    const view = browser.current;
    if (!view || !prepared) return;
    try {
      const message = JSON.parse(event.nativeEvent.data) as ViewerMessage;
      switch (message.type) {
        case 'ready':
          view.injectJavaScript(`window.reader.open(${prepared.size}, ${JSON.stringify(book.id)}); true;`);
          break;
        case 'page':
          if (Number.isInteger(message.page) && Number.isInteger(message.total) && message.page > 0 && message.total >= message.page) {
            setTotal(message.total);
            setPage(message.page);
            setPageInput(String(message.page));
          }
          break;
        case 'range': {
          const { begin, end } = message;
          if (!Number.isSafeInteger(begin) || !Number.isSafeInteger(end) || begin < 0 || end <= begin || end > prepared.size) throw new Error('Invalid PDF range');
          for (let offset = begin; offset < end && browser.current === view; offset += chunkSize) {
            const base64 = await readAsStringAsync(prepared.pdf.uri, {
              encoding: 'base64', position: offset, length: Math.min(chunkSize, end - offset),
            });
            if (browser.current !== view) return;
            view.injectJavaScript(`window.reader.bytes(${begin}, ${offset}, ${end}, ${JSON.stringify(base64)}); true;`);
          }
          break;
        }
        case 'error':
          setFailed(true);
          break;
      }
    } catch {
      if (browser.current === view) setFailed(true);
    }
  }

  function go(target: number) {
    if (!Number.isInteger(target) || target < 1 || target > total) {
      setPageInput(String(page));
      return;
    }
    if (target === page) {
      setPageInput(String(page));
      return;
    }
    browser.current?.injectJavaScript(`window.reader.go(${target}); true;`);
  }

  function zoom(delta: number) {
    browser.current?.injectJavaScript(`window.reader.zoom(${delta}); true;`);
  }

  function retry() {
    setPrepared(undefined);
    setTotal(0);
    setPage(1);
    setPageInput('1');
    setFailed(false);
    setAttempt(previous => previous + 1);
  }

  function dismiss() {
    if (savingRef.current) return;
    Keyboard.dismiss();
    if (panel !== 'closed') {
      setPanel('closed');
      setSaveError(false);
    } else {
      onClose();
    }
  }

  async function record(note: string) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      if (await onRecord(book, note)) {
        Keyboard.dismiss();
        onClose();
      } else {
        setSaveError(true);
      }
    } catch {
      setSaveError(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const controlsReady = total > 0 && !failed;
  return <Modal animationType="slide" onRequestClose={dismiss}>
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text numberOfLines={1} accessibilityRole="header" style={styles.title}>{book.title || book.number}</Text>
        <ReaderButton label={t.close} symbol="×" onPress={dismiss} disabled={saving} />
      </View>
      <View style={styles.toolbar}>
        <View style={styles.controls}>
          <ReaderButton label={t.previous} symbol="‹" onPress={() => go(page - 1)} disabled={!controlsReady || page === 1} />
          <TextInput
            accessibilityLabel={t.page} style={styles.pageInput} editable={controlsReady} value={my ? pageInput.replace(/[0-9]/g, digit => burmeseNumber(Number(digit))) : pageInput}
            inputMode="numeric" returnKeyType="go" selectTextOnFocus maxLength={6}
            onFocus={() => setEditingPage(true)} onBlur={() => setEditingPage(false)}
            onChangeText={setPageInput}
            onEndEditing={event => go(Number(event.nativeEvent.text.trim().replace(/[၀-၉]/g, digit => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(digit)))))}
          />
          <Text style={styles.total}>/ {total ? (my ? burmeseNumber(total) : total) : '—'}</Text>
          <ReaderButton label={t.next} symbol="›" onPress={() => go(page + 1)} disabled={!controlsReady || page === total} />
        </View>
        {editingPage ? <Action icon="next" label={t.go} onPress={() => Keyboard.dismiss()} /> : <View style={styles.controls}>
          <ReaderButton label={t.zoomOut} symbol="−" onPress={() => zoom(-0.25)} disabled={!controlsReady} />
          <ReaderButton label={t.zoomIn} symbol="+" onPress={() => zoom(0.25)} disabled={!controlsReady} />
        </View>}
      </View>
      {failed ? <View style={styles.feedback}>
        <Text accessibilityRole="alert" style={styles.error}>{t.error}</Text>
        <Action icon="refresh" label={t.retry} onPress={retry} />
      </View> : <View style={styles.readerBody}>
        {prepared && <WebView<unknown> key={attempt} ref={browser} source={{ uri: prepared.viewer }}
          style={styles.webview} originWhitelist={['file://*']} allowFileAccess domStorageEnabled
          onMessage={event => void receive(event)}
          onShouldStartLoadWithRequest={event => event.url === prepared.viewer}
          onError={() => setFailed(true)} onContentProcessDidTerminate={() => setFailed(true)} />}
        {!total && <View style={styles.loadingArea}><ReaderSkeleton my={my} preparing={Boolean(prepared)} progress={loadProgress} /></View>}
      </View>}
      {controlsReady && panel === 'closed' && <GlassButton accessibilityRole="button" accessibilityLabel={t.actions}
        style={styles.floating} onPress={() => setPanel('actions')}>
        <Text style={styles.floatingIcon}>✎</Text>
      </GlassButton>}
      {panel !== 'closed' && <KeyboardAvoidingView
        behavior="padding" style={styles.sheetOverlay} accessibilityViewIsModal>
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.sheet} contentContainerStyle={styles.sheetContent}>
          {panel === 'actions' ? <>
            <View style={styles.memoActions}>
              <Action icon="save" label={t.finish} style={styles.memoAction} disabled={saving} onPress={() => void record('')} />
              <Action icon="note" label={t.write} style={styles.memoAction} disabled={saving} onPress={() => { setSaveError(false); setPanel('memo'); }} />
              <Action icon="close" label={t.cancel} style={styles.memoAction} disabled={saving} onPress={dismiss} />
            </View>
            {saveError && <Text accessibilityRole="alert" style={styles.error}>{t.saveError}</Text>}
          </> : <>
            <Text accessibilityRole="header" style={styles.title}>{t.memo}</Text>
            <TextInput accessibilityLabel={t.memo} style={styles.memo} value={memo} onChangeText={setMemo}
              editable={!saving} autoFocus multiline scrollEnabled maxLength={3000} />
            {saveError && <Text accessibilityRole="alert" style={styles.error}>{t.saveError}</Text>}
            <View style={styles.memoActions}>
              <Action icon="save" label={t.save} style={styles.memoAction} disabled={saving || !memo.trim()} onPress={() => void record(memo.trim())} />
              <Action icon="close" label={t.cancel} style={styles.memoAction} disabled={saving} onPress={dismiss} />
            </View>
          </>}
        </ScrollView>
      </KeyboardAvoidingView>}
    </SafeAreaView>
  </Modal>;
}

function ReaderButton({ label, symbol, disabled, onPress }: { label: string; symbol: string; disabled?: boolean; onPress: () => void }) {
  const icons: Record<string, ActionIcon> = { '×': 'close', '‹': 'back', '›': 'next', '−': 'minimize', '+': 'plus' };
  return <IconButton icon={icons[symbol]} label={label} disabled={disabled} onPress={onPress} />;
}

function Action({ icon, label, disabled, onPress, style }: { icon: ActionIcon; label: string; disabled?: boolean; onPress: () => void; style?: ViewStyle }) {
  return <IconButton icon={icon} label={label} disabled={disabled} onPress={onPress} style={style} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgCanvas },
  header: { minHeight: 60, paddingHorizontal: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[2], backgroundColor: colors.bgSurface },
  title: { flex: 1, ...typography.body, color: colors.inkPrimary, fontWeight: '700' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 2, paddingHorizontal: 4, paddingVertical: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.borderSubtle },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  control: { width: touchTargets.min, minHeight: touchTargets.min, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderControl },
  symbol: { fontSize: 23, color: colors.accentPrimary },
  disabled: { opacity: 0.45 },
  pageInput: { width: 42, minHeight: touchTargets.min, backgroundColor: colors.bgSurface, borderRadius: radii.sm, textAlign: 'center', ...typography.body, color: colors.inkPrimary },
  total: { ...typography.bodySmall, color: colors.inkSecondary, marginHorizontal: spacing[1] },
  webview: { flex: 1, backgroundColor: '#efe9dd' },
  readerBody: { flex: 1 },
  loadingArea: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.bgCanvas },
  loadingCard: { width: '100%', maxWidth: 360, padding: spacing[5], gap: spacing[4], borderRadius: radii.lg, backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderSubtle },
  loadingTitle: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  body: { ...typography.bodySmall, color: colors.inkSecondary },
  feedback: { padding: spacing[5], gap: spacing[3] },
  error: { ...typography.bodySmall, color: colors.statusDanger },
  floating: { position: 'absolute', right: spacing[4], bottom: spacing[6], width: 52, height: 52, borderRadius: radii.pill, backgroundColor: colors.accentPrimary, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  floatingIcon: { color: colors.inkInverse, fontSize: 27 },
  sheetOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', backgroundColor: colors.bgOverlay },
  sheet: { flexGrow: 0, maxHeight: '85%', backgroundColor: colors.bgSurface, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg },
  sheetContent: { padding: spacing[5], paddingBottom: spacing[8], gap: spacing[3] },
  memo: { ...typography.body, height: 144, maxHeight: 144, padding: spacing[3], borderWidth: 1, borderColor: colors.borderControl, borderRadius: radii.md, color: colors.inkPrimary, textAlignVertical: 'top' },
  memoActions: { flexDirection: 'row', gap: spacing[2] },
  memoAction: { flex: 1, minWidth: 0 },
  action: { minHeight: touchTargets.min, padding: spacing[2], alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgTint },
  actionLabel: { ...typography.bodySmall, color: colors.accentPrimary, fontWeight: '600', textAlign: 'center' },
});
