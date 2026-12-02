import { useMemo, useState } from 'react';
import { Modal, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, radii, spacing, touchTargets, typography, type Book } from '@repo/shared';

function pdfViewerHtml(url: string) {
  const safeUrl = JSON.stringify(url);
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}html,body{margin:0;background:#efe9dd;color:#49382a;font-family:system-ui,sans-serif;height:100%;overflow:hidden}
    body{display:flex;flex-direction:column}
    #bar{min-height:56px;flex-wrap:wrap;display:flex;align-items:center;gap:8px;padding:8px;background:#faf8f2;flex:none;z-index:2}
    button{min-width:44px;height:44px;border:0;background:transparent;color:#49382a;font-size:18px}button:disabled{opacity:.4}
    #page{width:70px;text-align:center;background:#fffdf9;color:#302a24;border:0;border-radius:6px;height:40px;font-size:16px}
    #status{margin-left:auto;font-size:13px;line-height:2;color:#49382a}#stage{flex:1;min-height:0;overflow:auto;text-align:center;padding:18px 8px}
    canvas{background:white;box-shadow:0 3px 12px #0008;max-width:100%;height:auto}#error{padding:40px 20px;color:#f1b5a8;line-height:2}
  </style></head><body><div id="bar"><button id="prev" aria-label="Previous page">‹</button><input id="page" type="number" min="1" value="1" aria-label="Page number"><span id="total">/ —</span><button id="next" aria-label="Next page">›</button><button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">＋</button><span id="status">ဖွင့်နေသည်…</span></div><main id="stage"><canvas id="canvas"></canvas><div id="error" hidden></div></main>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script><script>
    const url=${safeUrl}, canvas=document.getElementById('canvas'), ctx=canvas.getContext('2d'), pageInput=document.getElementById('page'), total=document.getElementById('total'), status=document.getElementById('status'), error=document.getElementById('error');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; let pdf=null,current=1,scale=1.15;
    async function render(){try{const p=await pdf.getPage(current), v=p.getViewport({scale}); canvas.width=v.width;canvas.height=v.height;await p.render({canvasContext:ctx,viewport:v}).promise;pageInput.value=current;try{localStorage.setItem('page:'+url,String(current))}catch{}status.textContent='ဖတ်ရှုနေသည်';document.getElementById('prev').disabled=current<=1;document.getElementById('next').disabled=current>=pdf.numPages}catch(e){showError(e)}}
    function showError(e){canvas.hidden=true;error.hidden=false;error.textContent='PDF ဖွင့်၍ မရပါ။ '+(e&&e.message?e.message:'')} async function boot(){try{pdf=await pdfjsLib.getDocument({url,withCredentials:false}).promise;total.textContent='/ '+pdf.numPages;try{current=Math.min(pdf.numPages,Math.max(1,parseInt(localStorage.getItem('page:'+url),10)||1))}catch{}await render()}catch(e){showError(e)}}
    document.getElementById('prev').onclick=()=>{if(current>1){current--;render()}};document.getElementById('next').onclick=()=>{if(pdf&&current<pdf.numPages){current++;render()}};document.getElementById('minus').onclick=()=>{scale=Math.max(.65,scale-.15);render()};document.getElementById('plus').onclick=()=>{scale=Math.min(2.5,scale+.15);render()};pageInput.onchange=()=>{const n=Number(pageInput.value);if(pdf&&n>=1&&n<=pdf.numPages){current=n;render()}else pageInput.value=current};boot();
  </script></body></html>`;
}

export default function MobileBookShelf({ books, my }: { books: Book[]; my: boolean }) {
  const [collection, setCollection] = useState<Book['collection']>(my ? 'myanmar' : 'english');
  const [selected, setSelected] = useState<Book | null>(null);
  const [query, setQuery] = useState('');
  const visible = useMemo(() => books.filter(book => book.collection === collection && (book.title + ' ' + book.number).toLowerCase().includes(query.trim().toLowerCase())), [books, collection, query]);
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
    <Text style={styles.hint}>{visible.length} {my ? 'စာအုပ်' : 'books'}</Text>
    <View style={styles.grid}>
      {visible.map(book => <Pressable key={book.id} accessibilityRole="button" onPress={() => setSelected(book)} style={[styles.book, book === visible[0] && styles.leadBook]}>

        <Text style={styles.bookTitle}>{book.title || (my ? 'တရားစာအုပ်' : 'Dhamma book')}</Text>
        <Text style={styles.pdf}>{book.number} · PDF   →</Text>
      </Pressable>)}
    </View>
    {!visible.length && <Text style={styles.hint}>{my ? 'စာအုပ် မရှိသေးပါ။' : 'No books available.'}</Text>}
    {selected && <Modal animationType="slide" onRequestClose={() => setSelected(null)}>
      <SafeAreaView style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <Text numberOfLines={1} style={styles.viewerTitle}>{selected.title || selected.number}</Text>
          <Pressable accessibilityRole="button" onPress={() => setSelected(null)} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        <WebView source={{ html: pdfViewerHtml(selected.url), baseUrl: 'https://appassets.androidplatform.net/' }} style={styles.webview} startInLoadingState originWhitelist={['*']} javaScriptEnabled domStorageEnabled />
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
  viewer: { flex: 1, backgroundColor: colors.bgCanvas },
  viewerHeader: { minHeight: 64, paddingHorizontal: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[2], backgroundColor: colors.bgSurface, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  viewerTitle: { flex: 1, ...typography.body, color: colors.inkPrimary, fontWeight: '700' },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgTint },
  closeText: { fontSize: 28, color: colors.accentPrimary },
  webview: { flex: 1 },
});
