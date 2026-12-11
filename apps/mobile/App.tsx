import GlassButton from './GlassButton';
import LanguageToggle, { type Language } from './LanguageToggle';
import AccountEntry from './AccountEntry';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Image, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Application from 'expo-application';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { burmeseNumber, colors, createCatalogClient, currentMeritRound, finish, hostedApiOrigin, localDay, lotusRecord, meritLotusCounts, radii, recordMeritPractice, recordQualifyingTimerPractice, reconcile, reconcileMeritRounds, seedKeys, spacing, startMeritRound, touchTargets, typography } from '@repo/shared';
import type { PracticeSession, PracticeState, PracticeUpdate, Catalogs } from '@repo/shared';
import { ActiveSession, CompletionCard } from './ActiveSession';
import { IconAccount, IconBooks, IconJournal, IconMeditation, IconTalks } from './Icons';
import TalkPlayer from './TalkPlayer';
import TalkRow from './TalkRow';
import IconButton from './IconButton';
import MobileBookShelf from './MobileBookShelf';
import MeritEmblem from './MeritEmblem';
import JournalOverview from './JournalOverview';
import { BookSkeleton } from './BookLoading';
import { localStorage } from './storage';
import { connectivity, type ConnectivitySnapshot } from './connectivity';

const origin = process.env.EXPO_PUBLIC_API_ORIGIN || hostedApiOrigin;
const catalog = createCatalogClient(origin);

const offeringKinds = ['water', 'light', 'flowers', 'meal', 'other'] as const;
type OfferingKind = (typeof offeringKinds)[number];

type Activity = 'precepts' | 'reading' | 'offering' | 'listening';

const meritLabels = {
  my: {
    menu: 'ကုသိုလ်', empty: 'မျိုးစေ့ မရှိသေးပါ', log: 'ကုသိုလ်မှတ်တမ်း', save: 'သိမ်းမည်',
    saved: 'ကုသိုလ်မှတ်တမ်း သိမ်းပြီးပါပြီ။', note: 'မှတ်စု', reflection: 'ဖတ်ပြီး မှတ်သားမိတာ',
    offeringType: 'အလှူအမျိုးအစား', offerings: { water: 'ရေချမ်း', light: 'ဆီမီး', flowers: 'ပန်း', meal: 'ဆွမ်း', other: 'အခြား' },
    preceptCount: 'ခံယူခဲ့သောသီလ', five: 'ငါးပါးသီလ', eight: 'ရှစ်ပါးသီလ', bookChapter: 'စာအုပ်နှင့် အခန်း',
    precepts: 'သီလခံယူခြင်း', reading: 'တရားစာဖတ်ခြင်း', offering: 'အလှူပြုခြင်း', listening: 'တရားနာခြင်း',
    names: ['သီလ', 'ပညာ', 'သဒ္ဓါ', 'ဝီရိယ', 'သတိ', 'သမာဓိ'],
  },
  en: {
    menu: 'Merit', empty: 'No seeds collected yet', log: 'Merit activity log', save: 'Save activity',
    saved: 'Merit activity saved.', note: 'Optional note', reflection: 'Reading reflection',
    offeringType: 'Offering type', offerings: { water: 'Water', light: 'Lamp', flowers: 'Flowers', meal: 'Meal', other: 'Other' },
    preceptCount: 'Precepts undertaken', five: 'Five precepts', eight: 'Eight precepts', bookChapter: 'Book and chapter',
    precepts: 'Undertaking precepts', reading: 'Reading', offering: 'Offering', listening: 'Listening to a teaching',
    names: ['Sīla', 'Paññā', 'Saddhā', 'Vīriya', 'Sati', 'Samādhi'],
  },
};

const durations = [5, 10, 15, 20, 30, 45, 60, 90, 120];
const modes = ['sitting', 'walking'] as const;
type Mode = (typeof modes)[number];
type MeritSheet = 'precepts' | 'offering' | null;
type CatalogResult<T> = { items: T; offline: boolean } | 'unavailable';
type UpdatePolicy = { minimumVersion: string; updateUrl: string; messageMy?: string; messageEn?: string };

