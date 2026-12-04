import React, { useMemo, useState } from 'react';
import { groupSessionsByDay, parseLocalDay, sessionDurationMs } from '@repo/shared';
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
      {!!state?.meritRounds?.length && <section className="journal-groups" aria-label={language === 'my' ? 'ကုသိုလ်မျိုးစေ့မှတ်တမ်း' : 'Seeds of merit records'}>
        {state.meritRounds.slice().reverse().map((round, index) => {
          const practices = (state.meritActivities ?? []).filter(activity => activity.roundId === round.id);
          const labels = language === 'my' ? { sila:'သီလ', saddha:'သဒ္ဓါ', viriya:'ဝီရိယ', panna:'ပညာ', samadhi:'သမာဓိ', sati:'သတိ' } : { sila:'Ethical conduct', saddha:'Confidence', viriya:'Energy', panna:'Wisdom', samadhi:'Concentration', sati:'Mindfulness' };
          return <details className="panel journal-day" key={round.id}>
            <summary><strong>{round.completedAt ? (language === 'my' ? 'ကုသိုလ်မျိုးစေ့မှတ်တမ်း' : 'Seeds of merit record') : (language === 'my' ? `အကြော့ ${new Intl.NumberFormat('my-MM').format(index + 1)}` : `Round ${index + 1}`)}</strong> · {round.day} · {practices.length}/၆</summary>
            <ul>{practices.map(item => <li key={item.id}>{labels[item.category]} · {item.kind}{item.detail ? ` · ${item.detail}` : ''}{item.note ? ` · ${item.note}` : ''}</li>)}</ul>
          </details>;
        })}
      </section>}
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
                  const durationMs = sessionDurationMs(session);
                  return (
                    <li key={session.id} className="journal-item">
                      <div className="journal-item-main">
                        <div>
                          <div className="journal-item-title">
                            <strong>{t[session.kind]}</strong>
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
