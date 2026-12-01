import AccountEntry from './AccountEntry';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createCatalogClient, finish, hostedApiOrigin, localDay, lotusRecord, reconcile, remainingSeconds, seedKeys } from '@repo/shared';
import type { PracticeState, PracticeUpdate } from '@repo/shared';
import MeritEmblem from './MeritEmblem';
import { localStorage } from './storage';

const origin = process.env.EXPO_PUBLIC_API_ORIGIN || hostedApiOrigin;
const catalog = createCatalogClient(origin);

const offeringKinds = ['water', 'light', 'flowers', 'meal', 'other'] as const;
type OfferingKind = (typeof offeringKinds)[number];

const meritActivities = ['precepts', 'reading', 'offering', 'listening'] as const;
type Activity = (typeof meritActivities)[number];

const meritLabels = {
  my: {
    menu: 'ကုသိုလ်', seeds: 'ကုသိုလ်မျိုးစေ့', empty: 'မျိုးစေ့ မရှိသေးပါ', log: 'ကုသိုလ်မှတ်တမ်း', save: 'သိမ်းမယ်',
    saved: 'ကုသိုလ်မှတ်တမ်း သိမ်းပြီးပါပြီ။', note: 'မှတ်စု', reflection: 'ဖတ်ပြီး မှတ်သားချက်',
    offeringType: 'အလှူအမျိုးအစား', offerings: { water: 'ရေချမ်း', light: 'ဆီမီး', flowers: 'ပန်း', meal: 'ဆွမ်း', other: 'အခြား' },
    preceptCount: 'ခံယူခဲ့သောသီလ', five: 'ငါးပါးသီလ', eight: 'ရှစ်ပါးသီလ', bookChapter: 'စာအုပ်နှင့် အခန်း',
    precepts: 'သီလခံယူခြင်း', reading: 'တရားစာဖတ်ခြင်း', offering: 'အလှူပြုခြင်း', listening: 'တရားနာခြင်း',
    names: ['သီလ', 'ပညာ', 'သဒ္ဓါ', 'ဝီရိယ', 'သတိ', 'သမာဓိ'],
  },
  en: {
    menu: 'Merit', seeds: 'Seeds of merit', empty: 'No seeds collected yet', log: 'Merit activity log', save: 'Save activity',
    saved: 'Merit activity saved.', note: 'Optional note', reflection: 'Reading reflection',
    offeringType: 'Offering type', offerings: { water: 'Water', light: 'Lamp', flowers: 'Flowers', meal: 'Meal', other: 'Other' },
    preceptCount: 'Precepts undertaken', five: 'Five precepts', eight: 'Eight precepts', bookChapter: 'Book and chapter',
    precepts: 'Undertaking precepts', reading: 'Reading', offering: 'Offering', listening: 'Listening to a teaching',
    names: ['Sīla', 'Paññā', 'Saddhā', 'Vīriya', 'Sati', 'Samādhi'],
  },
};

const durations = [5, 10, 15, 30];
const modes = ['sitting', 'walking'] as const;
type Mode = (typeof modes)[number];
type CatalogSummary = { books: number; talks: number; offline?: boolean } | 'unavailable';

const labels = {
  my: {
    today: 'ယနေ့ တရားအားထုတ်မှု', sitting: 'တရားထိုင်', walking: 'စင်္ကြံလျှောက်', minute: 'မိနစ်',
    start: 'စတင်မယ်', stop: 'ရပ်ပြီး သိမ်းမယ်', loading: 'မှတ်တမ်း ဖွင့်နေသည်…',
    error: 'မှတ်တမ်းကို အသုံးပြု၍ မရပါ။', retry: 'ပြန်စမ်းမယ်', saved: 'တရားအားထုတ်မှုကို သိမ်းပြီးပါပြီ။',
    journal: 'မှတ်တမ်း', sessions: 'အားထုတ်မှု', lotuses: 'ကြာပန်း', dhamma: 'တရားစာစု',
    books: 'စာအုပ်', talks: 'တရားတော်', offline: 'နောက်ဆုံးသိမ်းထားသော စာရင်း',
    catalogLoading: 'စာရင်း ဖွင့်နေသည်…', catalogError: 'စာရင်းကို ဖွင့်၍ မရပါ။',
  },
  en: {
    today: 'Today’s practice', sitting: 'Sitting', walking: 'Walking', minute: 'min',
    start: 'Begin practice', stop: 'End and save', loading: 'Loading practice…',
    error: 'Practice storage is unavailable.', retry: 'Try again', saved: 'Practice saved.',
    journal: 'Journal', sessions: 'sessions', lotuses: 'lotuses', dhamma: 'Dhamma library',
    books: 'books', talks: 'talk sources', offline: 'Last saved catalog',
    catalogLoading: 'Loading catalog…', catalogError: 'Catalog unavailable.',
  },
};

