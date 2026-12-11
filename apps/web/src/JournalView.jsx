import React, { useMemo, useState } from 'react';
import { localDay, parseLocalDay, sessionDurationMs } from '@repo/shared';
import { StateBlock } from './ui.jsx';
import { formatMinutes } from './PracticeSession.jsx';

const startDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const periods = ['day', 'week', 'month', 'year'];
const sections = ['practice', 'merit', 'lotuses'];

function getRange(period, anchor) {
  const start = startDay(anchor);
  const end = startDay(anchor);
  if (period === 'week') {
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
  } else if (period === 'month') {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  } else if (period === 'year') {
    start.setMonth(0, 1);
    end.setMonth(11, 31);
  }
  return { start: localDay(start.getTime()), end: localDay(end.getTime()) };
}

export default function JournalView({ state, language, t, onGoToday }) {
  const [period, setPeriod] = useState('day');
  const [section, setSection] = useState('merit');
  const [anchor, setAnchor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => localDay(Date.now()));
  const [monthOpen, setMonthOpen] = useState(false);
  const locale = language === 'my' ? 'my-MM' : 'en';
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale]);
  const sessions = state?.history ?? [];
  const activities = state?.meritActivities ?? [];
  const range = getRange(period, anchor);
  const dayKey = date => localDay(date.getTime());
  const inRange = key => key >= range.start && key <= range.end && (period !== 'day' || key === selectedDay);
  const filteredSessions = sessions.filter(item => inRange(item.localDay));
  const filteredActivities = activities.filter(item => inRange(item.day));
  const activityDays = new Set([...sessions.map(item => item.localDay), ...activities.map(item => item.day)]);
  const monthStart = startDay(anchor);
  monthStart.setDate(1);
  const leading = (monthStart.getDay() + 6) % 7;
  const monthDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const calendar = Array.from({ length: leading + monthDays }, (_, i) => i < leading ? null : new Date(anchor.getFullYear(), anchor.getMonth(), i - leading + 1));
  const weekStart = startDay(anchor);
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  const dates = monthOpen ? calendar : Array.from({ length: 7 }, (_, i) => { const date = new Date(weekStart); date.setDate(date.getDate() + i); return date; });
  const labels = language === 'my'
    ? { periods: ['နေ့', 'အပတ်', 'လ', 'နှစ်'], sections: ['အားထုတ်မှု', 'ကုသိုလ်', 'ကြာပန်း'], previous: 'ယခင်ကာလ', next: 'နောက်ကာလ', empty: 'ဤကာလအတွက် မှတ်တမ်း မရှိသေးပါ။', round: 'အကြော့' }
    : { periods: ['Day', 'Week', 'Month', 'Year'], sections: ['Practice', 'Merit', 'Lotuses'], previous: 'Previous period', next: 'Next period', empty: 'No records in this period.', round: 'Round' };
  const fmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' });
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const shift = delta => {
    const next = startDay(anchor);
    if (monthOpen) next.setMonth(next.getMonth() + delta);
    else next.setDate(next.getDate() + delta * 7);
    setAnchor(next);
    if (period === 'day') setSelectedDay(dayKey(next));
  };

  if (!state) return <><h1>{t.journal}</h1><StateBlock kind="loading" message={t.loading} /></>;
  const dayDate = key => parseLocalDay(key);
  const flowerDays = [...new Set((state.meritRounds ?? []).filter(round => round.completedAt && inRange(localDay(round.completedAt))).map(round => localDay(round.completedAt)))].sort().reverse();

  return <>
    <h1>{t.journal}</h1>
    <div className="journal-tabs" role="tablist">{sections.map((key, i) => <button key={key} type="button" role="tab" aria-selected={section === key} onClick={() => setSection(key)}>{labels.sections[i]}</button>)}</div>
    <section className="journal-calendar" aria-label={labels.sections[sections.indexOf(section)]}>
      <header><button type="button" onClick={() => setMonthOpen(!monthOpen)}>{fmt.format(anchor)} {monthOpen ? '⌃' : '⌄'}</button><div><button type="button" aria-label={labels.previous} onClick={() => shift(-1)}>‹</button><button type="button" aria-label={labels.next} onClick={() => shift(1)}>›</button></div></header>
      <div className="journal-calendar-grid">{(language === 'my' ? ['တ','အ','ဗ','ကြာ','သော','စ','နွေ'] : ['M','T','W','T','F','S','S']).map((name, i) => <span className="journal-weekday" key={i}>{name}</span>)}{dates.map((date, i) => <span className="journal-calendar-cell" key={i}>{date && <button type="button" aria-pressed={period === 'day' && selectedDay === dayKey(date)} onClick={() => { setAnchor(date); setSelectedDay(dayKey(date)); setPeriod('day'); setMonthOpen(false); }}>{number.format(date.getDate())}{activityDays.has(dayKey(date)) && <i />}</button>}</span>)}</div>
    </section>
    <div className="journal-filters" role="tablist">{periods.map((value, i) => <button key={value} type="button" role="tab" aria-selected={period === value} onClick={() => { setPeriod(value); if (value === 'day') setSelectedDay(dayKey(anchor)); }}>{labels.periods[i]}</button>)}</div>
    <p className="journal-range">{dayFormat.format(dayDate(range.start))}{range.start !== range.end ? ` – ${dayFormat.format(dayDate(range.end))}` : ''}</p>
    {section === 'practice' && filteredSessions.map(session => <article className="journal-entry" key={session.id}><strong>{t[session.kind]}</strong><span>{timeFormat.format(session.startedAt)} · {formatMinutes(sessionDurationMs(session), number, t)}</span>{session.note && <details><summary>{language === 'my' ? 'မှတ်စုကြည့်ရန်' : 'View note'}</summary><p>{session.note}</p></details>}</article>)}
    {section === 'merit' && <>
      {filteredActivities.map(item => <article className="journal-entry" key={item.id}><strong>{item.kind}</strong><span>{item.detail}</span>{item.note && <details><summary>{language === 'my' ? 'မှတ်စုကြည့်ရန်' : 'View note'}</summary><p>{item.note}</p></details>}</article>)}
      {(state.meritRounds ?? []).filter(round => inRange(round.day)).slice().reverse().map((round, index) => <details className="journal-entry" key={round.id}><summary>{labels.round} {number.format(index + 1)} · {round.day} · {(state.meritActivities ?? []).filter(item => item.roundId === round.id).length}/၆</summary><ul>{(state.meritActivities ?? []).filter(item => item.roundId === round.id).map(item => <li key={item.id}>{item.kind}{item.detail ? ` · ${item.detail}` : ''}{item.note ? ` · ${item.note}` : ''}</li>)}</ul></details>)}
    </>}
    {section === 'lotuses' && flowerDays.map(key => <article className="journal-entry" key={key}>🪷 {dayFormat.format(dayDate(key))} · {(state.meritRounds ?? []).filter(round => round.completedAt && localDay(round.completedAt) === key).length}</article>)}
    {((section === 'practice' && !filteredSessions.length) || (section === 'merit' && !filteredActivities.length && !(state.meritRounds ?? []).some(round => inRange(round.day))) || (section === 'lotuses' && !flowerDays.length)) && <StateBlock kind="empty" message={labels.empty} actionLabel={t.startPracticeCta} onAction={onGoToday} />}
  </>;
}
