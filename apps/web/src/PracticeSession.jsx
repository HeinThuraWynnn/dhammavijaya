import React, { useEffect, useRef, useState } from 'react';
import { remainingSeconds, sessionDurationMs, sessionMeritSeeds, sessionProgress } from '@repo/shared';
import { IconCheck, IconLotus, IconSitting, IconWalking } from './Icons.jsx';
import { Dialog } from './ui.jsx';

const RING_RADIUS = 98;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function formatMinutes(ms, number, t) {
  if (ms < 60_000) return t.underMinute;
  return `${number.format(Math.floor(ms / 60_000))} ${t.minutes}`;
}

export function ActiveMeditation({ active, bell, t, busy, onComplete, onStop }) {
  const [tick, setTick] = useState(() => ({
    seconds: remainingSeconds(active, Date.now()),
    progress: sessionProgress(active, Date.now()),
    elapsedMs: Math.max(0, Date.now() - active.startedAt),
  }));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const completingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    completingRef.current = false;
    const update = () => {
      const now = Date.now();
      if (now >= active.deadline) {
        setTick({ seconds: 0, progress: 1, elapsedMs: Math.max(0, active.deadline - active.startedAt) });
        if (!completingRef.current) {
          completingRef.current = true;
          setConfirmOpen(false);
          void onCompleteRef.current(now);
        }
        return;
      }
      const nextSeconds = remainingSeconds(active, now);
      const nextProgress = Math.round(sessionProgress(active, now) * 200) / 200;
      const nextElapsed = Math.max(0, now - active.startedAt);
      setTick((prev) => (
        prev.seconds === nextSeconds && prev.progress === nextProgress
          ? prev
          : { seconds: nextSeconds, progress: nextProgress, elapsedMs: nextElapsed }
      ));
    };

    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 200);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [active]);

  const time = [Math.floor(tick.seconds / 60), tick.seconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
  const dashOffset = RING_CIRCUMFERENCE * (1 - tick.progress);
  const ModeIcon = active.kind === 'walking' ? IconWalking : IconSitting;

  return (
    <section className="panel active-practice" aria-label={t.subtitle}>
      <div className="session-pill">
        <ModeIcon size={18} />
        <span>{t[active.kind]}</span>
        {active.samatha && <span className="session-tag">{t.samathaShort}</span>}
      </div>

      <div className="progress-ring-wrap">
        <svg className="progress-ring" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
          <circle className="progress-ring-track" cx="110" cy="110" r={RING_RADIUS} />
          <circle
            className="progress-ring-arc"
            cx="110"
            cy="110"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="progress-ring-center">
          <div className="clock" role="timer" aria-label={t.countdown}>{time}</div>
        </div>
      </div>

      <p className="hint active-hint">{bell ? t.foreground : t.activeHint}</p>

      <div className="controls">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => setConfirmOpen(true)}
        >
          {t.stop}
        </button>
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t.stopConfirmTitle}
        closeLabel={t.close}
      >
        <p className="dialog-copy">{t.stopConfirmBody}</p>
        <p className="dialog-meta">
          <span>{t.elapsedSoFar}: </span>
          <strong>
            {Math.floor(tick.elapsedMs / 60_000) > 0
              ? `${Math.floor(tick.elapsedMs / 60_000)} ${t.minutes}`
              : t.underMinute}
          </strong>
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-practice"
            disabled={busy}
            onClick={() => setConfirmOpen(false)}
          >
            {t.continueMeditating}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => {
              setConfirmOpen(false);
              void onStop();
            }}
          >
            {t.endAndSave}
          </button>
        </div>
      </Dialog>
    </section>
  );
}

export function PracticeCompletion({ session, language, t, onReturn }) {
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = new Intl.NumberFormat(locale);
  const durationMs = sessionDurationMs(session);
  const seeds = sessionMeritSeeds(session);
  const ModeIcon = session.kind === 'walking' ? IconWalking : IconSitting;
  const typeLabel = session.samatha
    ? `${t[session.kind]} · ${t.samathaShort}`
    : t[session.kind];

  return (
    <section className="panel completion-card" aria-label={session.completed ? t.completionTitle : t.savedTitle}>
      <div className="completion-header">
        <span className="completion-mark" aria-hidden="true">
          <IconCheck size={22} />
        </span>
        <h2 className="completion-title">{session.completed ? t.completionTitle : t.savedTitle}</h2>
      </div>

      <dl className="completion-details">
        <div className="completion-row">
          <dt>{t.completedDuration}</dt>
          <dd><strong>{formatMinutes(durationMs, number, t)}</strong></dd>
        </div>
        <div className="completion-row">
          <dt>{t.sessionType}</dt>
          <dd className="completion-type">
            <ModeIcon size={18} />
            <span>{typeLabel}</span>
          </dd>
        </div>
      </dl>

      {seeds.length > 0 && (
        <div className="completion-merit" role="status">
          <IconLotus size={18} />
          <div>
            <p className="completion-merit-title">{t.meritRecorded}</p>
            <p className="hint">{seeds.map((seed) => t.meritSeedsNames[seed]).join(' · ')}</p>
          </div>
        </div>
      )}

      <div className="controls">
        <button type="button" className="primary btn-practice" onClick={onReturn}>
          {t.returnToToday}
        </button>
      </div>
    </section>
  );
}
