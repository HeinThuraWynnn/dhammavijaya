import GlassButton from './GlassButton';
import LanguageToggle, { type Language } from './LanguageToggle';
import AccountEntry from './AccountEntry';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, createCatalogClient, currentMeritRound, finish, hostedApiOrigin, localDay, lotusRecord, radii, recordMeritPractice, recordQualifyingTimerPractice, reconcile, seedKeys, spacing, startMeritRound, touchTargets, typography } from '@repo/shared';
import type { PracticeSession, PracticeState, PracticeUpdate, Catalogs } from '@repo/shared';
import { ActiveSession, CompletionCard, formatSessionMinutes } from './ActiveSession';
import { IconAccount, IconJournal, IconLotus, IconTalks, IconToday } from './Icons';
import TalkPlayer from './TalkPlayer';
import MobileBookShelf from './MobileBookShelf';
import MeritEmblem from './MeritEmblem';
import { localStorage } from './storage';
import { connectivity, type ConnectivitySnapshot } from './connectivity';

const origin = process.env.EXPO_PUBLIC_API_ORIGIN || hostedApiOrigin;
const catalog = createCatalogClient(origin);

const offeringKinds = ['water', 'light', 'flowers', 'meal', 'other'] as const;
type OfferingKind = (typeof offeringKinds)[number];

const meritActivities = ['precepts', 'reading', 'offering', 'listening'] as const;
type Activity = (typeof meritActivities)[number];

