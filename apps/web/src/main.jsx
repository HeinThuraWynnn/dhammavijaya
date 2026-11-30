import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { copy } from './copy.js';
import { finish, localDay, reconcile, remainingSeconds } from './practice.js';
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
  const [language, setLanguage] = useState('my');
  const [view, setView] = useState('today');
  const [kind, setKind] = useState('sitting');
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
        active: { id, kind, localDay: localDay(startedAt), startedAt, deadline: startedAt + duration * 60_000 },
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

  const seconds = active ? remainingSeconds(active, now) : notice === 'completed' ? 0 : duration * 60;
  const time = [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':');
  const todayMs = (state?.history ?? []).filter((session) => session.localDay === localDay(now))
    .reduce((total, session) => total + session.endedAt - session.startedAt, 0);
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = new Intl.NumberFormat(locale);
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <strong>{t.title}</strong>
          <button className="language" onClick={() => setLanguage(language === 'my' ? 'en' : 'my')}
            lang={language === 'my' ? 'en' : 'my'}>{language === 'my' ? 'English' : 'မြန်မာ'}</button>
        </div>
      </header>
      <main>
        <nav aria-label={t.title}>
          {['today', 'journal'].map((tab) => (
            <button key={tab} aria-current={view === tab ? 'page' : undefined} onClick={() => setView(tab)}>{t[tab]}</button>
          ))}
        </nav>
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
        ) : (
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
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((error) => console.error('Offline setup failed', error));
}
