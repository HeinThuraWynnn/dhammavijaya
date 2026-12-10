import GlassButton from './GlassButton';
import MobilePdfReader from './MobilePdfReader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { File } from 'expo-file-system';
import { burmeseNumber, colors, radii, spacing, touchTargets, typography, type Book } from '@repo/shared';
import { downloadBook, getDownloadedBook, removeDownloadedBook, type DownloadRecord } from './storage';
import { ProgressBar } from './BookLoading';
import IconButton from './IconButton';

export default function MobileBookShelf({ books, my, onRecord, onSearchFocus }: {
  books: Book[]; my: boolean; onRecord: (book: Book, note: string) => Promise<boolean>; onSearchFocus: () => void;
}) {
  const [collection, setCollection] = useState<Book['collection']>(my ? 'myanmar' : 'english');
  const [selected, setSelected] = useState<Book | null>(null);
  const [query, setQuery] = useState('');
  const [downloads, setDownloads] = useState<Record<string, DownloadRecord>>({});
  const [progress, setProgress] = useState<Record<string, number | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [downloadControllers, setDownloadControllers] = useState<Record<string, AbortController>>({});
  const controllersRef = useRef<Record<string, AbortController>>({});
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    const controllers = controllersRef.current;
    return () => { mountedRef.current = false; Object.values(controllers).forEach(controller => controller.abort()); };
  }, []);
  useEffect(() => {
    let active = true;
    void Promise.all(books.map(book => getDownloadedBook(book.id))).then(records => {
      if (active) setDownloads(Object.fromEntries(records.filter((record): record is DownloadRecord => Boolean(record)).map(record => [record.bookId, record])));
    });
    return () => { active = false; };
  }, [books]);
  async function startDownload(book: Book) {
    if (controllersRef.current[book.id]) return;
    const controller = new AbortController();
    controllersRef.current[book.id] = controller;
    setDownloadControllers(previous => ({ ...previous, [book.id]: controller }));
    setProgress(previous => ({ ...previous, [book.id]: null }));
    setErrors(previous => ({ ...previous, [book.id]: '' }));
    try {
      const record = await downloadBook(book.id, book.url, book.file_size_bytes ?? undefined, book.sha256 ?? undefined, book.content_version ?? '1',
        (written, total) => { if (mountedRef.current) setProgress(previous => ({ ...previous, [book.id]: total ? Math.min(100, Math.round(written / total * 100)) : null })); }, controller.signal);
      if (mountedRef.current) setDownloads(previous => ({ ...previous, [book.id]: record }));
    } catch (error) {
      const message = error instanceof Error && error.message === 'DOWNLOAD_CANCELLED' ? '' : error instanceof Error ? error.message : 'Download failed';
      if (mountedRef.current) setErrors(previous => ({ ...previous, [book.id]: controller.signal.aborted ? '' : message }));
    } finally {
      delete controllersRef.current[book.id];
      if (mountedRef.current) {
        setProgress(previous => { const next = { ...previous }; delete next[book.id]; return next; });
        setDownloadControllers(previous => { const next = { ...previous }; delete next[book.id]; return next; });
      }
    }
  }
  function removeDownload(book: Book) {
    Alert.alert(my ? 'ဒေါင်းလုဒ်ကို ဖယ်ရှားမည်လား' : 'Remove offline book?', my ? 'ဤစက်မှ ဖိုင်ကို ဖယ်ရှားပါမည်။' : 'This removes the stored file from this device.', [
      { text: my ? 'မဖယ်ရှားပါ' : 'Keep', style: 'cancel' },
      { text: my ? 'ဖယ်ရှားမည်' : 'Remove', style: 'destructive', onPress: () => void removeDownloadedBook(book.id).then(() => setDownloads(previous => { const next = { ...previous }; delete next[book.id]; return next; })) },
    ]);
  }
  function openBook(book: Book) {
    Keyboard.dismiss();
    setSelected(book);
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
    <TextInput accessibilityLabel={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} placeholder={my ? 'စာအုပ်ရှာရန်' : 'Find a book'}
      returnKeyType="search" onFocus={onSearchFocus} style={styles.search} value={query} onChangeText={setQuery} />
    <View style={styles.tabs}>
      <GlassButton accessibilityRole="button" accessibilityState={{ selected: !offlineOnly }} onPress={() => setOfflineOnly(false)} style={[styles.tab, !offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'စာအုပ်အားလုံး' : 'All books'}</Text></GlassButton>
      <GlassButton accessibilityRole="button" accessibilityState={{ selected: offlineOnly }} onPress={() => setOfflineOnly(true)} style={[styles.tab, offlineOnly && styles.selected]}><Text style={styles.tabText}>{my ? 'အော့ဖ်လိုင်း' : 'Offline books'} · {my ? burmeseNumber(Object.keys(downloads).length) : Object.keys(downloads).length}</Text></GlassButton>
    </View>
    <Text style={styles.hint}>{my ? burmeseNumber(visible.length) : visible.length} {my ? 'စာအုပ်' : 'books'}</Text>
    <View style={styles.grid}>
      {visible.map((book, index) => <View key={book.id} style={styles.book}>
        <View style={styles.bookRow}>
          <View accessible={false} style={[styles.cover, { backgroundColor: ['#705142', '#596b5b', '#786a4c', '#5a6473'][index % 4] }]}>
            <View style={styles.coverSpine} /><Text style={styles.coverNumber}>{my ? book.number.replace(/[0-9]/g, digit => burmeseNumber(Number(digit))) : book.number}</Text><View style={styles.coverRule} /><Text style={styles.coverMark}>ဓမ္မ</Text>
          </View>
          <View style={styles.bookInfo}>
            <Text numberOfLines={2} style={styles.bookTitle}>{book.title || (my ? 'တရားစာအုပ်' : 'Dhamma book')}</Text>
            <Text style={styles.pdf}>{my ? book.number.replace(/[0-9]/g, digit => burmeseNumber(Number(digit))) : book.number} · PDF{downloads[book.id] ? (my ? ' · အော့ဖ်လိုင်း' : ' · Offline') : ''}</Text>
          </View>
          <View style={styles.bookActions}>
            <IconButton icon="book" label={my ? 'ဖတ်မည်' : 'Read'} onPress={() => openBook(downloads[book.id] ? { ...book, url: new File(downloads[book.id].uri).uri } : book)} />
            {downloads[book.id] ? <IconButton icon="delete" label={my ? 'အော့ဖ်လိုင်းမှ ဖယ်ရှားမည်' : 'Remove download'} onPress={() => removeDownload(book)} /> :
              downloadControllers[book.id] ? <IconButton icon="close" label={my ? 'ဒေါင်းလုဒ် ပယ်ဖျက်မည်' : 'Cancel download'} onPress={() => downloadControllers[book.id].abort()} /> :
                <IconButton icon="download" label={my ? 'ဒေါင်းလုဒ်' : 'Download'} onPress={() => void startDownload(book)} />}
          </View>
        </View>
        {downloadControllers[book.id] && <View style={styles.downloadProgress}><ProgressBar my={my} progress={progress[book.id] ?? null} label={my ? 'ဒေါင်းလုဒ်လုပ်နေသည်' : 'Downloading'} /></View>}
        {errors[book.id] ? <Text accessibilityRole="alert" style={styles.error}>{my ? 'ဒေါင်းလုဒ် မအောင်မြင်ပါ။ ထပ်စမ်းပါ။' : 'Download failed. Please try again.'}</Text> : null}
      </View>)}
    </View>
    {!visible.length && <Text style={styles.hint}>{my ? 'စာအုပ် မရှိသေးပါ။' : 'No books available.'}</Text>}
    {selected && <MobilePdfReader book={selected} my={my} onRecord={onRecord} onClose={() => setSelected(null)} />}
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
  grid: { gap: 8 },
  search: { ...typography.body, minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.borderControl },
  book: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 13, gap: 4, borderBottomWidth: 4, borderBottomColor: '#c9b9a3', backgroundColor: '#f4f0e8', borderRadius: 8 },
  bookRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cover: { width: 56, height: 76, borderRadius: 3, padding: 8, justifyContent: 'space-between', overflow: 'hidden' },
  coverSpine: { position: 'absolute', left: 3, top: 0, bottom: 0, width: 2, backgroundColor: 'rgba(255,255,255,0.25)' },
  coverNumber: { color: '#f4e9d9', fontSize: 12, fontWeight: '700', textAlign: 'right' },
  coverRule: { height: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
  coverMark: { color: '#f4e9d9', fontSize: 10, textAlign: 'center' },
  bookInfo: { flex: 1, minWidth: 0, gap: 4 },
  bookActions: { flexDirection: 'row', gap: 4 },
  leadBook: { backgroundColor: colors.bgSubtle, borderLeftWidth: 3, borderLeftColor: colors.accentPrimary, paddingHorizontal: 16 },
  bookNumber: { color: colors.accentPrimary, fontSize: 24, fontWeight: '700' },
  bookTitle: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  pdf: { color: colors.inkSecondary, fontSize: 12, lineHeight: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' },
  downloadProgress: { gap: spacing[2], paddingVertical: spacing[2] },
  smallButton: { minHeight: touchTargets.min, justifyContent: 'center', paddingHorizontal: spacing[3], borderWidth: 1, borderColor: colors.borderControl, borderRadius: radii.md, alignSelf: 'flex-start' },
  actionText: { ...typography.caption, color: colors.accentPrimary, fontWeight: '600' },
  error: { ...typography.caption, color: colors.statusDanger },
});