function compareVersions(left: string, right: string) {
  const parts = (value: string) => (value.match(/\d+/g) ?? []).slice(0, 3).map(Number);
  const a = parts(left);
  const b = parts(right);
  for (let index = 0; index < 3; index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

const labels = {
  my: {
    todayTab: 'ယနေ့', meditationTab: 'တရားမှတ်', talksTab: 'တရားတော်', sitting: 'ထိုင်တရား', walking: 'စင်္ကြံတရား', minute: 'မိနစ်', hour: 'နာရီ', hours: 'နာရီ', hourHalf: 'နာရီခွဲ', discussionNote: 'တရားဆွေးနွေးရန်',
    underMinute: '၁ မိနစ်အောက်', todayTotal: 'ယနေ့ အားထုတ်ချိန်', zeroMinutes: '၀ မိနစ်',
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
    todayTab: 'Today', meditationTab: 'Meditation', talksTab: 'Dhamma', sitting: 'Sitting', walking: 'Walking meditation', minute: 'min', hour: 'hour', hours: 'hours', hourHalf: '1.5 hours', discussionNote: 'Discussion note',
    underMinute: 'Under 1 min', todayTotal: 'Practice today', zeroMinutes: '0 min',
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
  const [requiredUpdate, setRequiredUpdate] = useState<UpdatePolicy | null>(null);

  useEffect(() => {
    if (__DEV__ || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    void fetch(`${origin}/api/v1/mobile/update-policy?platform=${Platform.OS}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() as Promise<UpdatePolicy> : null)
      .then(policy => {
        if (!active || !policy || typeof policy.minimumVersion !== 'string' || typeof policy.updateUrl !== 'string') return;
        const currentVersion = Application.nativeApplicationVersion ?? '0.0.0';
        if (compareVersions(currentVersion, policy.minimumVersion) >= 0 || !policy.updateUrl) return;
        const updateUrl = new URL(policy.updateUrl);
        if (updateUrl.protocol !== 'https:') return;
        setRequiredUpdate(policy);
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
    return () => { active = false; controller.abort(); clearTimeout(timeout); };
  }, []);

  return <SafeAreaProvider>
    <AccountEntry origin={origin} language={language} setLanguage={setLanguage}>{(account, openAccount) => (
      <PracticeApp key={account?.id ?? 'guest'} accountId={account?.id} openAccount={openAccount} language={language} setLanguage={setLanguage} />
    )}</AccountEntry>
    {requiredUpdate && <Modal transparent visible animationType="fade" onRequestClose={() => {}}>
      <View style={styles.forceUpdateOverlay}>
        <View style={styles.forceUpdateCard}>
          <Text style={styles.cardHeading}>{language === 'my' ? 'အပ်ဒိတ်လုပ်ရန် လိုအပ်ပါသည်' : 'Update required'}</Text>
          <Text style={styles.forceUpdateMessage}>{language === 'my'
            ? requiredUpdate.messageMy || 'ဆက်လက်အသုံးပြုရန် အက်ပ်ကို အပ်ဒိတ်လုပ်ပါ။'
            : requiredUpdate.messageEn || 'Update the app to continue.'}</Text>
          <Text style={styles.forceUpdateVersion}>{Application.nativeApplicationVersion ?? '0.0.0'} → {requiredUpdate.minimumVersion}</Text>
          <GlassButton accessibilityRole="button" style={[styles.primary, styles.fullWidthAction]}
            onPress={() => { void Linking.openURL(requiredUpdate.updateUrl).catch(() => {}); }}>
            <Text style={styles.primaryText}>{language === 'my' ? 'အပ်ဒိတ်လုပ်မည်' : 'Update now'}</Text>
          </GlassButton>
        </View>
      </View>
    </Modal>}
  </SafeAreaProvider>;
}

const meditationChime = require('./assets/meditation-chime.wav');

function KeepMeditationScreenAwake() {
  useKeepAwake('meditation-countdown');
  return null;
}

function PracticeApp({ accountId, openAccount, language, setLanguage }: { accountId?: string; openAccount: () => void; language: Language; setLanguage: (language: Language) => void }) {
  const { height: windowHeight } = useWindowDimensions();
  const compact = windowHeight < 760;
  const [tab, setTab] = useState<'meditation' | 'merit' | 'talks' | 'books' | 'journal'>('merit');
  const showMerit = tab === 'merit';
  const [activity, setActivity] = useState<Activity>('precepts');
  const [meritSheet, setMeritSheet] = useState<MeritSheet>(null);
  const [preceptCount, setPreceptCount] = useState<'5' | '8'>('5');
  const [offeringKind, setOfferingKind] = useState<OfferingKind>('water');
  const [bookChapter, setBookChapter] = useState('');
  const [note, setNote] = useState('');
  const [meritSaved, setMeritSaved] = useState(false);
  const [recordingPractice, setRecordingPractice] = useState<string | null>(null);
  const [noteTalk, setNoteTalk] = useState<Catalogs['youtube'][number] | null>(null);
  const [talkNote, setTalkNote] = useState('');
  const [talkNoteError, setTalkNoteError] = useState(false);
  const [mode, setMode] = useState<Mode>('sitting');
  const [duration, setDuration] = useState(15);
  const [practice, setPractice] = useState<PracticeState>();
  const [lastFinished, setLastFinished] = useState<PracticeSession | null>(null);
  const [todayNow, setTodayNow] = useState(() => Date.now());
  const [books, setBooks] = useState<CatalogResult<Catalogs['books']>>();
  const [talks, setTalks] = useState<CatalogResult<Catalogs['youtube']>>();
  const [selectedTalk, setSelectedTalk] = useState<Catalogs['youtube'][number] | null>(null);
  const [talkMinimized, setTalkMinimized] = useState(false);
  const talkExpanded = Boolean(selectedTalk) && !talkMinimized;
  const toggleTalkSize = useCallback(() => setTalkMinimized(value => !value), []);
  function openTalkNote(talk: Catalogs['youtube'][number]) {
    setTalkNote('');
    setTalkNoteError(false);
    setNoteTalk(talk);
  }
  const [connection, setConnection] = useState<ConnectivitySnapshot>(connectivity.current());
  const [storageError, setStorageError] = useState(false);
  const [busy, setBusy] = useState(false);
  const pageScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const focusedPageInput = useRef<ReturnType<typeof TextInput.State.currentlyFocusedInput>>(undefined);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const t = labels[language];
  const merit = meritLabels[language];
  const todayDay = localDay(todayNow);
  const lotus = practice && lotusRecord(practice, todayNow);
  const earnedToday = meritLotusCounts(practice).get(todayDay) ?? 0;
  const litSeeds = seedKeys.filter(seed => lotus?.today.has(seed));
  const litNames = litSeeds.map(seed => merit.names[seedKeys.indexOf(seed)]);

  const session = practice?.active ?? null;
  const setupClock = `${String(duration).padStart(2, '0')}:00`;
  const activeMeditation = tab === 'meditation';
  const durationLabel = (value: number) => {
    if (value === 90) return language === 'my' ? `${burmeseNumber(1)} ${t.hourHalf}` : t.hourHalf;
    if (value >= 60 && value % 60 === 0) {
      const hours = value / 60;
      return `${language === 'my' ? burmeseNumber(hours) : hours} ${hours === 1 ? t.hour : t.hours}`;
    }
    return `${language === 'my' ? burmeseNumber(value) : value} ${t.minute}`;
  };

  const revealPageInput = useCallback(() => {
    requestAnimationFrame(() => {
      const input = focusedPageInput.current;
      if (input && TextInput.State.currentlyFocusedInput() === input) {
        pageScroll.current?.scrollResponderScrollNativeHandleToKeyboard(input, spacing[6], true);
      }
    });
  }, []);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      revealPageInput();
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { shown.remove(); hidden.remove(); };
  }, [revealPageInput]);

  function focusPageInput() {
    focusedPageInput.current = TextInput.State.currentlyFocusedInput();
    if (Keyboard.isVisible()) revealPageInput();
  }

  const chimePlayer = useAudioPlayer(meditationChime);
  const playCompletionChime = useCallback(async (endedAt: number) => {
    // A completed timer restored well after its deadline should stay quiet.
    if (AppState.currentState !== 'active' || Date.now() - endedAt > 3000) return;
    try {
      await setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false });
      await chimePlayer.seekTo(0);
      if (AppState.currentState === 'active') chimePlayer.play();
    } catch {
      // An unavailable audio route should not affect the saved session.
    }
  }, [chimePlayer]);

  const showCompletedSession = useCallback((finished: PracticeSession) => {
    setLastFinished(finished);
    if (finished.completed) void playCompletionChime(finished.endedAt);
  }, [playCompletionChime]);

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
      const now = Date.now();
      const normalized = reconcileMeritRounds(state);
      const reconciled = reconcile(normalized, now);
      if (normalized.active && !reconciled.active) {
        recovered = reconciled.history[0];
        return recordQualifyingTimerPractice(reconciled, recovered);
      }
      return reconciled;
    });
    if (next && recovered) showCompletedSession(recovered);
    return next;
  }, [showCompletedSession, updatePractice]);

  useEffect(() => {
    if (!session || tab === 'meditation') return;
    const timeout = setTimeout(() => void refresh(), Math.max(0, session.deadline - Date.now()));
    return () => clearTimeout(timeout);
  }, [refresh, session, tab]);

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

  async function stopSession(discussionNote = '') {
    if (!session || busy || storageError) return;
    setBusy(true);
    let stoppedSession: PracticeSession | null = null;
    const next = await updatePractice(state => {
      if (state.active?.id !== session.id) return state;
      const finished = finish(state, Date.now());
      if (finished !== state) {
        const savedSession = finished.history[0];
        stoppedSession = savedSession && discussionNote.trim() ? { ...savedSession, note: discussionNote.trim() } : savedSession ?? null;
      }
      if (finished === state || !stoppedSession) return finished;
      const noted = discussionNote.trim() ? { ...finished, history: [stoppedSession, ...finished.history.slice(1)] } : finished;
      return recordQualifyingTimerPractice(noted, stoppedSession);
    });
    if (next && stoppedSession) showCompletedSession(stoppedSession);
    setBusy(false);
  }

  async function handleComplete() {
    await refresh();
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
      const nextState = reconcileMeritRounds(state);
      const entries = nextState.merit ?? [];
      const activityId = `merit-${timestamp}-${entries.length}`;
      const withLegacyEntry: PracticeState = {
        ...nextState,
        merit: [...entries, { id: activityId, day: localDay(timestamp), activity, detail, note: note.trim() }],
      };
      const category = { precepts: 'sila', reading: 'panna', offering: 'saddha', listening: 'viriya' }[activity] as 'sila'|'panna'|'saddha'|'viriya';
      const recorded = recordMeritPractice(withLegacyEntry, { id: activityId, category, kind: activity, detail, note: note.trim(), recordedAt: timestamp, startRoundIfNeeded: true });
      return reconcileMeritRounds(recorded);
    });
    if (next) {
      Keyboard.dismiss();
      setNote('');
      setBookChapter('');
      setMeritSaved(true);
      setMeritSheet(null);
    }
    setBusy(false);
  }

  return (
    <SafeAreaView style={styles.root}>
      {session && tab === 'meditation' && <KeepMeditationScreenAwake />}
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView ref={pageScroll} alwaysBounceVertical={false} key={tab} style={styles.screen} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" contentContainerStyle={[styles.page, compact && styles.compactPage, activeMeditation && styles.timerPage]}
        accessibilityElementsHidden={talkExpanded} importantForAccessibility={talkExpanded ? 'no-hide-descendants' : 'auto'}>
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

        {(tab === 'books' || tab === 'talks') && connection.status !== 'ONLINE' && <Text style={styles.networkHint}>{connection.status === 'OFFLINE' ? (language === 'my' ? 'အော့ဖ်လိုင်း · သိမ်းထားသော အကြောင်းအရာများကို ရနိုင်ပါသည်။' : 'Offline · saved content is available.') : connection.status === 'SERVER_UNAVAILABLE' ? (language === 'my' ? 'ဆာဗာကို ခဏတာ အသုံးမပြုနိုင်ပါ။' : 'The service is temporarily unavailable.') : connection.status === 'DEGRADED' ? (language === 'my' ? 'အင်တာနက်ချိတ်ဆက်မှု မတည်ငြိမ်ပါ။' : 'Internet access is limited.') : (language === 'my' ? 'ချိတ်ဆက်မှုကို စစ်ဆေးနေသည်။' : 'Checking connection.')}</Text>}

        {tab === 'journal' ? <JournalOverview practice={practice} language={language} now={todayNow} /> : tab === 'talks' || tab === 'books' ? <>
          {tab === 'books' ? books && books !== 'unavailable' ? <MobileBookShelf books={books.items} my={language === 'my'} onSearchFocus={focusPageInput} onRecord={async (book, note) => {
            const timestamp = Date.now();
            const saved = await updatePractice(state => {
              const current = currentMeritRound(state, timestamp);
              const base = current.round?.completedAt ? startMeritRound(state, timestamp, `round-${timestamp}`) : state;
              return recordMeritPractice(base, { id: `reading-${timestamp}-${book.id}`, category: 'panna', kind: 'reading', detail: book.title || book.number, note, recordedAt: timestamp, startRoundIfNeeded: true });
            });
            if (saved && note) setTab('journal');
            return Boolean(saved);
          }} /> : books ? <Text style={styles.muted}>{t.catalogError}</Text> : <BookSkeleton my={language === 'my'} /> : talks && talks !== 'unavailable' ? <>
            {talks.offline && <Text style={styles.muted}>{t.offline}</Text>}
            {!talks.items.length && <Text style={styles.muted}>{language === 'my' ? 'တရားတော် မရှိသေးပါ။' : 'No talks available yet.'}</Text>}
            {talks.items.map(talk => <TalkRow key={talk.id} talk={talk} my={language === 'my'}
              onPlay={() => { setTalkMinimized(false); setSelectedTalk(talk); }} onNote={() => openTalkNote(talk)} />)}
          </> : talks ? <Text style={styles.muted}>{t.catalogError}</Text> : <BookSkeleton my={language === 'my'} kind="talks" />}
        </> : showMerit ? <>
          <View style={styles.meritIntro}>
            <MeritEmblem lit={litSeeds} label={litNames.join(', ') || merit.empty} />
            <Text accessibilityLiveRegion="polite" style={styles.cardHeading}>{language === 'my' ? `ယနေ့ ကြာပန်း ${burmeseNumber(earnedToday)} ပွင့်` : `Today: ${earnedToday} ${earnedToday === 1 ? 'lotus' : 'lotuses'}`}</Text>
            <Text style={[styles.muted, styles.meritCaption]}>{language === 'my' ? 'တစ်နေ့တည်း ကုသိုလ်မျိုးစေ့ ၆ ခု ပြည့်တိုင်း ကြာပန်းတစ်ပွင့် ရရှိပါသည်။' : 'Each round of six seeds in a day earns one lotus.'}</Text>
          </View>
          <View style={styles.practice}>
            <Text style={styles.cardHeading}>{language === 'my' ? 'ကုသိုလ်ပြုရန် လမ်းညွှန်' : 'Ways to make merit'}</Text>
            <View style={styles.choices}>
              {(['precepts', 'offering'] as const).map(value => (
                <GlassButton key={value} accessibilityRole="button" accessibilityState={{ selected: activity === value }}
                  onPress={() => { if (activity !== value) setNote(''); setActivity(value); setMeritSaved(false); setMeritSheet(value); }} style={[styles.mode, styles.meritGuideHalf, activity === value && styles.selected]}>
                  <Text style={[styles.option, activity === value && styles.selectedText]}>{merit[value]}</Text>
                </GlassButton>
              ))}
              <GlassButton accessibilityRole="button" onPress={() => setTab('meditation')} style={[styles.mode, styles.meritGuideFull]}>
                <Text style={styles.option}>{language === 'my' ? 'တရားရှုမှတ်ခြင်း' : 'Meditation'}</Text>
              </GlassButton>
              <GlassButton accessibilityRole="button" onPress={() => setTab('talks')} style={[styles.mode, styles.meritGuideHalf]}>
                <Text style={styles.option}>{language === 'my' ? 'တရားတော်နာခြင်း' : 'Listen to teachings'}</Text>
              </GlassButton>
              <GlassButton accessibilityRole="button" onPress={() => setTab('books')} style={[styles.mode, styles.meritGuideHalf]}>
                <Text style={styles.option}>{language === 'my' ? 'တရားစာပေဖတ်ခြင်း' : 'Read Dhamma books'}</Text>
              </GlassButton>
            </View>
            {meritSaved && <Text accessibilityLiveRegion="polite" style={styles.muted}>{merit.saved}</Text>}
          </View>
          <Modal visible={meritSheet !== null} transparent animationType="slide" onRequestClose={() => setMeritSheet(null)}>
            <View style={styles.meritSheetOverlay}>
              <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={language === 'my' ? 'ပိတ်မည်' : 'Close'} onPress={() => setMeritSheet(null)} />
              <KeyboardAvoidingView behavior="padding" style={styles.meritSheetKeyboard}>
                <View style={styles.meritSheet} accessibilityViewIsModal>
                  <View style={styles.sheetHandle} />
                  <View style={styles.sheetHeader}>
                    <Text accessibilityRole="header" style={styles.cardHeading}>{meritSheet === 'precepts' ? merit.precepts : merit.offering}</Text>
                    <IconButton icon="close" label={language === 'my' ? 'ပိတ်မည်' : 'Close'} onPress={() => setMeritSheet(null)} />
                  </View>
                  {meritSheet === 'precepts' ? <View style={styles.meritField}>
                    <Text style={styles.sheetLabel}>{merit.preceptCount}</Text>
                    <View style={styles.choices}>
                      {(['5', '8'] as const).map(count => (
                        <GlassButton key={count} accessibilityRole="button" accessibilityState={{ selected: preceptCount === count }}
                          onPress={() => { setPreceptCount(count); setMeritSaved(false); }} style={[styles.mode, styles.sheetChoice, preceptCount === count && styles.selected]}>
                          <Text style={[styles.option, preceptCount === count && styles.selectedText]}>{count === '5' ? merit.five : merit.eight}</Text>
                        </GlassButton>
                      ))}
                    </View>
                  </View> : <View style={styles.meritField}>
                    <Text style={styles.sheetLabel}>{merit.offeringType}</Text>
                    <View style={styles.choices}>
                      {offeringKinds.map(kind => (
                        <GlassButton key={kind} accessibilityRole="button" accessibilityState={{ selected: offeringKind === kind }}
                          onPress={() => { setOfferingKind(kind); setMeritSaved(false); }} style={[styles.mode, styles.sheetChoice, offeringKind === kind && styles.selected]}>
                          <Text style={[styles.option, offeringKind === kind && styles.selectedText]}>{merit.offerings[kind]}</Text>
                        </GlassButton>
                      ))}
                    </View>
                  </View>}
                  <View style={styles.meritField}>
                    <Text style={styles.sheetLabel}>{merit.note}</Text>
                    <TextInput accessibilityLabel={merit.note} placeholder={language === 'my' ? 'မှတ်သားလိုသည်များ (မဖြည့်လည်းရသည်)' : 'Add an optional note'} placeholderTextColor={colors.inkMuted}
                      multiline scrollEnabled maxLength={3000} value={note} onChangeText={value => { setNote(value); setMeritSaved(false); }} style={[styles.note, styles.multilineNote]} />
                  </View>
                  <GlassButton accessibilityRole="button" onPress={() => void saveMerit()} disabled={!canSaveMerit}
                    style={({ pressed }) => [styles.primary, styles.fullWidthAction, (!canSaveMerit || pressed) && styles.dimmed]}>
                    <Text style={styles.primaryText}>{merit.save}</Text>
                  </GlassButton>
                </View>
              </KeyboardAvoidingView>
            </View>
          </Modal>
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
            <View style={[styles.practice, styles.timerSetup]}>
              <View style={styles.choices}>
                {modes.map(value => (
                  <GlassButton key={value} accessibilityRole="button" accessibilityState={{ selected: mode === value }}
                    onPress={() => setMode(value)} style={[styles.mode, styles.practiceMode, mode === value && styles.selected, mode === value && styles.practiceModeSelected]}>
                    <Text style={[styles.option, mode === value && styles.selectedText]}>{t[value]}</Text>
                  </GlassButton>
                ))}
              </View>
              <View style={styles.clockFace}>
                <Text style={styles.clock}>{language === 'my' ? burmeseNumber(Number(duration)).padStart(2, '၀') + ':၀၀' : setupClock}</Text>
                <Text style={styles.clockMode}>{t[mode]}</Text>
              </View>
              <View style={styles.choices}>
                {durations.map(value => (
                  <GlassButton key={value} accessibilityRole="button" accessibilityLabel={durationLabel(value)}
                    accessibilityState={{ selected: duration === value }} onPress={() => setDuration(value)}
                    style={[styles.duration, duration === value && styles.selected]}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}
                      style={[styles.option, styles.durationOption, duration === value && styles.selectedText]}>{durationLabel(value)}</Text>
                  </GlassButton>
                ))}
              </View>
              <GlassButton accessibilityRole="button" disabled={!practice || busy || storageError} onPress={() => void startSession()}
                style={({ pressed }) => [styles.primary, styles.fullWidthAction, styles.timerStart, (!practice || busy || storageError || pressed) && styles.dimmed]}>
                <Text style={styles.primaryText}>{practice ? t.start : t.loading}</Text>
              </GlassButton>
            </View>
          )}


        </>}
        {storageError && <View style={styles.feedback}>
          <Text accessibilityRole="alert" style={styles.errorText}>{t.error}</Text>
          {tab === 'meditation' ? <GlassButton accessibilityRole="button" style={[styles.primary, styles.fullWidthAction]} onPress={() => void refresh()}><Text style={styles.primaryText}>{t.retry}</Text></GlassButton> : <IconButton icon="refresh" label={t.retry} onPress={() => void refresh()} />}
        </View>}
      </ScrollView>
      {selectedTalk && <TalkPlayer key={selectedTalk.id} talk={selectedTalk} my={language === 'my'} minimized={talkMinimized}
        onMinimize={toggleTalkSize}
        onNote={() => openTalkNote(selectedTalk)}
        close={() => { setSelectedTalk(null); setTalkMinimized(false); }} />}

      <Modal visible={Boolean(noteTalk)} transparent animationType="fade" onRequestClose={() => setNoteTalk(null)}>
        <KeyboardAvoidingView behavior="padding" style={styles.noteOverlay}>
          <View style={styles.noteDialog}>
            <Text accessibilityRole="header" style={styles.cardHeading}>{language === 'my' ? 'တရားနာမှတ်စု' : 'Listening note'}</Text>
            <Text numberOfLines={2} style={styles.muted}>{noteTalk?.title}</Text>
            <TextInput accessibilityLabel={language === 'my' ? 'မှတ်စု' : 'Note'} placeholder={language === 'my' ? 'မှတ်သားလိုသည်များ ရေးပါ (မဖြည့်လည်းရသည်)' : 'Write a note (optional)'} multiline scrollEnabled maxLength={3000} value={talkNote} onChangeText={setTalkNote} style={[styles.note, styles.multilineNote]} />
            {talkNoteError && <Text accessibilityRole="alert" style={styles.errorText}>{t.error}</Text>}
            <View style={styles.noteActions}>
              <GlassButton accessibilityRole="button" style={styles.noteCancel} onPress={() => setNoteTalk(null)}><Text style={styles.option}>{language === 'my' ? 'မသိမ်းတော့ပါ' : 'Cancel'}</Text></GlassButton>
              <GlassButton accessibilityRole="button" disabled={Boolean(recordingPractice)} style={styles.noteSave} onPress={async () => {
                if (!noteTalk || recordingPractice) return;
                setRecordingPractice(noteTalk.id);
                const timestamp = Date.now();
                const saved = await updatePractice(state => {
                  const current = currentMeritRound(state, timestamp);
                  const base = current.round?.completedAt ? startMeritRound(state, timestamp, `round-${timestamp}`) : state;
                  return recordMeritPractice(base, { id: `listen-${timestamp}-${noteTalk.id}`, category: 'viriya', kind: 'listening', detail: noteTalk.title, note: talkNote.trim(), recordedAt: timestamp, startRoundIfNeeded: true });
                });
                setRecordingPractice(null);
                if (saved) setNoteTalk(null); else setTalkNoteError(true);
              }}><Text style={styles.primaryText}>{language === 'my' ? 'သိမ်းမည်' : 'Save'}</Text></GlassButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

        {!keyboardVisible && <View style={styles.bottomNav} accessibilityRole="tablist" accessibilityElementsHidden={talkExpanded}
          importantForAccessibility={talkExpanded ? 'no-hide-descendants' : 'auto'}>
          {([
            ['journal', t.journal, IconJournal],
            ['meditation', t.meditationTab, IconMeditation],
            ['merit', merit.menu, null],
            ['talks', t.talksTab, IconTalks],
            ['books', language === 'my' ? 'ဓမ္မစာပေ' : 'Dhamma\nBooks', IconBooks],
          ] as const).map(([key, label, Icon]) => {
            const selected = tab === key;
            const twoLineLabel = label.includes('\n');
            return <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label.replace('\n', ' ')}
              accessibilityState={{ selected }} onPress={() => setTab(key)}
              style={[styles.bottomTab, key === 'merit' && styles.meritTab, selected && key !== 'merit' && styles.bottomTabSelected]}>
              {Icon ? <Icon size={20} color={selected ? colors.accentPrimary : colors.inkSecondary} /> :
                <View style={[styles.meritTabIcon, selected && styles.meritTabIconSelected]}>
                  <Image source={require('./assets/splash-icon.png')} style={styles.meritTabImage} resizeMode="contain" accessible={false} />
                </View>}
              <Text numberOfLines={twoLineLabel ? 2 : 1} adjustsFontSizeToFit
                style={[styles.bottomTabLabel, twoLineLabel && styles.bottomTabBooksLabel, selected && styles.selectedText]}>{label}</Text>
            </Pressable>;
          })}
        </View>}
      </KeyboardAvoidingView>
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
  todayTotalValue: { ...typography.h2, color: colors.accentPrimary, fontWeight: '700' },
  heading: { ...typography.h1, color: colors.inkPrimary, fontWeight: '700' },
  meritIntro: { gap: spacing[2], paddingHorizontal: spacing[1] },
  meritCaption: { textAlign: 'center' },
  practice: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    padding: spacing[1],
    gap: spacing[4],
  },
  timerSetup: { flexGrow: 1 },
  timerStart: { marginTop: 'auto' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  meritGuideHalf: { flexGrow: 1, flexBasis: '46%' },
  meritGuideFull: { flexGrow: 1, flexBasis: '100%' },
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
    flexGrow: 0,
    flexBasis: '30%',
    minWidth: 0,
    minHeight: touchTargets.min,
    borderRadius: radii.pill,
    borderWidth: 0,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[1],
    paddingVertical: spacing[2],
    backgroundColor: 'transparent',
  },
  durationOption: { width: '100%', fontSize: 13, textAlign: 'center' },
  selected: { backgroundColor: colors.bgTint, borderWidth: 0, borderColor: 'transparent' },
  option: { ...typography.bodySmall, color: colors.inkPrimary, textAlign: 'center' },
  selectedText: { color: colors.accentPrimary, fontWeight: '700' },
  clockFace: {
    alignSelf: 'center',
    width: '70%', maxWidth: 260, aspectRatio: 1,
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
    fontSize: 42,
    lineHeight: 72,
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
  fullWidthAction: { alignSelf: 'stretch', width: '100%' },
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
  multilineNote: { height: 144, minHeight: 0, maxHeight: 144 },
  singleLine: { minHeight: touchTargets.min, textAlignVertical: 'center' },
  noteOverlay: { flex: 1, backgroundColor: colors.bgOverlay, justifyContent: 'center', padding: spacing[4] },
  noteDialog: { backgroundColor: colors.bgSurface, borderRadius: radii.md, padding: spacing[4], gap: spacing[3] },
  noteActions: { flexDirection: 'row', gap: spacing[2] },
  noteCancel: { flex: 1, minWidth: 0, minHeight: touchTargets.min, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  noteSave: { flex: 1, minWidth: 0, minHeight: touchTargets.min, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentPrimary, borderRadius: 24 },
  meritSheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.bgOverlay },
  meritSheetKeyboard: { flex: 1, justifyContent: 'flex-end' },
  meritSheet: { gap: spacing[3], paddingHorizontal: spacing[4], paddingTop: spacing[2], paddingBottom: spacing[6], backgroundColor: colors.bgSurface, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl },
  sheetHandle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.borderControl },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[2] },
  sheetLabel: { ...typography.bodySmall, color: colors.inkSecondary, fontWeight: '600' },
  sheetChoice: { flexBasis: '46%', borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radii.md, backgroundColor: colors.bgCanvas },
  logEntry: { gap: spacing[1], borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingTop: spacing[3], alignItems: 'flex-start' },
  muted: { ...typography.caption, color: colors.inkMuted },
  errorText: { ...typography.bodySmall, color: colors.statusDanger },
  forceUpdateOverlay: { flex: 1, justifyContent: 'center', padding: spacing[4], backgroundColor: colors.bgOverlay },
  forceUpdateCard: { gap: spacing[3], padding: spacing[4], borderRadius: radii.xl, backgroundColor: colors.bgSurface },
  forceUpdateMessage: { ...typography.bodySmall, color: colors.inkSecondary },
  forceUpdateVersion: { ...typography.caption, color: colors.inkMuted },
  bottomNav: {
    flexDirection: 'row',
    marginHorizontal: spacing[3], marginVertical: spacing[2], padding: 4,
    borderRadius: 36, borderWidth: 1, borderColor: colors.borderSubtle,
    backgroundColor: 'rgba(255,253,248,0.94)',
    boxShadow: '0 3px 10px rgba(74,52,36,0.15), inset 0 1px 1px rgba(255,255,255,0.90)',
  },
  bottomTab: {
    flex: 1, minWidth: 0, minHeight: touchTargets.nav, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  bottomTabSelected: { backgroundColor: colors.bgTint },
  meritTab: { marginTop: -20 },
  meritTabIcon: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderSubtle,
    boxShadow: '0 3px 10px rgba(74,52,36,0.18)',
  },
  meritTabIconSelected: { borderColor: colors.accentPrimary, backgroundColor: colors.bgTint },
  meritTabImage: { width: 50, height: 50 },
  bottomTabLabel: { ...typography.caption, fontSize: 12, color: colors.inkSecondary, fontWeight: '600', textAlign: 'center' },
  bottomTabBooksLabel: { lineHeight: 14 },
});
