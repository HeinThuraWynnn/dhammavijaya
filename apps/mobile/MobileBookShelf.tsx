import GlassButton from './GlassButton';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Platform, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import { Asset } from 'expo-asset';
import { colors, radii, spacing, touchTargets, typography, type Book } from '@repo/shared';
import { downloadBook, getDownloadedBook, removeDownloadedBook, type DownloadRecord } from './storage';

function pdfViewerHtml(url: string, pdfJsUri: string, workerUri: string, my: boolean) {
  const safeUrl = JSON.stringify(url);
  const pdfJs = JSON.stringify(pdfJsUri);
  const pdfWorker = JSON.stringify(workerUri);
  const copy = JSON.stringify(my ? {
    loading: 'ဖွင့်နေသည်…', reading: 'ဖတ်ရှုနေသည်', error: 'PDF ဖွင့်၍ မရပါ။ ', timeout: 'PDF ဖွင့်ချိန်ကျော်သွားပါသည်။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ပြန်ဖွင့်ပါ။',
    previous: 'ယခင်စာမျက်နှာ', next: 'နောက်စာမျက်နှာ', page: 'စာမျက်နှာနံပါတ်', zoomOut: 'ချုံ့ရန်', zoomIn: 'ချဲ့ရန်',
  } : {
    loading: 'Opening PDF…', reading: 'Reading', error: 'Unable to open PDF. ', timeout: 'PDF loading timed out. Check your connection and try again.',
    previous: 'Previous page', next: 'Next page', page: 'Page number', zoomOut: 'Zoom out', zoomIn: 'Zoom in',
  });
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}html,body{margin:0;background:#efe9dd;color:#49382a;font-family:system-ui,sans-serif;height:100%;overflow:hidden}
    body{display:flex;flex-direction:column}
    #bar{min-height:56px;flex-wrap:wrap;display:flex;align-items:center;gap:8px;padding:8px;background:#faf8f2;flex:none;z-index:2}
    button{min-width:44px;height:44px;border:1px solid #bfae9b;border-radius:22px;background:linear-gradient(#fffdf9,#efe5d7);box-shadow:inset 0 1px 1px #fff,0 2px 5px #49382a20;color:#49382a;font-size:18px}button:active{background:#e9dbca}button:disabled{opacity:.4}
    #page{width:70px;text-align:center;background:#fffdf9;color:#302a24;border:0;border-radius:6px;height:40px;font-size:16px}
    #status{margin-left:auto;font-size:13px;line-height:2;color:#49382a}#stage{flex:1;min-height:0;overflow:auto;text-align:center;padding:18px 8px}
    canvas{background:white;box-shadow:0 3px 12px #0008;max-width:100%;height:auto}#error{padding:40px 20px;color:#f1b5a8;line-height:2}
  </style></head><body><div id="bar"><button id="prev" aria-label="Previous page">‹</button><input id="page" type="number" min="1" value="1"><span id="total">/ —</span><button id="next" aria-label="Next page">›</button><button id="minus">−</button><button id="plus">＋</button><span id="status"></span></div><main id="stage"><canvas id="canvas"></canvas><div id="error" hidden></div></main>
    <script src=${pdfJs}></script><script>
    const url=${safeUrl}, copy=${copy}, canvas=document.getElementById('canvas'), ctx=canvas.getContext('2d'), pageInput=document.getElementById('page'), total=document.getElementById('total'), status=document.getElementById('status'), error=document.getElementById('error');
    document.getElementById('prev').setAttribute('aria-label',copy.previous); document.getElementById('next').setAttribute('aria-label',copy.next); pageInput.setAttribute('aria-label',copy.page); document.getElementById('minus').setAttribute('aria-label',copy.zoomOut); document.getElementById('plus').setAttribute('aria-label',copy.zoomIn); status.textContent=copy.loading;
    pdfjsLib.GlobalWorkerOptions.workerSrc=${pdfWorker}; let pdf=null,current=1,scale=1.15;
    async function render(){
      try {
        const page=await pdf.getPage(current), viewport=page.getViewport({scale});
        canvas.width=viewport.width; canvas.height=viewport.height;
        await page.render({canvasContext:ctx,viewport}).promise;
        pageInput.value=current; status.textContent=copy.reading;
        try { localStorage.setItem('page:'+url,String(current)); } catch {}
      } catch(e) { showError(e); }
    }
    let timeout; function showError(e){clearTimeout(timeout);canvas.hidden=true;status.textContent='';error.hidden=false;error.textContent=copy.error+(e&&e.message?e.message:'')} async function boot(){try{timeout=setTimeout(()=>showError({message:copy.timeout}),45000); pdf=await pdfjsLib.getDocument(url.startsWith('file:')?{url}:{url,withCredentials:false,rangeChunkSize:65536}).promise; clearTimeout(timeout);total.textContent='/ '+pdf.numPages;try{current=Math.min(pdf.numPages,Math.max(1,parseInt(localStorage.getItem('page:'+url),10)||1))}catch{}await render()}catch(e){showError(e)}}
    document.getElementById('prev').onclick=()=>{if(current>1){current--;render()}};document.getElementById('next').onclick=()=>{if(pdf&&current<pdf.numPages){current++;render()}};document.getElementById('minus').onclick=()=>{scale=Math.max(.65,scale-.15);render()};document.getElementById('plus').onclick=()=>{scale=Math.min(2.5,scale+.15);render()};pageInput.onchange=()=>{const n=Number(pageInput.value);if(pdf&&n>=1&&n<=pdf.numPages){current=n;render()}else pageInput.value=current};boot();
  </script></body></html>`;
}

export default function MobileBookShelf({ books, my, onRecord }: { books: Book[]; my: boolean; onRecord?: (book: Book) => void }) {
  const [collection, setCollection] = useState<Book['collection']>(my ? 'myanmar' : 'english');
  const [selected, setSelected] = useState<Book | null>(null);
  const [query, setQuery] = useState('');
  const [downloads, setDownloads] = useState<Record<string, DownloadRecord>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [downloadControllers, setDownloadControllers] = useState<Record<string, AbortController>>({});
  const [pdfJsUri, setPdfJsUri] = useState('');
  const [workerUri, setWorkerUri] = useState('');
  const [reader, setReader] = useState<{ source: string; uri?: string; failed?: boolean }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (Platform.OS === 'ios') return;
    void Promise.all([
      Asset.fromModule(require('./assets/pdfjs/pdf.min.pdfjs')).downloadAsync(),
      Asset.fromModule(require('./assets/pdfjs/pdf.worker.min.pdfjs')).downloadAsync(),
    ]).then(([pdfJs, pdfWorker]) => {
      if (active) { setPdfJsUri(pdfJs.localUri ?? pdfJs.uri); setWorkerUri(pdfWorker.localUri ?? pdfWorker.uri); }
    }).catch(() => { if (active) { setPdfJsUri('unavailable'); setWorkerUri('unavailable'); } });
    return () => { active = false; };
  }, [attempt]);
  useEffect(() => {
    let active = true;
    if (!selected) return;
    const source = selected.url;
    const controller = new AbortController();
    const fail = () => {
      if (active) setReader({ source, failed: true });
    };
    const timeout = setTimeout(() => { fail(); controller.abort(); }, 45000);
    async function prepare() {
      const file = source.startsWith('file:')
        ? new File(source)
        : await File.downloadFileAsync(source, new File(Paths.cache, `reader-${encodeURIComponent(selected!.id)}.pdf`),
          { idempotent: true, signal: controller.signal });
      if (!active || controller.signal.aborted) return;
      const handle = file.open();
      try {
        if (!String.fromCharCode(...(await handle.readBytes(1024))).includes('%PDF-')) throw new Error('Invalid PDF');
      } finally {
        handle.close();
      }
      if (active && !controller.signal.aborted) setReader({ source, uri: file.uri });
    }
    void prepare().catch(fail).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [selected, attempt]);
  useEffect(() => {
    let active = true;
    void Promise.all(books.map(book => getDownloadedBook(book.id))).then(records => {
      if (active) setDownloads(Object.fromEntries(records.filter((record): record is DownloadRecord => Boolean(record)).map(record => [record.bookId, record])));
    });
    return () => { active = false; Object.values(downloadControllers).forEach(controller => controller.abort()); };
  }, [books]);
  async function startDownload(book: Book) {
    if (!book.offline_download_allowed) return;
    const controller = new AbortController();
    setDownloadControllers(previous => ({ ...previous, [book.id]: controller }));
    setErrors(previous => ({ ...previous, [book.id]: '' }));
    try {
      const record = await downloadBook(book.id, book.url, book.file_size_bytes ?? undefined, book.sha256 ?? undefined, book.content_version ?? '1',
        (written, total) => setProgress(previous => ({ ...previous, [book.id]: total ? Math.min(100, Math.round(written / total * 100)) : 0 })), controller.signal);
      setDownloads(previous => ({ ...previous, [book.id]: record }));
    } catch (error) {
      const message = error instanceof Error && error.message === 'DOWNLOAD_CANCELLED' ? '' : error instanceof Error ? error.message : 'Download failed';
      setErrors(previous => ({ ...previous, [book.id]: message }));
    } finally {
      setProgress(previous => { const next = { ...previous }; delete next[book.id]; return next; });
      setDownloadControllers(previous => { const next = { ...previous }; delete next[book.id]; return next; });
    }
  }
  function removeDownload(book: Book) {
    Alert.alert(my ? 'ဒေါင်းလုဒ်ကို ဖယ်ရှားမည်လား' : 'Remove offline book?', my ? 'ဤစက်မှ ဖိုင်ကို ဖယ်ရှားပါမည်။' : 'This removes the stored file from this device.', [
      { text: my ? 'မဖယ်ရှားပါ' : 'Keep', style: 'cancel' },
      { text: my ? 'ဖယ်ရှားမည်' : 'Remove', style: 'destructive', onPress: () => void removeDownloadedBook(book.id).then(() => setDownloads(previous => { const next = { ...previous }; delete next[book.id]; return next; })) },
    ]);
  }
  const visible = useMemo(() => books.filter(book => book.collection === collection && (!offlineOnly || downloads[book.id]) && (book.title + ' ' + book.number).toLowerCase().includes(query.trim().toLowerCase())), [books, collection, query, offlineOnly, downloads]);
  return <View style={styles.root}>
    <View style={styles.tabs}>
      <GlassButton accessibilityRole="tab" accessibilityState={{ selected: collection === 'myanmar' }} onPress={() => setCollection('myanmar')} style={[styles.tab, collection === 'myanmar' && styles.selected]}>
        <Text style={[styles.tabText, collection === 'myanmar' && styles.selectedText]}>{my ? 'မြန်မာ' : 'Myanmar'}</Text>
      </GlassButton>
      <GlassButton accessibilityRole="tab" accessibilityState={{ selected: collection === 'english' }} onPress={() => setCollection('english')} style={[styles.tab, collection === 'english' && styles.selected]}>
        <Text style={[styles.tabText, collection === 'english' && styles.selectedText]}>{my ? 'အင်္ဂလိပ်' : 'English'}</Text>
      </GlassButton>
    </View>
    <TextInput accessibilityLabel={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} placeholder={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} style={styles.search} value={query} onChangeText={setQuery} />
    <View style={styles.tabs}>
      <GlassButton accessibilityRole="button" accessibilityState={{ selected: !offlineOnly }} onPress={() => setOfflineOnly(false)} style={[styles.tab, !offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'စာအုပ်အားလုံး' : 'All books'}</Text></GlassButton>
      <GlassButton accessibilityRole="button" accessibilityState={{ selected: offlineOnly }} onPress={() => setOfflineOnly(true)} style={[styles.tab, offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'အော့ဖ်လိုင်း' : 'Offline books'} · {Object.keys(downloads).length}</Text></GlassButton>
    </View>
    <Text style={styles.hint}>{visible.length} {my ? 'စာအုပ်' : 'books'}</Text>
    <View style={styles.grid}>
      {visible.map(book => <View key={book.id} style={[styles.book, book === visible[0] && styles.leadBook]}>
        <GlassButton accessibilityRole="button" onPress={() => setSelected(book)}><Text style={styles.bookTitle}>{book.title || (my ? 'တရားစာအုပ်' : 'Dhamma book')}</Text><Text style={styles.pdf}>{book.number} · PDF   →</Text></GlassButton>
        {downloads[book.id] ? <View style={styles.row}><GlassButton accessibilityRole="button" onPress={() => setSelected({ ...book, url: new File(downloads[book.id].uri).uri })} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'အော့ဖ်လိုင်းဖတ်မည်' : 'Read offline'}</Text></GlassButton><GlassButton accessibilityRole="button" onPress={() => removeDownload(book)} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'ဖယ်ရှားမည်' : 'Remove'}</Text></GlassButton></View> : downloadControllers[book.id] ? <View style={styles.row}><Text style={styles.hint}>{my ? 'ဒေါင်းလုဒ်လုပ်နေသည်' : 'Downloading'} · {progress[book.id] ?? 0}%</Text><GlassButton accessibilityRole="button" onPress={() => downloadControllers[book.id].abort()} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'ပယ်ဖျက်' : 'Cancel'}</Text></GlassButton></View> : book.offline_download_allowed ? <GlassButton accessibilityRole="button" onPress={() => void startDownload(book)} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'အော့ဖ်လိုင်းသိမ်းမည်' : 'Save offline'}</Text></GlassButton> : <Text style={styles.hint}>{errors[book.id] || (my ? 'အော့ဖ်လိုင်းခွင့်ပြုချက် မရှိသေးပါ' : 'Offline permission not recorded')}</Text>}
        {errors[book.id] ? <GlassButton accessibilityRole="button" onPress={() => void startDownload(book)}><Text style={styles.error}>{my ? 'ပြန်စမ်းမည်' : 'Retry'} · {errors[book.id]}</Text></GlassButton> : null}
      </View>)}
    </View>
    {!visible.length && <Text style={styles.hint}>{my ? 'စာအုပ် မရှိသေးပါ။' : 'No books available.'}</Text>}
    {selected && <Modal animationType="slide" onRequestClose={() => setSelected(null)}>
      <SafeAreaView style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <Text numberOfLines={1} style={styles.viewerTitle}>{selected.title || selected.number}</Text>
          <GlassButton accessibilityRole="button" onPress={() => setSelected(null)} style={styles.close}><Text style={styles.closeText}>×</Text></GlassButton>
        </View>
        <GlassButton accessibilityRole="button" onPress={() => onRecord?.(selected)} style={styles.smallButton}>
          <Text style={styles.actionText}>{my ? 'ဖတ်ပြီး မှတ်တမ်းတင်ရန်' : 'Record reading'}</Text>
        </GlassButton>
        {reader?.source === selected.url && (reader.failed || (Platform.OS !== 'ios' && pdfJsUri === 'unavailable')) ? <View>
          <Text accessibilityRole="alert" style={styles.error}>{my ? 'PDF ဖွင့်၍ မရပါ။' : 'Unable to open this PDF.'}</Text>
          <GlassButton accessibilityRole="button" onPress={() => { setReader(undefined); setAttempt(n => n + 1); }}>
            <Text style={styles.actionText}>{my ? 'ပြန်စမ်းမည်' : 'Try again'}</Text>
          </GlassButton>
        </View> : reader?.source === selected.url && reader.uri && (Platform.OS === 'ios' || (pdfJsUri && workerUri)) ? (
          Platform.OS === 'ios'
            ? <WebView source={{ uri: reader.uri }} allowingReadAccessToURL={reader.uri} style={styles.webview}
                originWhitelist={['file://*']} javaScriptEnabled={false}
                onError={() => setReader({ source: selected.url, failed: true })} />
            : <WebView source={{ html: pdfViewerHtml(reader.uri, pdfJsUri, workerUri, my), baseUrl: 'file:///' }}
                style={styles.webview} originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowFileAccess allowFileAccessFromFileURLs />
        ) : <Text style={styles.hint}>{my ? 'PDF ဖွင့်ရန် ပြင်ဆင်နေသည်…' : 'Preparing PDF…'}</Text>}
      </SafeAreaView>
    </Modal>}
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: spacing[3] },
  tabs: { flexDirection: 'row', gap: spacing[2] },
  tab: { flex: 1, minHeight: touchTargets.min, padding: spacing[2], alignItems: 'center', justifyContent: 'center', borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.bgSurface },
  selected: { backgroundColor: colors.bgTint, borderColor: colors.accentPrimary },
  tabText: { ...typography.bodySmall, color: colors.inkPrimary },
  selectedText: { color: colors.accentPrimary, fontWeight: '700' },
  hint: { ...typography.bodySmall, color: colors.inkSecondary },
  grid: { gap: 0 },
  search: { ...typography.body, minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.borderControl },
  book: { paddingVertical: 14, gap: 4, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  leadBook: { backgroundColor: colors.bgSubtle, borderLeftWidth: 3, borderLeftColor: colors.accentPrimary, paddingHorizontal: 16 },
  bookNumber: { color: colors.accentPrimary, fontSize: 24, fontWeight: '700' },
  bookTitle: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  pdf: { color: colors.inkSecondary, fontSize: 12, lineHeight: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' },
  smallButton: { minHeight: touchTargets.min, justifyContent: 'center', paddingHorizontal: spacing[3], borderWidth: 1, borderColor: colors.borderControl, borderRadius: radii.md, alignSelf: 'flex-start' },
  actionText: { ...typography.caption, color: colors.accentPrimary, fontWeight: '600' },
  error: { ...typography.caption, color: colors.statusDanger },
  viewer: { flex: 1, backgroundColor: colors.bgCanvas },
  viewerHeader: { minHeight: 64, paddingHorizontal: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[2], backgroundColor: colors.bgSurface, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  viewerTitle: { flex: 1, ...typography.body, color: colors.inkPrimary, fontWeight: '700' },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgTint },
  closeText: { fontSize: 28, color: colors.accentPrimary },
  webview: { flex: 1 },
});
