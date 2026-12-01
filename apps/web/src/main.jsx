import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Lotus from './Lotus.jsx';
import { FloatingPlayer } from './DhammaPlayer.jsx';
import DhammaSearch from './DhammaSearch.jsx';
import FacebookAccount from './FacebookAccount.jsx';
import { copy } from './copy.js';
import { finish, localDay, reconcile, remainingSeconds } from '@repo/shared';
import { updatePractice } from './storage.js';
import './style.css';

const durations = [5, 10, 15, 20, 30, 45, 60];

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
  const [talk,setTalk] = useState(null);
  const [view, setView] = useState('today');
  const [kind, setKind] = useState('sitting');
  const [samatha, setSamatha] = useState(false);
  const [duration, setDuration] = useState(15);
  const [bell, setBell] = useState(true);
  const [state, setState] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const audio = useRef(null);
  const audibleSession = useRef(null);
  const channel = useRef(null);
  const t = copy[language];
  const active = state?.active;

  async function sync(update) {
    let recovered = false;
    const operation = update ?? ((previous) => {
      const next = reconcile(previous, Date.now());
      recovered = next !== previous;
      return next;
    });
    try {
      const next = await updatePractice(operation);
      setState(next);
      setNow(Date.now());
      setError(false);
      if (recovered) setNotice('completed');
      return next;
    } catch {
      setError(true);
      return null;
    }
  }

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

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

  useEffect(() => {
    if (!active || error) return;
    let completing = false;
    const tick = async () => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (timestamp < active.deadline || completing) return;
      completing = true;
      let didComplete = false;
      const next = await sync((current) => {
        didComplete = current.active?.id === active.id && timestamp >= current.active.deadline;
        return reconcile(current, timestamp);
      });
      if (!next || !didComplete) return;
      setNotice('completed');
      if (audibleSession.current === active.id && document.visibilityState === 'visible'
          && Date.now() - active.deadline < 1000) {
        ring(audio.current);
      }
      channel.current?.postMessage('changed');
    };
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [active?.id, error]);

  async function start(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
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
    setBusy(true);
    let didStop = false;
    const next = await sync((current) => {
      didStop = current.active?.id === active.id;
      return didStop ? finish(current, Date.now()) : current;
    });
    if (next) {
      if (didStop) setNotice('saved');
      channel.current?.postMessage('changed');
    }
    setBusy(false);
  }

  const saveMerit = async entry => {
          const next = await sync(current => ({ ...current, merit: [...(current.merit ?? []), entry] }));
          if (next) channel.current?.postMessage('changed');
          return next;
        };

  const seconds = active ? remainingSeconds(active, now) : notice === 'completed' ? 0 : duration * 60;
  const time = [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':');
  const todayMs = (state?.history ?? []).filter((session) => session.localDay === localDay(now))
    .reduce((total, session) => total + session.endedAt - session.startedAt, 0);
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = new Intl.NumberFormat(locale);
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  if (showDedication) {
    return (
      <main className="dedication" lang="en">
        <img className="dedication-logo" src="/images.png" alt="" width="54" height="54" />
        <br></br>
        <img className="dedication-portrait" src="/sayadaw-u-pandita.jpg" alt="Sayadaw U Pandita" width="633" height="925" />
        <h1>Dhamma Vijaya <br></br><span lang="my">(ဓမ္မဝိဇယ)</span></h1>
        <footer>
          <p>In grateful remembrance of Sayadaw U Pandita, <br></br> we offer Dhamma Vijaya as a gift of Dhamma.</p>
          <p lang="my">ကျေးဇူးတော်ရှင် ပဏ္ဍိတာရာမ ဆရာတော်ဘုရားကြီး၏<br></br>ဂုဏ်ကျေးဇူးတော်များကို အောက်မေ့လျက် <br></br> ဓမ္မဒါန ဓမ္မဝိဇယ အက်ပလီကေးရှင်း</p>
          <p class="footer-credit">Artfully Crafted by <a href="https://www.wynnsolutionsmyanmar.com" target="_blank" rel="noopener noreferrer">Thomaz @ Wynn Solutions</a>.</p>
        </footer>
      </main>
    );
  }

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <img src="/images.png" alt="" width="48" height="48" />
            <strong>{t.title}</strong>
          </div>
          <button className="language" onClick={() => setLanguage(language === 'my' ? 'en' : 'my')}
            lang={language === 'my' ? 'en' : 'my'}>{language === 'my' ? 'English' : 'မြန်မာ'}</button>
        </div>
      </header>
      <main>
        <nav aria-label={t.title}>
          {['today', 'lotus', 'dhamma', 'journal'].map((tab) => (
            <button key={tab} aria-current={view === tab ? 'page' : undefined} onClick={() => setView(tab)}>{tab === 'lotus' ? (language === 'my' ? 'ကုသိုလ်' : 'Merit') : t[tab]}</button>
          ))}
        </nav>
        <FacebookAccount my={language === 'my'} />
        {error && <div className="error"><p role="alert">{t.error}</p><button onClick={() => void sync()}>{t.retry}</button></div>}
        {view === 'today' ? (
          <>
            <h1>{t.subtitle}</h1>
            <p className="description">{t.intro}</p>
            <section className="panel" aria-label={t.subtitle}>
              <form onSubmit={start}>
                <fieldset className="modes" disabled={!state || busy || Boolean(active)}>
                  <legend className="sr-only">{t.subtitle}</legend>
                  {['sitting', 'walking'].map((mode) => (
                    <label key={mode} className={(active?.kind ?? kind) === mode ? 'selected' : ''}>
                      <input type="radio" name="mode" value={mode} checked={(active?.kind ?? kind) === mode}
                        onChange={() => setKind(mode)} />{t[mode]}
                    </label>
                  ))}
                </fieldset>
                <div className="clock" role="timer" aria-label={t.countdown}>{time}</div>
                <div className="controls">
                  {!active && <>
                    <label className="duration">{t.duration}
                      <select value={duration} onChange={(event) => {
                        setDuration(Number(event.target.value));
                        setNotice('');
                      }}>
                        {durations.map((value) => <option key={value} value={value}>{number.format(value)} {t.minutes}</option>)}
                      </select>
                    </label>
                    {kind === 'sitting' && <label className="bell"><input type="checkbox" checked={samatha} onChange={e => setSamatha(e.target.checked)} />{language === 'my' ? 'သမထတရားထိုင်ခြင်း' : 'Samatha meditation'}</label>}
                    <label className="bell"><input type="checkbox" checked={bell} onChange={(event) => setBell(event.target.checked)} />{t.bell}</label>
                  </>}
                  {active
                    ? <button className="primary" type="button" disabled={busy} onClick={stop}>{t.stop}</button>
                    : <button className="primary" type="submit" disabled={!state || busy || error}>{state ? t.start : t.loading}</button>}
                </div>
              </form>
              <p className="hint">{t.foreground}</p>
              <div className="notice" role="status">{notice && t[notice]}</div>
            </section>
            <div className="summary"><span>{t.todayTotal}</span><strong>{number.format(Math.floor(todayMs / 60_000))} {t.minutes}</strong></div>
          </>
        ) : view === 'lotus' ? (state && <Lotus state={state} language={language} save={saveMerit} />) : view === 'dhamma' ? <DhammaSearch onPreview={setTalk} t={t} my={language === 'my'} saveReading={saveMerit} /> : (
          <>
            <h1>{t.journal}</h1>
            <p className="description">{t.privacy}</p>
            <section className="panel history" aria-label={t.journal}>
              {!state ? <p>{t.loading}</p> : state.history.length === 0 ? <p>{t.empty}</p> :
                <ul>{state.history.map((session) => (
                  <li key={session.id}><div><strong>{t[session.kind]}</strong>
                    <div className="hint">{dateTime.format(session.startedAt)}</div></div>
                    <span>{session.endedAt - session.startedAt < 60_000 ? t.underMinute :
                      number.format(Math.floor((session.endedAt - session.startedAt) / 60_000)) + ' ' + t.minutes}</span></li>
                ))}</ul>}
            </section>
          </>
        )}
      </main>
      {talk && <FloatingPlayer key={talk.id} item={talk} close={()=>setTalk(null)} my={language === 'my'} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

if (import.meta.env.PROD && location.hostname !== 'appassets.androidplatform.net' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((error) => console.error('Offline setup failed', error));
}
