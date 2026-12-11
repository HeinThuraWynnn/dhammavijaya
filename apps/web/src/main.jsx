import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Lotus from './Lotus.jsx';
import { FloatingPlayer } from './DhammaPlayer.jsx';
import DhammaSearch from './DhammaSearch.jsx';
import FacebookAccount from './FacebookAccount.jsx';
import JournalView from './JournalView.jsx';
import { ActiveMeditation, PracticeCompletion } from './PracticeSession.jsx';
import { IconDhamma, IconJournal, IconLotus, IconToday, IconTalks } from './Icons.jsx';
import { OfflineBanner, SegmentedControl } from './ui.jsx';
import { copy } from './copy.js';
import { burmeseNumber, currentMeritRound, finish, localDay, meritActions, meritCategories, recordMeritPractice, recordQualifyingTimerPractice, startMeritRound, reconcile, todayTotalMs } from '@repo/shared';
import { updatePractice } from './storage.js';
import './style.css';

const durations = [5, 10, 15, 20, 30, 45, 60, 90, 120];
const appAsset = (path) => `${import.meta.env.BASE_URL}${path}`;
const navTabs = [
  { id: 'journal', view: 'journal', Icon: IconJournal },
  { id: 'meditation', view: 'today', Icon: IconToday },
  { id: 'merit', view: 'lotus', Icon: IconLotus, featured: true },
  { id: 'talks', view: 'dhamma', section: 'talks', Icon: IconTalks },
  { id: 'books', view: 'dhamma', section: 'books', Icon: IconDhamma },
];

function ring(audio, delay = 0) {
  if (!audio || audio.state === 'closed') return null;
  const tone = audio.createOscillator();
  const envelope = audio.createGain();
  const start = audio.currentTime + Math.max(0, delay);
  tone.type = 'sine';
  tone.frequency.value = 528;
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(0.15, start + 0.04);
  envelope.gain.exponentialRampToValueAtTime(0.001, start + 1.2);
  tone.connect(envelope).connect(audio.destination);
  tone.start(start);
  tone.stop(start + 1.2);
  return tone;
}