export default function App() {
  return <AccountEntry origin={origin}>{(account, openAccount) => (
    <PracticeApp key={account?.id ?? 'guest'} accountId={account?.id} openAccount={openAccount} />
  )}</AccountEntry>;
}

function PracticeApp({ accountId, openAccount }: { accountId?: string; openAccount: () => void }) {
  const [language, setLanguage] = useState<'my' | 'en'>('my');
  const [showMerit, setShowMerit] = useState(false);
  const [activity, setActivity] = useState<Activity>('precepts');
  const [preceptCount, setPreceptCount] = useState<'5' | '8'>('5');
  const [offeringKind, setOfferingKind] = useState<OfferingKind>('water');
  const [bookChapter, setBookChapter] = useState('');
  const [note, setNote] = useState('');
  const [meritSaved, setMeritSaved] = useState(false);
  const [mode, setMode] = useState<Mode>('sitting');
  const [duration, setDuration] = useState(15);
  const [practice, setPractice] = useState<PracticeState>();
  const [catalogSummary, setCatalogSummary] = useState<CatalogSummary>();
  const [storageError, setStorageError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [now, setNow] = useState(Date.now);
  const t = labels[language];
  const merit = meritLabels[language];
  const lotus = practice && lotusRecord(practice, now);
  const earnedToday = lotus?.flowers.some(flower => flower.day === localDay(now));
  const litSeeds = earnedToday ? seedKeys : seedKeys.filter(seed => lotus?.pending[seed]);
  const litNames = litSeeds.map(seed => merit.names[seedKeys.indexOf(seed)]);

  const session = practice?.active;
  const seconds = session ? remainingSeconds(session, now) : duration * 60;
  const clock = [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');

  const updatePractice = useCallback(async (update: PracticeUpdate) => {
    try {
      const next = await localStorage.updatePractice(update, accountId);
      setPractice(next);
      setNow(Date.now());
      setStorageError(false);
      return next;
    } catch {
      setStorageError(true);
    }
  }, [accountId]);

  const refresh = useCallback(() => updatePractice(state => reconcile(state, Date.now())), [updatePractice]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    let active = true;
    const controller = new AbortController();
    async function loadCatalog() {
      const [books, talks] = await Promise.all([
        catalog.books({ signal: controller.signal }),
        catalog.youtube({ signal: controller.signal }),
      ]);
      if (!active) return;
      setCatalogSummary({ books: books.length, talks: talks.length });
      const fetchedAt = Date.now();
      await Promise.allSettled([
        localStorage.writeCatalog(origin, 'books', { items: books, fetchedAt }),
        localStorage.writeCatalog(origin, 'youtube', { items: talks, fetchedAt }),
      ]);
    }
    void loadCatalog().catch(async () => {
      if (!active) return;
      const [books, talks] = await Promise.allSettled([
        localStorage.readCatalog(origin, 'books'), localStorage.readCatalog(origin, 'youtube'),
      ]);
      if (!active) return;
      const cachedBooks = books.status === 'fulfilled' ? books.value : null;
      const cachedTalks = talks.status === 'fulfilled' ? talks.value : null;
      setCatalogSummary(cachedBooks && cachedTalks
        ? { books: cachedBooks.items.length, talks: cachedTalks.items.length, offline: true }
        : 'unavailable');
    });
    return () => {
      active = false;
      controller.abort();
      subscription.remove();
    };
  }, [refresh]);

  useEffect(() => {
    if (!session || storageError) return;
    let finishing = false;
    const interval = setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (timestamp < session.deadline || finishing) return;
      finishing = true;
      void refresh().then(next => {
        if (next?.history[0]?.id === session.id) setSaved(true);
      });
    }, 250);
    return () => clearInterval(interval);
  }, [session, storageError, refresh]);

  async function togglePractice() {
    if (!practice || busy || storageError) return;
    setBusy(true);
    setSaved(false);
    const next = await updatePractice(state => {
      const timestamp = Date.now();
      if (session) return state.active?.id === session.id ? finish(state, timestamp) : state;
      const current = reconcile(state, timestamp);
      if (current.active) return current;
      return {
        ...current,
        active: {
          id: `mobile-${timestamp}-${current.history.length}`, kind: mode, localDay: localDay(timestamp),
          startedAt: timestamp, deadline: timestamp + duration * 60_000,
        },
      };
    });
    if (session && next?.history[0]?.id === session.id) setSaved(true);
    setBusy(false);
  }

  const canSaveMerit = Boolean(practice && !busy && !storageError &&
    (activity !== 'reading' || (bookChapter.trim() && note.trim())));

  async function saveMerit() {
    if (!canSaveMerit) return;
    const details = { precepts: preceptCount, reading: bookChapter.trim(), offering: offeringKind, listening: undefined };
    const detail = details[activity];
    setBusy(true);
    const next = await updatePractice(state => {
      const timestamp = Date.now();
      const entries = state.merit ?? [];
      return {
        ...state,
        merit: [...entries, { id: `merit-${timestamp}-${entries.length}`, day: localDay(timestamp), activity, detail, note: note.trim() }],
      };
    });
    if (next) {
      setNote('');
      setBookChapter('');
      setMeritSaved(true);
    }
    setBusy(false);
  }

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image source={require('../web/public/icon-192.png')} style={styles.logo} accessible={false} />
          <View>
            <Text style={styles.title} accessibilityRole="header">ဓမ္မဝိဇယ</Text>
            <Text style={styles.subtitle}>Dhamma Vijaya</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={openAccount} style={styles.language}>
          <Text style={styles.languageText}>{language === 'my' ? 'အကောင့်' : 'Account'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setLanguage(language === 'my' ? 'en' : 'my')} style={styles.language}>
          <Text style={styles.languageText}>{language === 'my' ? 'English' : 'မြန်မာ'}</Text>
        </Pressable>
      </View>

      <View style={styles.choices}>
        {[false, true].map(value => (
          <Pressable key={String(value)} accessibilityRole="button" accessibilityState={{ selected: showMerit === value }}
            onPress={() => setShowMerit(value)} style={[styles.mode, showMerit === value && styles.selected]}>
            <Text style={[styles.option, showMerit === value && styles.selectedText]}>{value ? merit.menu : t.today}</Text>
          </Pressable>
        ))}
      </View>

      {showMerit ? <>
        <Text style={styles.heading} accessibilityRole="header">{merit.menu}</Text>
        <View style={styles.practice}>
          <Text style={styles.cardHeading}>{merit.seeds} · {litSeeds.length}/6</Text>
          <MeritEmblem lit={litSeeds} label={litNames.join(', ') || merit.empty} />
          <View style={styles.choices}>
            {seedKeys.map((seed, index) => (
              <Text key={seed} style={[styles.seed, litSeeds.includes(seed) && styles.selected]}>
                {litSeeds.includes(seed) ? '✓ ' : ''}{merit.names[index]}
              </Text>
            ))}
          </View>
          <Text style={styles.muted}>{lotus ? `${lotus.flowers.length} ${t.lotuses}` : t.loading}</Text>
        </View>
        <View style={styles.practice}>
          <Text style={styles.cardHeading}>{merit.log}</Text>
          <View style={styles.choices}>
            {meritActivities.map(value => (
              <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: activity === value }}
                onPress={() => { setActivity(value); setMeritSaved(false); }} style={[styles.mode, activity === value && styles.selected]}>
                <Text style={[styles.option, activity === value && styles.selectedText]}>{merit[value]}</Text>
              </Pressable>
            ))}
          </View>
          {activity === 'precepts' && <View style={styles.meritField}>
            <Text style={styles.cardHeading}>{merit.preceptCount}</Text>
            <View style={styles.choices}>
              {(['5', '8'] as const).map(count => (
                <Pressable key={count} accessibilityRole="button" accessibilityState={{ selected: preceptCount === count }}
                  onPress={() => { setPreceptCount(count); setMeritSaved(false); }}
                  style={[styles.mode, preceptCount === count && styles.selected]}>
                  <Text style={[styles.option, preceptCount === count && styles.selectedText]}>{count === '5' ? merit.five : merit.eight}</Text>
                </Pressable>
              ))}
            </View>
          </View>}
          {activity === 'reading' && <View style={styles.meritField}>
            <Text style={styles.cardHeading}>{merit.bookChapter}</Text>
            <TextInput accessibilityLabel={merit.bookChapter} value={bookChapter} maxLength={160}
              onChangeText={value => { setBookChapter(value); setMeritSaved(false); }} style={[styles.note, styles.singleLine]} />
          </View>}
          {activity === 'offering' && <View style={styles.meritField}>
            <Text style={styles.cardHeading}>{merit.offeringType}</Text>
            <View style={styles.choices}>
              {offeringKinds.map(kind => (
                <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: offeringKind === kind }}
                  onPress={() => { setOfferingKind(kind); setMeritSaved(false); }}
                  style={[styles.mode, offeringKind === kind && styles.selected]}>
                  <Text style={[styles.option, offeringKind === kind && styles.selectedText]}>{merit.offerings[kind]}</Text>
                </Pressable>
              ))}
            </View>
          </View>}
          <TextInput accessibilityLabel={activity === 'reading' ? merit.reflection : merit.note}
            placeholder={activity === 'reading' ? merit.reflection : merit.note} placeholderTextColor="#665641"
            multiline maxLength={3000} value={note} onChangeText={value => { setNote(value); setMeritSaved(false); }} style={styles.note} />
          <Pressable accessibilityRole="button" onPress={() => void saveMerit()}
            disabled={!canSaveMerit}
            style={({ pressed }) => [styles.primary, (!canSaveMerit || pressed) && styles.dimmed]}>
            <Text style={styles.primaryText}>{merit.save}</Text>
          </Pressable>
          {meritSaved && <Text accessibilityLiveRegion="polite" style={styles.muted}>{merit.saved}</Text>}
          {practice?.merit?.slice().reverse().map(entry => (
            <View key={entry.id} style={styles.logEntry}>
              <Text style={styles.option}>{entry.activity === 'sitting' || entry.activity === 'samatha' ? t.sitting : merit[entry.activity]}</Text>
              {entry.detail && <Text style={styles.muted}>{entry.activity === 'precepts' && entry.detail === '5'
                ? merit.five : entry.activity === 'precepts' && entry.detail === '8' ? merit.eight
                  : entry.activity === 'offering' && Object.hasOwn(merit.offerings, entry.detail)
                    ? merit.offerings[entry.detail as OfferingKind] : entry.detail}</Text>}
              <Text style={styles.muted}>{entry.day}{entry.note ? ` · ${entry.note}` : ''}</Text>
            </View>
          ))}
        </View>
      </> : <>
      <Text style={styles.heading} accessibilityRole="header">{t.today}</Text>
      <View style={styles.practice}>
        {!session && <View style={styles.choices}>
          {modes.map(value => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: mode === value }}
              onPress={() => { setMode(value); setSaved(false); }} style={[styles.mode, mode === value && styles.selected]}>
              <Text style={[styles.option, mode === value && styles.selectedText]}>{t[value]}</Text>
            </Pressable>
          ))}
        </View>}
        <View style={styles.clockFace}>
          <Text style={styles.clock}>{clock}</Text>
          <Text style={styles.clockMode}>{t[session?.kind ?? mode]}</Text>
        </View>
        {!session && <View style={styles.choices}>
          {durations.map(value => (
            <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} ${t.minute}`}
              accessibilityState={{ selected: duration === value }} onPress={() => { setDuration(value); setSaved(false); }}
              style={[styles.duration, duration === value && styles.selected]}>
              <Text style={[styles.option, duration === value && styles.selectedText]}>{value} {t.minute}</Text>
            </Pressable>
          ))}
        </View>}
        <Pressable accessibilityRole="button" disabled={!practice || busy || storageError} onPress={() => void togglePractice()}
          style={({ pressed }) => [styles.primary, (!practice || busy || storageError || pressed) && styles.dimmed]}>
          <Text style={styles.primaryText}>{session ? t.stop : t.start}</Text>
        </Pressable>
        {!storageError && (!practice || saved) && <Text accessibilityLiveRegion="polite" style={styles.muted}>{saved ? t.saved : t.loading}</Text>}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryCard}>
          <Text accessibilityRole="header" style={styles.cardHeading}>{t.journal}</Text>
          <Text style={styles.muted}>{practice ? `${practice.history.length} ${t.sessions}` : '—'}</Text>
          <Text style={styles.muted}>{practice ? `${lotus?.flowers.length ?? 0} ${t.lotuses}` : '—'}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text accessibilityRole="header" style={styles.cardHeading}>{t.dhamma}</Text>
          {catalogSummary && catalogSummary !== 'unavailable' ? <>
            <Text style={styles.muted}>{catalogSummary.books} {t.books}</Text>
            <Text style={styles.muted}>{catalogSummary.talks} {t.talks}</Text>
            {catalogSummary.offline && <Text style={styles.muted}>{t.offline}</Text>}
          </> : <Text style={styles.muted}>{catalogSummary ? t.catalogError : t.catalogLoading}</Text>}
        </View>
      </View>
      </>}
      {storageError && <View style={styles.feedback}>
        <Text accessibilityRole="alert" style={styles.muted}>{t.error}</Text>
        <Pressable accessibilityRole="button" style={styles.language} onPress={() => void refresh()}>
          <Text style={styles.languageText}>{t.retry}</Text>
        </Pressable>
      </View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8f4eb' },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 30, gap: 16 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 48, height: 48 },
  title: { color: '#30271d', fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#665641', fontSize: 13 },
  language: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: '#baab91' },
  languageText: { color: '#4e3d27', fontWeight: '600' },
  heading: { color: '#30271d', fontSize: 25, fontWeight: '700' },
  practice: { backgroundColor: '#fffdf7', borderRadius: 28, borderWidth: 1, borderColor: '#e4d8c3', padding: 16, gap: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mode: { flexGrow: 1, minWidth: '43%', minHeight: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', padding: 8, backgroundColor: '#f3ede0' },
  duration: { flexGrow: 1, minWidth: 60, minHeight: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', padding: 6, backgroundColor: '#f3ede0' },
  selected: { backgroundColor: '#eee0b9', borderWidth: 1, borderColor: '#aa8543' },
  option: { color: '#574b39', textAlign: 'center' },
  selectedText: { color: '#3e2c10', fontWeight: '700' },
  clockFace: { alignSelf: 'center', width: '86%', maxWidth: 242, minHeight: 182, padding: 16, borderRadius: 34, borderWidth: 1, borderColor: '#b69451', backgroundColor: '#f8f1dd', justifyContent: 'center', alignItems: 'center' },
  clock: { color: '#35291b', fontSize: 54, fontWeight: '300', fontVariant: ['tabular-nums'], textAlign: 'center' },
  clockMode: { color: '#6a5838', fontSize: 14, textAlign: 'center' },
  primary: { minHeight: 52, padding: 10, backgroundColor: '#4a3d28', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff9eb', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  dimmed: { opacity: 0.6 },
  feedback: { gap: 8, alignItems: 'flex-start' },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  summaryCard: { flex: 1, minWidth: 132, backgroundColor: '#fffdf7', borderRadius: 18, borderWidth: 1, borderColor: '#e4d8c3', padding: 14, gap: 4 },
  cardHeading: { fontSize: 16, fontWeight: '700', color: '#382b1b', marginBottom: 5 },
  seed: { padding: 8, borderRadius: 10, overflow: 'hidden', backgroundColor: '#f3ede0', color: '#574b39' },
  note: { minHeight: 68, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#baab91', color: '#30271d', textAlignVertical: 'top' },
  meritField: { gap: 4 },
  singleLine: { minHeight: 44, textAlignVertical: 'center' },
  logEntry: { gap: 4, borderTopWidth: 1, borderTopColor: '#e4d8c3', paddingTop: 10, alignItems: 'flex-start' },
  muted: { color: '#625643', fontSize: 13 },
});
