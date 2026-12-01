import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Lotus from './Lotus.jsx';
import { FloatingPlayer } from './DhammaPlayer.jsx';
import DhammaSearch from './DhammaSearch.jsx';
import FacebookAccount from './FacebookAccount.jsx';
import JournalView from './JournalView.jsx';
import { ActiveMeditation, PracticeCompletion } from './PracticeSession.jsx';
import { IconCheck, IconDhamma, IconJournal, IconLotus, IconSitting, IconToday, IconWalking } from './Icons.jsx';
import { OfflineBanner, SegmentedControl } from './ui.jsx';
import { copy } from './copy.js';
import { finish, localDay, reconcile, todayTotalMs } from '@repo/shared';
import { updatePractice } from './storage.js';
import './style.css';

const durations = [5, 10, 15, 20, 30, 45, 60];
const navTabs = [
  { id: 'today', Icon: IconToday },
  { id: 'lotus', Icon: IconLotus },
  { id: 'dhamma', Icon: IconDhamma },
  { id: 'journal', Icon: IconJournal },
];

function ring(audio) {
  if (audio?.state !== 'running') return;
  const tone = audio.createOscillator();
  const envelope = audio.createGain();
  const start = audio.currentTime;
  tone.type = 'sine';
  tone.frequency.value = 528;
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(0.15, start + 0.04);
  envelope.gain.exponentialRampToValueAtTime(0.001, start + 1.2);
  tone.connect(envelope).connect(audio.destination);
  tone.start(start);
  tone.stop(start + 1.2);
}