function App() {
  const [showDedication, setShowDedication] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setShowDedication(false), 3000);
    return () => window.clearTimeout(timeout);
  }, []);
  const [language, setLanguage] = useState('my');
  const [talk, setTalk] = useState(null);
  const [accountOpen,setAccountOpen] = useState(() => new URLSearchParams(location.search).has('login'));
  const [view, setView] = useState('lotus');
  const [meritActivity, setMeritActivity] = useState('precepts');
  const [librarySection, setLibrarySection] = useState('books');
  const [kind, setKind] = useState('sitting');
  const [duration, setDuration] = useState(15);
  const [bell, setBell] = useState(true);
  const [state, setState] = useState(null);
  const [lastFinished, setLastFinished] = useState(null);
  const [todayDay, setTodayDay] = useState(() => localDay(Date.now()));
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const audio = useRef(null);
  const audibleSession = useRef(null);
  const scheduledBell = useRef(null);
  const channel = useRef(null);
  const t = copy[language];
  const active = state?.active;

  async function sync(update) {
    let recoveredSession = null;
    const operation = update ?? ((previous) => {
      const next = reconcile(previous, Date.now());
      if (next !== previous && previous.active && !next.active && next.history[0]?.id === previous.active.id) {
        recoveredSession = next.history[0];
      }
      return next;
    });
    try {
      const saved = await updatePractice(operation);
      const next = recoveredSession ? recordQualifyingTimerPractice(saved, recoveredSession) : saved;
      if (next !== saved) await updatePractice(() => next);
      setState(next);
      setTodayDay(localDay(Date.now()));
      setError(false);
      if (recoveredSession) setLastFinished(recoveredSession);
      return next;
    } catch {
      setError(true);
      return null;
    }
  }

  useEffect(() => {
    document.documentElement.lang = language;
    const tabLabels = { today: t.today, lotus: t.merit, dhamma: t.dhamma, journal: t.journal };
    document.title = showDedication ? `${t.title} · Dhamma Vijaya` : `${tabLabels[view]} · ${t.title}`;
  }, [language, view, showDedication, t]);

  useEffect(() => {
    const refresh = () => void sync();
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('dhamma-vijaya-practice');
      channel.current.onmessage = refresh;
    }
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
      channel.current?.close();
    };
  }, []);

  async function handleComplete(timestamp) {
    if (!active) return;
    let finishedSession = null;
    const next = await sync((current) => {
      if (current.active?.id !== active.id || timestamp < current.active.deadline) return current;
      const reconciled = reconcile(current, timestamp);
      if (reconciled !== current && !reconciled.active) finishedSession = reconciled.history[0] ?? null;
      if (!finishedSession || timestamp < active.deadline) return reconciled;
      return recordQualifyingTimerPractice(reconciled, finishedSession);
    });
    if (!next || !finishedSession) return;
    setLastFinished(finishedSession);
    scheduledBell.current = null;
    channel.current?.postMessage('changed');
  }

  async function start(event) {
    event.preventDefault();
    setBusy(true);
    setLastFinished(null);
    if (bell && 'AudioContext' in window) {
      try {
        audio.current ??= new AudioContext();
        void audio.current.resume().catch(() => {});
      } catch {
        // The countdown remains available when audio cannot initialize.
      }
    }
    const startedAt = Date.now();
    const id = crypto.randomUUID();
    audibleSession.current = bell ? id : null;
    const next = await sync((previous) => {
      const current = reconcile(previous, startedAt);
      if (current.active) return current;
      return {
        ...current,
        active: { id, kind, localDay: localDay(startedAt), startedAt, deadline: startedAt + duration * 60_000 },
      };
    });
    if (next?.active?.id === id && bell && audio.current) {
      scheduledBell.current = ring(audio.current, (next.active.deadline - Date.now()) / 1000);
    }
    if (next) channel.current?.postMessage('changed');
    setBusy(false);
  }

  async function stop() {
    if (!active) return;
    if (scheduledBell.current) {
      try { scheduledBell.current.stop(); } catch { /* Already played. */ }
      scheduledBell.current = null;
    }
    setBusy(true);
    let stoppedSession = null;
    const next = await sync((current) => {
      if (current.active?.id !== active.id) return current;
      const finished = finish(current, Date.now());
      if (finished !== current) stoppedSession = finished.history[0] ?? null;
      return finished;
    });
    if (next) {
      if (stoppedSession) setLastFinished(stoppedSession);
      channel.current?.postMessage('changed');
    }
    setBusy(false);
  }

  const saveMerit = async (entry, roundUpdate) => {
    const next = await sync((current) => {
      const legacyDuplicate = (current.merit ?? []).some(saved => saved.id === entry.id);
      if (legacyDuplicate) return current;
      const updated = roundUpdate ? roundUpdate(current) : current;
      return { ...updated, merit: [...(current.merit ?? []), entry] };
    });
    if (next) channel.current?.postMessage('changed');
    return next;
  };

  async function beginNextRound() {
    const next = await sync(current => startMeritRound(current, Date.now(), crypto.randomUUID()));
    if (next) channel.current?.postMessage('changed');
  }

  const todayMs = todayTotalMs(state?.history ?? [], todayDay);
  const round = state && currentMeritRound(state, Date.now());
  const roundLabels = language === 'my'
    ? { sila:'သီလ', saddha:'သဒ္ဓါ', viriya:'ဝီရိယ', panna:'ပညာ', samadhi:'သမာဓိ', sati:'သတိ' }
    : { sila:'Ethical conduct', saddha:'Confidence', viriya:'Energy', panna:'Wisdom', samadhi:'Concentration', sati:'Mindfulness' };
  const myOrdinals = ['ပထမ','ဒုတိယ','တတိယ','စတုတ္ထ','ပဉ္စမ','ဆဋ္ဌမ'];
  const roundHeading = round?.rounds.length > 1
    ? language === 'my' ? `${burmeseNumber(round.rounds.length - 1)} ကြော့ပြည့် · ${myOrdinals[Math.min(round.rounds.length - 1, 5)]}အကြော့ ${burmeseNumber(round.count)}/၆` : `${round.rounds.length - 1} rounds complete · Round ${round.rounds.length} ${round.count}/6`
    : language === 'my' ? `${myOrdinals[0]}အကြော့ · ${burmeseNumber(round?.count ?? 0)}/၆` : `Round 1 · ${round?.count ?? 0}/6`;
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = new Intl.NumberFormat(locale);
  const setupTime = `${String(Math.floor(duration / 60)).padStart(2, '0')}:${String(duration % 60).padStart(2, '0')}`;
  const durationLabel = value => {
    if (value < 60) return `${number.format(value)} ${t.minutes}`;
    if (value === 90) return language === 'my' ? `${number.format(1)} နာရီခွဲ` : '1.5 hours';
    return `${number.format(value / 60)} ${language === 'my' ? 'နာရီ' : value === 60 ? 'hour' : 'hours'}`;
  };
  const distractionFree = Boolean(active) && view === 'today';

  if (showDedication) {
    return (
      <main className="dedication" lang="en">
        <div className="dedication-top">
          <img className="dedication-logo" src={appAsset('icon-192.png')} alt="" width="54" height="54" />
        </div>
        <figure className="dedication-figure">
          <img className="dedication-portrait" src={appAsset('sayadaw-u-pandita.jpg')} alt="Sayadaw U Pandita" width="633" height="925" />
        </figure>
        <div className="dedication-title">
          <h1>Dhamma Vijaya <br /><span lang="my">(ဓမ္မဝိဇယ)</span></h1>
        </div>
        <footer className="dedication-footer">
          <p>In grateful remembrance of Sayadaw U Pandita,<br />we offer Dhamma Vijaya as a gift of Dhamma.</p>
          <p lang="my">ကျေးဇူးတော်ရှင် ပဏ္ဍိတာရာမ ဆရာတော်ဘုရားကြီး၏<br />ဂုဏ်ကျေးဇူးတော်များကို အောက်မေ့လျက်<br />ဓမ္မဒါန ဓမ္မဝိဇယ အက်ပလီကေးရှင်း</p>
          <p className="footer-credit">Artfully Crafted by <a href="https://www.wynnsolutionsmyanmar.com" target="_blank" rel="noopener noreferrer">Thomaz @ Wynn Solutions</a>.</p>
        </footer>
      </main>
    );
  }

  const tabLabels = { journal: language === 'my' ? 'မှတ်တမ်း' : 'Journal', meditation: language === 'my' ? 'တရားမှတ်' : 'Meditation', merit: language === 'my' ? 'ကုသိုလ်' : 'Merit', talks: language === 'my' ? 'တရားတော်' : 'Dhamma', books: language === 'my' ? 'ဓမ္မစာပေ' : 'Dhamma\nBooks' };
  const optionsSummary = [
    bell ? t.bellOn : t.bellOff,
  ].filter(Boolean).join(' · ');

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">{t.skipToContent}</a>
      <header className={distractionFree ? 'header is-quiet' : 'header'}>
        <div className="header-inner">
          <div className="brand">
            <img src={appAsset('icon-192.png')} alt="" width="36" height="36" />
            <strong>{t.title}</strong>
          </div>
          <div className="header-actions">
            <button className="language" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>{language === 'my' ? 'အကောင့်' : 'Account'}</button>
            <button
              type="button"
              className="language"
              onClick={() => setLanguage(language === 'my' ? 'en' : 'my')}
              lang={language === 'my' ? 'en' : 'my'}
            >
              {language === 'my' ? 'English' : 'မြန်မာ'}
            </button>
          </div>
        </div>
      </header>
      {!distractionFree && !accountOpen && (
        <nav className="primary-nav" aria-label={t.primaryNav}>
          {navTabs.map(({ id, view: targetView, section, Icon, featured }) => (
            <button
              key={id}
              type="button"
              className={`primary-nav-btn${featured ? ' is-featured' : ''}`}
              aria-current={view === targetView && (!section || librarySection === section) ? 'page' : undefined}
              onClick={() => { if (section) setLibrarySection(section); setView(targetView); }}
            >
              {featured ? <img src={appAsset('icon-192.png')} alt="" /> : <Icon size={20} />}
              <span>{tabLabels[id]}</span>
            </button>
          ))}
        </nav>
      )}
      <main id="main-content" tabIndex={-1} data-view={view} data-account-page={accountOpen ? 'true' : undefined} className={distractionFree ? 'is-distraction-free' : undefined}>
        {!distractionFree && !accountOpen && <OfflineBanner my={language === 'my'} />}
        {accountOpen ? <FacebookAccount my={language === 'my'} /> : <>
        {error && <div className="error"><p role="alert">{t.error}</p><button type="button" onClick={() => void sync()}>{t.retry}</button></div>}
        {view === 'today' ? (
          <>
            {active ? (
              <ActiveMeditation
                key={active.id}
                active={active}
                bell={bell}
                t={t}
                busy={busy}
                onComplete={handleComplete}
                onStop={stop}
              />
            ) : lastFinished ? (
              <PracticeCompletion
                session={lastFinished}
                language={language}
                t={t}
                onReturn={() => { setLastFinished(null); setView('today'); }}
              />
            ) : (
              <section className="panel home-merit" aria-label={language === 'my' ? 'ယနေ့ ကုသိုလ်မျိုးစေ့' : "Today's seeds of merit"}>
                <div className="merit-round-head">
                  <div><p className="eyebrow">{language === 'my' ? 'ယနေ့ ကုသိုလ်မျိုးစေ့' : "Today’s seeds of merit"}</p>
                    <h2>{roundHeading}</h2></div>
                  <div className="today-overview"><span className="today-overview-label">{t.todayTotal}</span><strong>{number.format(Math.floor(todayMs / 60_000))} {t.minutes}</strong></div>
                </div>
                <div className="merit-progress" role="img" aria-label={`${round?.count ?? 0} of 6 practices recorded`}>
                  {meritCategories.map(category => <span key={category} className={round?.filled.has(category) ? 'filled' : ''} aria-hidden="true">{round?.filled.has(category) ? '✓' : '·'}</span>)}
                </div>
                {(round?.count ?? 0) === 6 ? <div className="round-complete" role="status">
                  <p>{language === 'my' ? 'ယနေ့ ကုသိုလ်မျိုးစေ့မှတ်တမ်း သိမ်းပြီးပါပြီ။' : 'Today’s merit record is saved.'}</p>
                  <button type="button" className="primary" onClick={beginNextRound}>{language === 'my' ? 'နောက်တစ်ကြော့ စတင်ရန်' : 'Begin another round'}</button>
                </div> : <div className="merit-actions">
                  {[...meritCategories].sort((a, b) => Number(round?.filled.has(a)) - Number(round?.filled.has(b))).map(category => <button key={category} type="button" className={(round?.filled.has(category) ? 'merit-action done' : 'merit-action') + ((round?.count === 5 && !round.filled.has(category)) ? ' remaining-next' : '')} onClick={() => {
                    if (category === 'samadhi' || category === 'sati') { setKind(category === 'samadhi' ? 'sitting' : 'walking'); return; }
                    if (category === 'panna' || category === 'viriya') { setLibrarySection(category === 'panna' ? 'books' : 'talks'); setView('dhamma'); return; }
                    setView('lotus');
                    if (category === 'sila') setMeritActivity('precepts');
                    if (category === 'saddha') setMeritActivity('offering');
                  }}>
                    <span className="merit-quality">{roundLabels[category]}</span><span className="merit-action-label">{meritActions[category].label}</span><span className="merit-mark" aria-hidden="true">{round?.filled.has(category) ? '✓' : '›'}</span>
                  </button>)}
                </div>}
                <div className="home-quick-actions"><button type="button" onClick={() => setView('today')}>{language === 'my' ? 'တရားထိုင်ချိန်' : 'Timer'}</button><button type="button" onClick={() => setView('dhamma')}>{language === 'my' ? 'စာအုပ်နှင့် တရားတော်' : 'Library'}</button><button type="button" onClick={() => setView('journal')}>{t.journal}</button></div>
              </section>
            )}
            {!active && !lastFinished && <section className="panel timer-setup" aria-label={t.subtitle}>
                <form onSubmit={start}>
                  <SegmentedControl
                    legend={t.subtitle}
                    name="mode"
                    value={kind}
                    onChange={setKind}
                    disabled={!state || busy}
                    options={[
                      { value: 'sitting', label: t.sitting },
                      { value: 'walking', label: t.walking },
                    ]}
                  />

                  <div className="clock" aria-label={t.countdown}>{setupTime}</div>

                  <fieldset className="duration-presets">
                    <legend>{t.duration}</legend>
                    {durations.map(value => <button key={value} type="button" className={`preset-pill${duration === value ? ' is-selected' : ''}`} aria-pressed={duration === value} disabled={!state || busy} onClick={() => setDuration(value)}>{durationLabel(value)}</button>)}
                  </fieldset>

                  <div className="controls">
                    <button className="primary btn-practice" type="submit" disabled={!state || busy || error}>
                      {state ? t.start : t.loading}
                    </button>
                  </div>
                  <details className="practice-options">
                    <summary>
                      <span>{t.practiceOptions}</span>
                      <span className="hint">{optionsSummary}</span>
                    </summary>
                    <div className="practice-options-body">
                      <label className="bell">
                        <input type="checkbox" checked={bell} onChange={(event) => setBell(event.target.checked)} />
                        <span>{t.bell}</span>
                      </label>
                      <p className="hint">{t.foreground}</p>
                    </div>
                  </details>


                </form>
              </section>}
          </>
        ) : view === 'lotus' ? (
          state && <Lotus state={state} language={language} save={saveMerit} initialActivity={meritActivity} onNavigate={(target, section) => { if (section) setLibrarySection(section); setView(target); }} />
        ) : view === 'dhamma' ? (
          <DhammaSearch key={librarySection} initialSection={librarySection} onPreview={(row, noteAction) => setTalk({ ...row, noteAction })} t={t} my={language === 'my'} saveReading={saveMerit} onRecordListening={async (row, note) => {
            const now = Date.now();
            await sync(current => {
              const currentRound = currentMeritRound(current, now);
              const base = currentRound.round && currentRound.count === 6 ? startMeritRound(current, now, `round-${crypto.randomUUID()}`) : current;
              return recordMeritPractice(base, { id: crypto.randomUUID(), category: 'viriya', kind: 'listening', detail: row.title, note, recordedAt: now, startRoundIfNeeded: true });
            });
          }} />
        ) : (
          <JournalView state={state} language={language} t={t} onGoToday={() => setView('today')} />
        )}
        </>}

      </main>
      {!distractionFree && talk && <FloatingPlayer key={talk.id} item={talk} close={() => setTalk(null)} my={language === 'my'} onNote={talk.noteAction} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

if (import.meta.env.PROD && location.hostname !== 'appassets.androidplatform.net' && 'serviceWorker' in navigator) {
  const basePath = import.meta.env.BASE_URL;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  if (hadController) navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    location.reload();
  }, { once: true });
  navigator.serviceWorker.register(`${basePath}sw.js`, { scope: basePath, updateViaCache: 'none' })
    .then(registration => registration.update())
    .catch((error) => console.error('Offline setup failed', error));
}
