import React, { useMemo, useState } from 'react';
import { groupSessionsByDay, parseLocalDay, sessionDurationMs } from '@repo/shared';
import { IconSitting, IconWalking } from './Icons.jsx';
import { StateBlock } from './ui.jsx';
import { formatMinutes } from './PracticeSession.jsx';

const PAGE_DAYS = 14;

export default function JournalView({ state, language, t, onGoToday }) {
  const [visibleDays, setVisibleDays] = useState(PAGE_DAYS);
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale]);
  const timeFormat = useMemo(() => new Intl.DateTimeFormat(locale, { timeStyle: 'short' }), [locale]);

  const groups = useMemo(
    () => (state?.history ? groupSessionsByDay(state.history) : []),
    [state?.history],
  );
  const shown = groups.slice(0, visibleDays);

  return (
    <>
      <h1>{t.journal}</h1>
      <p className="description">{t.privacy}</p>
      {!state ? (
        <StateBlock kind="loading" message={t.loading} />
      ) : groups.length === 0 ? (
        <StateBlock
          kind="empty"
          message={t.empty}
          actionLabel={t.startPracticeCta}
          onAction={onGoToday}
        />
      ) : (
        <div className="journal-groups">
          {shown.map((group) => (
            <section className="panel journal-day" key={group.day} aria-label={dayFormat.format(parseLocalDay(group.day))}>
              <header className="journal-day-header">
                <h2>{dayFormat.format(parseLocalDay(group.day))}</h2>
                <span className="journal-day-total">
                  {t.dailyTotal} · <strong>{formatMinutes(group.totalMs, number, t)}</strong>
                </span>
              </header>
              <ul role="list" className="journal-list">
                {group.sessions.map((session) => {
                  const ModeIcon = session.kind === 'walking' ? IconWalking : IconSitting;
                  const durationMs = sessionDurationMs(session);
                  return (
                    <li key={session.id} className="journal-item">
                      <div className="journal-item-main">
                        <span className="journal-item-icon" aria-hidden="true">
                          <ModeIcon size={18} />
                        </span>
                        <div>
                          <div className="journal-item-title">
                            <strong>{t[session.kind]}</strong>
                            {session.samatha && <span className="session-tag">{t.samathaShort}</span>}
                          </div>
                          <div className="hint">{timeFormat.format(session.startedAt)}</div>
                        </div>
                      </div>
                      <div className="journal-item-meta">
                        <strong>{formatMinutes(durationMs, number, t)}</strong>
                        <span className={session.completed ? 'session-status is-complete' : 'session-status'}>
                          {session.completed ? t.completedBadge : t.endedEarlyBadge}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {groups.length > visibleDays && (
            <div className="controls">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleDays((count) => count + PAGE_DAYS)}
              >
                {t.showEarlierDays}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