function App() {
  const [showDedication, setShowDedication] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setShowDedication(false), 3000);
    return () => window.clearTimeout(timeout);
  }, []);
  const [language, setLanguage] = useState('my');
  const [talk, setTalk] = useState(null);
  const [view, setView] = useState('today');
  const [kind, setKind] = useState('sitting');
  const [samatha, setSamatha] = useState(false);
  const [duration, setDuration] = useState(15);
  const [bell, setBell] = useState(true);
  const [state, setState] = useState(null);
  const [lastFinished, setLastFinished] = useState(null);
  const [todayDay, setTodayDay] = useState(() => localDay(Date.now()));
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const audio = useRef(null);
  const audibleSession = useRef(null);
  const channel = useRef(null);
  const t = copy[language];
  const active = state?.active;
  const androidAppAssets = location.hostname === 'appassets.androidplatform.net';
  const infoPath = (slug) => (androidAppAssets ? `/${slug}/index.html` : `/${slug}`);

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
      const next = await updatePractice(operation);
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
      return reconciled;
    });
    if (!next || !finishedSession) return;
    setLastFinished(finishedSession);
    if (audibleSession.current === active.id && document.visibilityState === 'visible'
        && Date.now() - active.deadline < 1000) {
      ring(audio.current);
    }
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
        active: { id, kind, samatha: kind === 'sitting' && samatha, localDay: localDay(startedAt), startedAt, deadline: startedAt + duration * 60_000 },
      };
    });
    if (next) channel.current?.postMessage('changed');
    setBusy(false);
  }

  async function stop() {
    if (!active) return;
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

  const saveMerit = async (entry) => {
    const next = await sync((current) => ({ ...current, merit: [...(current.merit ?? []), entry] }));
    if (next) channel.current?.postMessage('changed');
    return next;
  };

  const todayMs = todayTotalMs(state?.history ?? [], todayDay);
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = new Intl.NumberFormat(locale);
  const setupTime = `${String(duration).padStart(2, '0')}:00`;
  const distractionFree = Boolean(active) && view === 'today';

  if (showDedication) {
    return (
      <main className="dedication" lang="en">
        <div className="dedication-top">
          <img className="dedication-logo" src="/icon-192.png" alt="" width="54" height="54" />
        </div>
        <figure className="dedication-figure">
          <img className="dedication-portrait" src="/sayadaw-u-pandita.jpg" alt="Sayadaw U Pandita" width="633" height="925" />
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

  const tabLabels = { today: t.today, lotus: t.merit, dhamma: t.dhamma, journal: t.journal };
  const optionsSummary = [
    kind === 'sitting' && samatha ? t.samathaShort : null,
    bell ? t.bellOn : t.bellOff,
  ].filter(Boolean).join(' · ');

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">{t.skipToContent}</a>
      <header className={distractionFree ? 'header is-quiet' : 'header'}>
        <div className="header-inner">
          <div className="brand">
            <img src="/icon-192.png" alt="" width="36" height="36" />
            <strong>{t.title}</strong>
          </div>
          <div className="header-actions">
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
      {!distractionFree && (
        <nav className="primary-nav" aria-label={t.primaryNav}>
          {navTabs.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              className="primary-nav-btn"
              aria-current={view === id ? 'page' : undefined}
              onClick={() => setView(id)}
            >
              <Icon size={20} />
              <span>{tabLabels[id]}</span>
            </button>
          ))}
        </nav>
      )}
      <main id="main-content" tabIndex={-1} className={distractionFree ? 'is-distraction-free' : undefined}>
        {!distractionFree && <OfflineBanner my={language === 'my'} />}
        {!distractionFree && <FacebookAccount my={language === 'my'} />}
        {error && <div className="error"><p role="alert">{t.error}</p><button type="button" onClick={() => void sync()}>{t.retry}</button></div>}
        {view === 'today' ? (
          <>
            {!distractionFree && (
              <div className="today-header">
                <div>
                  <h1>{t.subtitle}</h1>
                  <p className="description">{t.intro}</p>
                </div>
                <div className="today-overview">
                  <span className="today-overview-label">{t.todayTotal}</span>
                  <strong>{number.format(Math.floor(todayMs / 60_000))} {t.minutes}</strong>
                </div>
              </div>
            )}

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
                onReturn={() => setLastFinished(null)}
              />
            ) : (
              <section className="panel" aria-label={t.subtitle}>
                <form onSubmit={start}>
                  <SegmentedControl
                    legend={t.subtitle}
                    name="mode"
                    value={kind}
                    onChange={setKind}
                    disabled={!state || busy}
                    options={[
                      { value: 'sitting', label: t.sitting, icon: <IconSitting size={18} /> },
                      { value: 'walking', label: t.walking, icon: <IconWalking size={18} /> },
                    ]}
                  />

                  <div className="clock" aria-label={t.countdown}>{setupTime}</div>

                  <fieldset className="duration-presets" disabled={!state || busy}>
                    <legend className="visually-hidden">{t.duration}</legend>
                    {durations.map((value) => {
                      const selected = duration === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          className={selected ? 'preset-pill is-selected' : 'preset-pill'}
                          aria-pressed={selected}
                          onClick={() => setDuration(value)}
                        >
                          {selected && <IconCheck size={14} />}
                          <span>{number.format(value)} {t.minutes}</span>
                        </button>
                      );
                    })}
                  </fieldset>

                  <details className="practice-options">
                    <summary>
                      <span>{t.practiceOptions}</span>
                      <span className="hint">{optionsSummary}</span>
                    </summary>
                    <div className="practice-options-body">
                      {kind === 'sitting' && (
                        <label className="bell">
                          <input type="checkbox" checked={samatha} onChange={(e) => setSamatha(e.target.checked)} />
                          <span>{t.samathaLabel}</span>
                        </label>
                      )}
                      <label className="bell">
                        <input type="checkbox" checked={bell} onChange={(event) => setBell(event.target.checked)} />
                        <span>{t.bell}</span>
                      </label>
                      <p className="hint">{t.foreground}</p>
                    </div>
                  </details>

                  <div className="controls">
                    <button className="primary btn-practice" type="submit" disabled={!state || busy || error}>
                      {state ? t.start : t.loading}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </>
        ) : view === 'lotus' ? (
          state && <Lotus state={state} language={language} save={saveMerit} />
        ) : view === 'dhamma' ? (
          <DhammaSearch onPreview={setTalk} t={t} my={language === 'my'} saveReading={saveMerit} />
        ) : (
          <JournalView state={state} language={language} t={t} onGoToday={() => setView('today')} />
        )}

        {!distractionFree && (
          <footer className="site-footer">
            <nav aria-label={t.footerNav}>
              <a href={infoPath('about')}>{t.about}</a>
              <a href={infoPath('privacy')}>{t.privacyLink}</a>
              <a href={infoPath('data-deletion')}>{t.dataDeletion}</a>
            </nav>
          </footer>
        )}
      </main>
      {!distractionFree && talk && <FloatingPlayer key={talk.id} item={talk} close={() => setTalk(null)} my={language === 'my'} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

if (import.meta.env.PROD && location.hostname !== 'appassets.androidplatform.net' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((error) => console.error('Offline setup failed', error));
}