const meritLabels = {
  my: {
    menu: 'ကုသိုလ်', seeds: 'ကုသိုလ်မျိုးစေ့', empty: 'မျိုးစေ့ မရှိသေးပါ', log: 'ကုသိုလ်မှတ်တမ်း', save: 'သိမ်းမည်',
    saved: 'ကုသိုလ်မှတ်တမ်း သိမ်းပြီးပါပြီ။', note: 'မှတ်စု', reflection: 'ဖတ်ပြီး မှတ်သားမိတာ',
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

const durations = [5, 10, 15, 20, 30, 45, 60];
const modes = ['sitting', 'walking'] as const;
type Mode = (typeof modes)[number];
type CatalogResult<T> = { items: T; offline: boolean } | 'unavailable';

const labels = {
  my: {
    today: 'ယနေ့ တရားအားထုတ်မှု', todayTab: 'ယနေ့', sitting: 'ထိုင်တရား', walking: 'စင်္ကြံတရား', minute: 'မိနစ်',
    underMinute: '၁ မိနစ်အောက်', todayTotal: 'ယနေ့ အားထုတ်ချိန်',
    start: 'စတင်မည်', stop: 'ရပ်မည်', loading: 'မှတ်တမ်း ဖွင့်နေသည်…',
    error: 'မှတ်တမ်းကို အသုံးပြု၍ မရပါ။', retry: 'ပြန်စမ်းမည်',
    journal: 'မှတ်တမ်း', sessions: 'အားထုတ်မှု', lotuses: 'ကြာပန်း', dhamma: 'တရားစာစု',
    books: 'စာအုပ်', talks: 'တရားတော်', offline: 'နောက်ဆုံးသိမ်းထားသော စာရင်း',
    catalogLoading: 'စာရင်း ဖွင့်နေသည်…', catalogError: 'စာရင်းကို ဖွင့်၍ မရပါ။',
    activeHint: 'အေးချမ်းစွာ ရှုမှတ်ပွားများပါ။',
    stopConfirmTitle: 'တရားအားထုတ်မှုကို ရပ်မည်လား',
    stopConfirmBody: 'ယခုအထိ အားထုတ်ခဲ့သည့် အချိန်ကို မှတ်တမ်းထဲတွင် သိမ်းဆည်းထားပါမည်။',
    elapsedSoFar: 'ယခုအထိ ကြာချိန်',
    continueMeditating: 'ဆက်လုပ်မည်',
    endAndSave: 'ရပ်ပြီး သိမ်းမည်',
    completionTitle: 'တရားအားထုတ်ချိန် ပြည့်မြောက်ပါပြီ',
    savedTitle: 'တရားအားထုတ်မှုကို သိမ်းပြီးပါပြီ',
    completedDuration: 'အားထုတ်ခဲ့သည့် ကြာချိန်',
    sessionType: 'အမျိုးအစား',
    meritRecorded: '၁၀ မိနစ်ပြည့်သဖြင့် ကုသိုလ်မှတ်တမ်းတွင် ထည့်သွင်းပြီးပါပြီ',
    returnToToday: 'တရားမှတ်မည်',
    viriya: 'ဝီရိယ', sati: 'သတိ', samadhi: 'သမာဓိ',
  },
  en: {
    today: 'Today’s practice', todayTab: 'Today', sitting: 'Sitting', walking: 'Walking meditation', minute: 'min',
    underMinute: 'Under 1 min', todayTotal: 'Practice today',
    start: 'Begin practice', stop: 'End session', loading: 'Loading practice…',
    error: 'Practice storage is unavailable.', retry: 'Try again',
    journal: 'Journal', sessions: 'sessions', lotuses: 'lotuses', dhamma: 'Dhamma library',
    books: 'books', talks: 'talk sources', offline: 'Last saved catalog',
    catalogLoading: 'Loading catalog…', catalogError: 'Catalog unavailable.',
    activeHint: 'Practise calmly with mindfulness.',
    stopConfirmTitle: 'End this session early?',
    stopConfirmBody: 'The time practiced so far will be saved to your local history.',
    elapsedSoFar: 'Elapsed so far',
    continueMeditating: 'Continue',
    endAndSave: 'End and save',
    completionTitle: 'Practice session complete',
    savedTitle: 'Practice session saved',
    completedDuration: 'Duration practiced',
    sessionType: 'Practice type',
    meritRecorded: 'Included in your private Merit record (10+ min)',
    returnToToday: 'Practice again',
    viriya: 'Vīriya', sati: 'Sati', samadhi: 'Samādhi',
  },
};

export default function App() {
  const [language, setLanguage] = useState<Language>('my');
  return <SafeAreaProvider>
    <AccountEntry origin={origin} language={language} setLanguage={setLanguage}>{(account, openAccount) => (
      <PracticeApp key={account?.id ?? 'guest'} accountId={account?.id} openAccount={openAccount} language={language} setLanguage={setLanguage} />
    )}</AccountEntry>
  </SafeAreaProvider>;
}

function PracticeApp({ accountId, openAccount, language, setLanguage }: { accountId?: string; openAccount: () => void; language: Language; setLanguage: (language: Language) => void }) {
  const { height: windowHeight } = useWindowDimensions();
  const compact = windowHeight < 760;
  const [tab, setTab] = useState<'today' | 'merit' | 'talks' | 'journal'>('today');
  const showMerit = tab === 'merit';
  const [activity, setActivity] = useState<Activity>('precepts');
  const [preceptCount, setPreceptCount] = useState<'5' | '8'>('5');
  const [offeringKind, setOfferingKind] = useState<OfferingKind>('water');
  const [bookChapter, setBookChapter] = useState('');
  const [note, setNote] = useState('');
  const [meritSaved, setMeritSaved] = useState(false);
  const [recordingPractice, setRecordingPractice] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('sitting');
  const [duration, setDuration] = useState(15);
  const [practice, setPractice] = useState<PracticeState>();
  const [lastFinished, setLastFinished] = useState<PracticeSession | null>(null);
  const [todayNow, setTodayNow] = useState(() => Date.now());
  const [books, setBooks] = useState<CatalogResult<Catalogs['books']>>();
  const [talks, setTalks] = useState<CatalogResult<Catalogs['youtube']>>();
  const [talkSection, setTalkSection] = useState<'books' | 'talks'>('talks');
  const [selectedTalk, setSelectedTalk] = useState<Catalogs['youtube'][number] | null>(null);
  const [talkMinimized, setTalkMinimized] = useState(false);
  const [connection, setConnection] = useState<ConnectivitySnapshot>(connectivity.current());
  const talksLabel = language === 'my' ? 'တရားတော်များ' : 'Dhamma talks';
  const [storageError, setStorageError] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = labels[language];
  const merit = meritLabels[language];
  const todayDay = localDay(todayNow);
  const lotus = practice && lotusRecord(practice, todayNow);
  const earnedToday = lotus?.flowers.some(flower => flower.day === todayDay);
  const litSeeds = earnedToday ? seedKeys : seedKeys.filter(seed => lotus?.pending[seed]);
  const litNames = litSeeds.map(seed => merit.names[seedKeys.indexOf(seed)]);

  const session = practice?.active ?? null;
  const setupClock = `${String(duration).padStart(2, '0')}:00`;
  const activeToday = Boolean(session) && tab === 'today';

  const updatePractice = useCallback(async (update: PracticeUpdate) => {
    try {
      const next = await localStorage.updatePractice(update, accountId);
      setPractice(next);
      setTodayNow(Date.now());
      setStorageError(false);
      return next;
    } catch {
      setStorageError(true);
    }
  }, [accountId]);

  const refresh = useCallback(async () => {
    let recovered: PracticeSession | null = null;
    const next = await updatePractice(state => {
      const reconciled = reconcile(state, Date.now());
      if (reconciled !== state && state.active && !reconciled.active && reconciled.history[0]?.id === state.active.id) {
        recovered = reconciled.history[0];
      }
      return reconciled;
    });
    if (next && recovered) {
      const credited = await updatePractice(state => recordQualifyingTimerPractice(state, recovered!));
      setLastFinished(recovered);
      return credited ?? next;
    }
    return next;
  }, [updatePractice]);

  useEffect(() => {
    const unsubscribe = connectivity.subscribe(setConnection);
    void connectivity.check(origin + '/api/v1/books');
    void Promise.resolve().then(refresh);
    let controller = new AbortController();
    async function load<K extends keyof Catalogs>(kind: K, fetchItems: (options: RequestInit) => Promise<Catalogs[K]>,
      show: (result: CatalogResult<Catalogs[K]>) => void, signal: AbortSignal) {
      const cached = await localStorage.readCatalog(origin, kind).catch(() => null);
      if (cached && !signal.aborted) show({ items: cached.items, offline: true });
      if (connectivity.current().status === 'OFFLINE') {
        if (!cached && !signal.aborted) show('unavailable');
        return;
      }
      try {
        const items = await fetchItems({ signal });
        if (signal.aborted) return;
        show({ items, offline: false });
        await localStorage.writeCatalog(origin, kind, { items, fetchedAt: Date.now() }).catch(() => {});
      } catch {
        if (!signal.aborted) show(cached ? { items: cached.items, offline: true } : 'unavailable');
      }
    }
    function refreshCatalog() {
      controller.abort();
      controller = new AbortController();
      void load('books', catalog.books, setBooks, controller.signal);
      void load('youtube', catalog.youtube, setTalks, controller.signal);
    }
    refreshCatalog();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') { void refresh(); refreshCatalog(); }
    });
    const unsubscribeConnectivity = connectivity.subscribe(state => {
      if (state.status === 'ONLINE') refreshCatalog();
    });
    return () => {
      unsubscribe();
      unsubscribeConnectivity();
      controller.abort();
      subscription.remove();
    };
  }, [refresh]);

  async function startSession() {
    if (!practice || busy || storageError || session) return;
    setBusy(true);
    setLastFinished(null);
    await updatePractice(state => {
      const timestamp = Date.now();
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
    setBusy(false);
  }

  async function stopSession() {
    if (!session || busy || storageError) return;
    setBusy(true);
    let stoppedSession: PracticeSession | null = null;
    const next = await updatePractice(state => {
      if (state.active?.id !== session.id) return state;
      const finished = finish(state, Date.now());
      if (finished !== state) stoppedSession = finished.history[0] ?? null;
      if (finished === state || !stoppedSession) return finished;
      return recordQualifyingTimerPractice(finished, stoppedSession);
    });
    if (next && stoppedSession) setLastFinished(stoppedSession);
    setBusy(false);
  }

  async function handleComplete() {
    const finished = await refresh();
    if (finished?.history[0]) await updatePractice(state => {
      const session = finished.history[0];
      return recordQualifyingTimerPractice(state, session);
    });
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
      let nextState: PracticeState = {
        ...state,
        merit: [...entries, { id: `merit-${timestamp}-${entries.length}`, day: localDay(timestamp), activity, detail, note: note.trim() }],
      };
      const category = { precepts: 'sila', reading: 'panna', offering: 'saddha', listening: 'viriya' }[activity] as 'sila'|'panna'|'saddha'|'viriya';
      const round = currentMeritRound(nextState, timestamp);
      if (round.round && round.count === 6) nextState = startMeritRound(nextState, timestamp, `round-${timestamp}`);
      return recordMeritPractice(nextState, { id: `merit-${timestamp}-${entries.length}`, category, kind: activity, detail, note: note.trim(), recordedAt: timestamp });
    });
    if (next) {
      setNote('');
      setBookChapter('');
      setMeritSaved(true);
    }
    setBusy(false);
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView alwaysBounceVertical={false} key={tab} style={styles.screen} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" contentContainerStyle={[styles.page, compact && styles.compactPage, activeToday && styles.timerPage]}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image source={require('../web/site-assets/icon-192.png')} style={styles.logo} accessible={false} />
            <View>
              <Text style={styles.title} accessibilityRole="header">{language === 'my' ? 'ဓမ္မဝိဇယ' : 'Dhamma Vijaya'}</Text>

            </View>
          </View>
          <View style={styles.headerActions}>
              <GlassButton accessibilityRole="button" accessibilityLabel={language === 'my' ? 'အကောင့်' : 'Account'} onPress={openAccount} style={styles.headerButton}>
                <IconAccount size={18} color={colors.accentPrimary} />
              </GlassButton>
              <LanguageToggle language={language} onChange={setLanguage} />
          </View>
        </View>

        {!activeToday && tab !== 'today' && connection.status !== 'ONLINE' && <Text style={styles.networkHint}>{connection.status === 'OFFLINE' ? (language === 'my' ? 'အော့ဖ်လိုင်း · သိမ်းထားသော အကြောင်းအရာများကို ရနိုင်ပါသည်။' : 'Offline · saved content is available.') : connection.status === 'SERVER_UNAVAILABLE' ? (language === 'my' ? 'ဆာဗာကို ခဏတာ အသုံးမပြုနိုင်ပါ။' : 'The service is temporarily unavailable.') : connection.status === 'DEGRADED' ? (language === 'my' ? 'အင်တာနက်ချိတ်ဆက်မှု မတည်ငြိမ်ပါ။' : 'Internet access is limited.') : (language === 'my' ? 'ချိတ်ဆက်မှုကို စစ်ဆေးနေသည်။' : 'Checking connection.')}</Text>}

        {tab === 'journal' ? <View style={styles.summaryCard}>
          <Text accessibilityRole="header" style={styles.heading}>{t.journal}</Text>
          <Text style={styles.cardHeading}>{language === 'my' ? 'အားထုတ်မှုမှတ်တမ်း' : 'Practice history'}</Text>
          {(practice?.history ?? []).map(entry => <View key={entry.id} style={styles.logEntry}>
            <Text style={styles.option}>{entry.kind === 'walking' ? t.walking : t.sitting}</Text>
            <Text style={styles.muted}>{new Date(entry.startedAt).toLocaleString(language === 'my' ? 'my-MM' : 'en', { dateStyle: 'medium', timeStyle: 'short' })} · {formatSessionMinutes(entry.endedAt - entry.startedAt, t)}</Text>
          </View>)}
          {!practice?.history.length && <Text style={styles.muted}>{language === 'my' ? 'မှတ်တမ်း မရှိသေးပါ။' : 'No practice sessions yet.'}</Text>}
          <Text style={styles.cardHeading}>{language === 'my' ? 'နေ့စဉ် ကုသိုလ်မျိုးစေ့' : 'Daily activity'}</Text>
          <Text style={styles.muted}>{practice ? `${lotus?.flowers.length ?? 0} ${t.lotuses}` : '—'}</Text>
          {(practice?.meritRounds ?? []).slice().reverse().map((round, index) => {
            const entries = (practice?.meritActivities ?? []).filter(entry => entry.roundId === round.id);
            return <View key={round.id} style={styles.logEntry}><Text style={styles.option}>{round.completedAt ? (language === 'my' ? 'ကုသိုလ်မျိုးစေ့မှတ်တမ်း' : 'Seeds of merit record') : `Round ${index + 1}`} · {round.day} · {entries.length}/6</Text>
              {entries.map(entry => <Text key={entry.id} style={styles.muted}>{merit.names[seedKeys.indexOf(entry.category)]} · {entry.detail || entry.kind}{entry.note ? ` · ${entry.note}` : ''}</Text>)}
            </View>;
          })}
        </View> : tab === 'talks' ? <>
          <Text accessibilityRole="header" style={styles.heading}>{talksLabel}</Text>
          <View style={styles.choices}>
            <GlassButton accessibilityRole="tab" accessibilityState={{ selected: talkSection === 'books' }} onPress={() => setTalkSection('books')} style={[styles.mode, talkSection === 'books' && styles.selected]}>
              <Text style={[styles.option, talkSection === 'books' && styles.selectedText]}>{language === 'my' ? 'ဓမ္မစာပေ' : 'Dhamma literature'}</Text>
            </GlassButton>
            <GlassButton accessibilityRole="tab" accessibilityState={{ selected: talkSection === 'talks' }} onPress={() => setTalkSection('talks')} style={[styles.mode, talkSection === 'talks' && styles.selected]}>
              <Text style={[styles.option, talkSection === 'talks' && styles.selectedText]}>{language === 'my' ? 'ဓမ္မတရားတော်များ' : 'Dhamma talks'}</Text>
            </GlassButton>
          </View>
          {talkSection === 'books' ? books && books !== 'unavailable' ? <MobileBookShelf books={books.items} my={language === 'my'} onRecord={book => {
            const timestamp = Date.now();
            void updatePractice(state => {
              const current = currentMeritRound(state, timestamp);
              const base = current.round?.completedAt ? startMeritRound(state, timestamp, `round-${timestamp}`) : state;
              return recordMeritPractice(base, { id: `reading-${timestamp}-${book.id}`, category: 'panna', kind: 'reading', detail: book.title || book.number, recordedAt: timestamp, startRoundIfNeeded: true });
            });
          }} /> : <Text style={styles.muted}>{books ? t.catalogError : t.catalogLoading}</Text> : talks && talks !== 'unavailable' ? <>
            {talks.offline && <Text style={styles.muted}>{t.offline}</Text>}
            {!talks.items.length && <Text style={styles.muted}>{language === 'my' ? 'တရားတော် မရှိသေးပါ။' : 'No talks available yet.'}</Text>}
            {talks.items.map(talk => <GlassButton key={talk.id} accessibilityRole="button"
              style={styles.collectionRow} onPress={() => { setTalkMinimized(false); setSelectedTalk(talk); }}>
              <Text style={styles.muted}>YouTube · {talk.kind}</Text>
              <Text style={styles.cardHeading}>{talk.title}</Text>
            </GlassButton>)}
            {talks.items.map(talk => <GlassButton key={`record-${talk.id}`} accessibilityRole="button" disabled={recordingPractice === talk.id} onPress={async () => {
              if (recordingPractice === talk.id) return;
              setRecordingPractice(talk.id);
              const timestamp = Date.now();
              await updatePractice(state => {
                const current = currentMeritRound(state, timestamp);
                const base = current.round?.completedAt ? startMeritRound(state, timestamp, `round-${timestamp}`) : state;
                return recordMeritPractice(base, { id: `listen-${timestamp}-${talk.id}`, category: 'viriya', kind: 'listening', detail: talk.title, recordedAt: timestamp, startRoundIfNeeded: true });
              });
              setRecordingPractice(null);
            }}><Text style={styles.muted}>{recordingPractice === talk.id ? (language === 'my' ? 'သိမ်းနေသည်…' : 'Saving…') : (language === 'my' ? `တရားနာပြီး မှတ်ရန် · ${talk.title}` : `Record listening · ${talk.title}`)}</Text></GlassButton>)}
          </> : <Text style={styles.muted}>{talks ? t.catalogError : t.catalogLoading}</Text>}
        </> : showMerit ? <>
          <Text style={styles.heading} accessibilityRole="header">{merit.menu}</Text>
          <View style={styles.practice}>
            <Text style={styles.cardHeading}>{merit.seeds}</Text>
            <Text style={styles.muted}>{language === 'my' ? 'ယနေ့ မပြည့်သေးသော မျိုးစေ့များကို နောက်နေ့တွင် ဆက်လက်စုဆောင်းနိုင်ပါသည်။' : 'Seeds carry forward until all six form a lotus.'}</Text>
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
                <GlassButton key={value} accessibilityRole="button" accessibilityState={{ selected: activity === value }}
                  onPress={() => { setActivity(value); setMeritSaved(false); }} style={[styles.mode, activity === value && styles.selected]}>
                  <Text style={[styles.option, activity === value && styles.selectedText]}>{merit[value]}</Text>
                </GlassButton>
              ))}
            </View>
            {activity === 'precepts' && <View style={styles.meritField}>
              <Text style={styles.cardHeading}>{merit.preceptCount}</Text>
              <View style={styles.choices}>
                {(['5', '8'] as const).map(count => (
                  <GlassButton key={count} accessibilityRole="button" accessibilityState={{ selected: preceptCount === count }}
                    onPress={() => { setPreceptCount(count); setMeritSaved(false); }}
                    style={[styles.mode, preceptCount === count && styles.selected]}>
                    <Text style={[styles.option, preceptCount === count && styles.selectedText]}>{count === '5' ? merit.five : merit.eight}</Text>
                  </GlassButton>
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
                  <GlassButton key={kind} accessibilityRole="button" accessibilityState={{ selected: offeringKind === kind }}
                    onPress={() => { setOfferingKind(kind); setMeritSaved(false); }}
                    style={[styles.mode, offeringKind === kind && styles.selected]}>
                    <Text style={[styles.option, offeringKind === kind && styles.selectedText]}>{merit.offerings[kind]}</Text>
                  </GlassButton>
                ))}
              </View>
            </View>}
            <TextInput accessibilityLabel={activity === 'reading' ? merit.reflection : merit.note}
              placeholder={activity === 'reading' ? merit.reflection : merit.note} placeholderTextColor={colors.inkMuted}
              multiline maxLength={3000} value={note} onChangeText={value => { setNote(value); setMeritSaved(false); }} style={styles.note} />
            <GlassButton accessibilityRole="button" onPress={() => void saveMerit()}
              disabled={!canSaveMerit}
              style={({ pressed }) => [styles.primary, (!canSaveMerit || pressed) && styles.dimmed]}>
              <Text style={styles.primaryText}>{merit.save}</Text>
            </GlassButton>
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
          {session ? (
            <ActiveSession
              key={session.id}
              session={session}
              busy={busy}
              labels={t}
              onComplete={handleComplete}
              onConfirmStop={stopSession}
            />
          ) : lastFinished ? (
            <CompletionCard
              session={lastFinished}
              labels={t}
              onReturn={() => setLastFinished(null)}
            />
          ) : (
            <View style={styles.practice}>
              <View style={styles.choices}>
                {modes.map(value => (
                  <GlassButton key={value} accessibilityRole="button" accessibilityState={{ selected: mode === value }}
                    onPress={() => setMode(value)} style={[styles.mode, styles.practiceMode, mode === value && styles.selected, mode === value && styles.practiceModeSelected]}>
                    <Text style={[styles.option, mode === value && styles.selectedText]}>{t[value]}</Text>
                  </GlassButton>
                ))}
              </View>
              <View style={styles.clockFace}>
                <Text style={styles.clock}>{setupClock}</Text>
                <Text style={styles.clockMode}>{t[mode]}</Text>
              </View>
              <View style={styles.choices}>
                {durations.map(value => (
                  <GlassButton key={value} accessibilityRole="button" accessibilityLabel={`${value} ${t.minute}`}
                    accessibilityState={{ selected: duration === value }} onPress={() => setDuration(value)}
                    style={[styles.duration, duration === value && styles.selected]}>
                    <Text style={[styles.option, duration === value && styles.selectedText]}>{value} {t.minute}</Text>
                  </GlassButton>
                ))}
              </View>
              <GlassButton accessibilityRole="button" disabled={!practice || busy || storageError} onPress={() => void startSession()}
                style={({ pressed }) => [styles.primary, (!practice || busy || storageError || pressed) && styles.dimmed]}>
                <Text style={styles.primaryText}>{practice ? t.start : t.loading}</Text>
              </GlassButton>
            </View>
          )}


        </>}
        {storageError && <View style={styles.feedback}>
          <Text accessibilityRole="alert" style={styles.errorText}>{t.error}</Text>
          <GlassButton accessibilityRole="button" style={styles.headerButton} onPress={() => void refresh()}>
            <Text style={styles.headerButtonText}>{t.retry}</Text>
          </GlassButton>
        </View>}
      </ScrollView>
      {selectedTalk && <TalkPlayer talk={selectedTalk} my={language === 'my'} minimized={talkMinimized}
        onMinimize={() => setTalkMinimized(value => !value)}
        close={() => { setSelectedTalk(null); setTalkMinimized(false); }} />}

        <View style={styles.bottomNav} accessibilityRole="tablist">
          {([
            ['today', t.todayTab, IconToday],
            ['journal', t.journal, IconJournal],
            ['merit', merit.menu, IconLotus],
            ['talks', talksLabel, IconTalks],
          ] as const).map(([key, label, Icon]) => {
            const selected = tab === key;
            return <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label}
              accessibilityState={{ selected }} onPress={() => setTab(key)}
              style={[styles.bottomTab, selected && styles.bottomTabSelected]}>
              <Icon size={20} color={selected ? colors.accentPrimary : colors.inkSecondary} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.bottomTabLabel, selected && styles.selectedText]}>{label}</Text>
            </Pressable>;
          })}
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgCanvas },
  screen: { flex: 1, backgroundColor: colors.bgCanvas },
  page: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
    gap: spacing[4],
  },
  timerPage: { flexGrow: 1, paddingBottom: spacing[1] },
  compactPage: { paddingTop: spacing[2], paddingBottom: spacing[3], gap: spacing[3] },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
    paddingBottom: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  collectionRow: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderControl },
  headerQuiet: { borderBottomColor: 'transparent' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], flexShrink: 1 },
  logo: { width: 40, height: 40 },
  title: { color: colors.inkPrimary, fontSize: 19, lineHeight: 38, fontWeight: '700' },
  subtitle: { color: colors.inkSecondary, fontSize: 13, lineHeight: 26 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  headerButton: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    paddingHorizontal: spacing[3],
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.bgSurface,
  },
  headerButtonText: { ...typography.bodySmall, color: colors.accentPrimary, fontWeight: '600' },
  todayHeader: { gap: spacing[2] },
  meritFlowers: { width: 150, height: 142, alignSelf: 'center', position: 'relative', marginVertical: spacing[3] },
  meritPetal: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.borderControl, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgSurface, position: 'absolute' },
  meritPetalFilled: { backgroundColor: colors.accentLotus, borderColor: colors.accentLotus },
  meritActionList: { gap: spacing[2], marginBottom: spacing[3] },
  todayPill: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radii.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  todayTotalValue: { ...typography.caption, color: colors.accentPrimary, fontWeight: '700' },
  heading: { ...typography.h1, color: colors.inkPrimary, fontWeight: '700' },
  practice: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    padding: spacing[1],
    gap: spacing[4],
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  mode: {
    flexGrow: 0,
    flexBasis: '48%',
    minHeight: touchTargets.primary,
    borderRadius: 4,
    borderWidth: 0,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: 'transparent',
  },
  practiceMode: { borderWidth: 1, borderColor: colors.borderControl, borderRadius: radii.md },
  practiceModeSelected: { borderColor: colors.accentPrimary },
  duration: {
    flexGrow: 1,
    minWidth: 74,
    minHeight: touchTargets.min,
    borderRadius: radii.pill,
    borderWidth: 0,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: 'transparent',
  },
  selected: { backgroundColor: colors.bgTint, borderWidth: 0, borderColor: 'transparent' },
  option: { ...typography.bodySmall, color: colors.inkPrimary, textAlign: 'center' },
  selectedText: { color: colors.accentPrimary, fontWeight: '700' },
  clockFace: {
    alignSelf: 'center',
    minWidth: 168, minHeight: 168, aspectRatio: 1,
    padding: spacing[2],
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accentGoldDecorative,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing[1],
  },
  clock: {
    ...typography.displayTimer,
    color: colors.inkPrimary,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  clockMode: { ...typography.bodySmall, color: colors.inkSecondary, textAlign: 'center' },
  primary: {
    alignSelf: 'center',
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practiceAction: { backgroundColor: colors.accentPrimary },
  primaryText: { ...typography.body, color: colors.inkInverse, fontWeight: '700', textAlign: 'center' },
  dimmed: { opacity: 0.6 },
  feedback: { gap: spacing[2], alignItems: 'flex-start' },
  networkHint: { ...typography.caption, color: colors.inkSecondary, paddingVertical: spacing[1] },
  summary: { gap: spacing[3] },
  summaryCard: {
    borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingVertical: 12,
    gap: spacing[1],
  },
  cardHeading: { ...typography.h3, fontWeight: '700', color: colors.inkPrimary, marginBottom: spacing[1] },
  seed: {
    ...typography.bodySmall,
    width: '30%',
    maxWidth: '30%',
    minHeight: touchTargets.min,
    justifyContent: 'center',
    textAlign: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
    backgroundColor: colors.bgSubtle,
    color: colors.inkPrimary,
  },
  note: {
    ...typography.body,
    minHeight: 72,
    padding: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.bgSurface,
    color: colors.inkPrimary,
    textAlignVertical: 'top',
  },
  meritField: { gap: spacing[2] },
  singleLine: { minHeight: touchTargets.min, textAlignVertical: 'center' },
  logEntry: { gap: spacing[1], borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingTop: spacing[3], alignItems: 'flex-start' },
  muted: { ...typography.caption, color: colors.inkMuted },
  errorText: { ...typography.bodySmall, color: colors.statusDanger },
  bottomNav: {
    flexDirection: 'row',
    marginHorizontal: spacing[3], marginVertical: spacing[2], padding: 4,
    borderRadius: 36, borderWidth: 1, borderColor: colors.borderSubtle,
    backgroundColor: 'rgba(255,253,248,0.94)',
    boxShadow: '0 3px 10px rgba(74,52,36,0.15), inset 0 1px 1px rgba(255,255,255,0.90)',
  },
  bottomTab: {
    flex: 1, minHeight: touchTargets.nav, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  bottomTabSelected: { backgroundColor: colors.bgTint },
  bottomTabLabel: { ...typography.caption, color: colors.inkSecondary, fontWeight: '600', textAlign: 'center' },
});
