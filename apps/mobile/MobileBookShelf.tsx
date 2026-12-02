import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { File } from 'expo-file-system';
import { Asset } from 'expo-asset';
import { colors, radii, spacing, touchTargets, typography, type Book } from '@repo/shared';
import { downloadBook, getDownloadedBook, removeDownloadedBook, type DownloadRecord } from './storage';

function pdfViewerHtml(url: string, pdfJsUri: string, workerUri: string) {
  const safeUrl = JSON.stringify(url);
  const pdfJs = JSON.stringify(pdfJsUri);
  const pdfWorker = JSON.stringify(workerUri);
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}html,body{margin:0;background:#efe9dd;color:#49382a;font-family:system-ui,sans-serif;height:100%;overflow:hidden}
    body{display:flex;flex-direction:column}
    #bar{min-height:56px;flex-wrap:wrap;display:flex;align-items:center;gap:8px;padding:8px;background:#faf8f2;flex:none;z-index:2}
    button{min-width:44px;height:44px;border:0;background:transparent;color:#49382a;font-size:18px}button:disabled{opacity:.4}
    #page{width:70px;text-align:center;background:#fffdf9;color:#302a24;border:0;border-radius:6px;height:40px;font-size:16px}
    #status{margin-left:auto;font-size:13px;line-height:2;color:#49382a}#stage{flex:1;min-height:0;overflow:auto;text-align:center;padding:18px 8px}
    canvas{background:white;box-shadow:0 3px 12px #0008;max-width:100%;height:auto}#error{padding:40px 20px;color:#f1b5a8;line-height:2}
  </style></head><body><div id="bar"><button id="prev" aria-label="Previous page">‹</button><input id="page" type="number" min="1" value="1" aria-label="Page number"><span id="total">/ —</span><button id="next" aria-label="Next page">›</button><button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">＋</button><span id="status">ဖွင့်နေသည်…</span></div><main id="stage"><canvas id="canvas"></canvas><div id="error" hidden></div></main>
    <script src=${pdfJs}></script><script>
    const url=${safeUrl}, canvas=document.getElementById('canvas'), ctx=canvas.getContext('2d'), pageInput=document.getElementById('page'), total=document.getElementById('total'), status=document.getElementById('status'), error=document.getElementById('error');
    pdfjsLib.GlobalWorkerOptions.workerSrc=${pdfWorker}; let pdf=null,current=1,scale=1.15;
    async function render(){try{const p=await pdf.getPage(current), v=p.getViewport({scale}); canvas.width=v.width;canvas.height=v.height;await p.render({canvasContext:ctx,viewport:v}).promise;pageInput.value=current;try{localStorage.setItem('page:'+url,String(current))}catch{}status.textContent='ဖတ်ရှုနေသည်';document.getElementById('prev').disabled=current<=1;document.getElementById('next').disabled=current>=pdf.numPages}catch(e){showError(e)}}
    function showError(e){canvas.hidden=true;error.hidden=false;error.textContent='PDF ဖွင့်၍ မရပါ။ '+(e&&e.message?e.message:'')} async function boot(){try{pdf=await pdfjsLib.getDocument({url,withCredentials:false}).promise;total.textContent='/ '+pdf.numPages;try{current=Math.min(pdf.numPages,Math.max(1,parseInt(localStorage.getItem('page:'+url),10)||1))}catch{}await render()}catch(e){showError(e)}}
    document.getElementById('prev').onclick=()=>{if(current>1){current--;render()}};document.getElementById('next').onclick=()=>{if(pdf&&current<pdf.numPages){current++;render()}};document.getElementById('minus').onclick=()=>{scale=Math.max(.65,scale-.15);render()};document.getElementById('plus').onclick=()=>{scale=Math.min(2.5,scale+.15);render()};pageInput.onchange=()=>{const n=Number(pageInput.value);if(pdf&&n>=1&&n<=pdf.numPages){current=n;render()}else pageInput.value=current};boot();
  </script></body></html>`;
}

export default function MobileBookShelf({ books, my }: { books: Book[]; my: boolean }) {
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
  useEffect(() => {
    let active = true;
    void Promise.all([
      Asset.fromModule(require('./assets/pdfjs/pdf.min.pdfjs')).downloadAsync(),
      Asset.fromModule(require('./assets/pdfjs/pdf.worker.min.pdfjs')).downloadAsync(),
    ]).then(([pdfJs, pdfWorker]) => {
      if (active) { setPdfJsUri(pdfJs.localUri ?? pdfJs.uri); setWorkerUri(pdfWorker.localUri ?? pdfWorker.uri); }
    }).catch(() => { if (active) { setPdfJsUri('unavailable'); setWorkerUri('unavailable'); } });
    return () => { active = false; };
  }, []);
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
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: collection === 'myanmar' }} onPress={() => setCollection('myanmar')} style={[styles.tab, collection === 'myanmar' && styles.selected]}>
        <Text style={[styles.tabText, collection === 'myanmar' && styles.selectedText]}>{my ? 'မြန်မာ' : 'Myanmar'}</Text>
      </Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: collection === 'english' }} onPress={() => setCollection('english')} style={[styles.tab, collection === 'english' && styles.selected]}>
        <Text style={[styles.tabText, collection === 'english' && styles.selectedText]}>{my ? 'အင်္ဂလိပ်' : 'English'}</Text>
      </Pressable>
    </View>
    <TextInput accessibilityLabel={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} placeholder={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} style={styles.search} value={query} onChangeText={setQuery} />
    <View style={styles.tabs}>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: !offlineOnly }} onPress={() => setOfflineOnly(false)} style={[styles.tab, !offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'စာအုပ်အားလုံး' : 'All books'}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: offlineOnly }} onPress={() => setOfflineOnly(true)} style={[styles.tab, offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'အော့ဖ်လိုင်း' : 'Offline books'} · {Object.keys(downloads).length}</Text></Pressable>
    </View>
    <Text style={styles.hint}>{visible.length} {my ? 'စာအုပ်' : 'books'}</Text>
    <View style={styles.grid}>
      {visible.map(book => <View key={book.id} style={[styles.book, book === visible[0] && styles.leadBook]}>
        <Pressable accessibilityRole="button" onPress={() => setSelected(book)}><Text style={styles.bookTitle}>{book.title || (my ? 'တရားစာအုပ်' : 'Dhamma book')}</Text><Text style={styles.pdf}>{book.number} · PDF   →</Text></Pressable>
        {downloads[book.id] ? <View style={styles.row}><Pressable accessibilityRole="button" onPress={() => setSelected({ ...book, url: new File(downloads[book.id].uri).uri })} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'အော့ဖ်လိုင်းဖတ်မည်' : 'Read offline'}</Text></Pressable><Pressable accessibilityRole="button" onPress={() => removeDownload(book)} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'ဖယ်ရှားမည်' : 'Remove'}</Text></Pressable></View> : downloadControllers[book.id] ? <View style={styles.row}><Text style={styles.hint}>{my ? 'ဒေါင်းလုဒ်လုပ်နေသည်' : 'Downloading'} · {progress[book.id] ?? 0}%</Text><Pressable accessibilityRole="button" onPress={() => downloadControllers[book.id].abort()} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'ပယ်ဖျက်' : 'Cancel'}</Text></Pressable></View> : book.offline_download_allowed ? <Pressable accessibilityRole="button" onPress={() => void startDownload(book)} style={styles.smallButton}><Text style={styles.actionText}>{my ? 'အော့ဖ်လိုင်းသိမ်းမည်' : 'Save offline'}</Text></Pressable> : <Text style={styles.hint}>{errors[book.id] || (my ? 'အော့ဖ်လိုင်းခွင့်ပြုချက် မရှိသေးပါ' : 'Offline permission not recorded')}</Text>}
        {errors[book.id] ? <Pressable accessibilityRole="button" onPress={() => void startDownload(book)}><Text style={styles.error}>{my ? 'ပြန်စမ်းမည်' : 'Retry'} · {errors[book.id]}</Text></Pressable> : null}
      </View>)}
    </View>
    {!visible.length && <Text style={styles.hint}>{my ? 'စာအုပ် မရှိသေးပါ။' : 'No books available.'}</Text>}
    {selected && <Modal animationType="slide" onRequestClose={() => setSelected(null)}>
      <SafeAreaView style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <Text numberOfLines={1} style={styles.viewerTitle}>{selected.title || selected.number}</Text>
          <Pressable accessibilityRole="button" onPress={() => setSelected(null)} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        {pdfJsUri && workerUri && pdfJsUri !== 'unavailable' ? <WebView source={{ html: pdfViewerHtml(selected.url, pdfJsUri, workerUri), baseUrl: 'https://appassets.androidplatform.net/' }} style={styles.webview} startInLoadingState originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowFileAccess /> : <Text style={styles.hint}>{my ? 'PDF ဖတ်စနစ် ဖွင့်နေသည်…' : 'Loading reader assets…'}</Text>}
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
