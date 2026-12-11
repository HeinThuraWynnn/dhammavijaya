import React, { useMemo, useState } from 'react';
import { localDay, meritLotusCounts, parseLocalDay, sessionDurationMs } from '@repo/shared';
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
  const activityIds = new Set(activities.map(item => item.id));
  const entries = [
    ...activities.map(item => ({ id: item.id, kind: item.kind, day: item.day, detail: item.detail, note: item.note, timestamp: item.recordedAt })),
    ...(state?.merit ?? []).filter(item => !activityIds.has(item.id)).map(item => ({ id: item.id, kind: item.activity === 'samatha' ? 'sitting' : item.activity, day: item.day, detail: item.detail, note: item.note, timestamp: 0 })),
    ...sessions.filter(item => !activityIds.has(`timer-${item.id}`)).map(item => ({ id: `session-${item.id}`, kind: item.kind, day: item.localDay, timestamp: item.startedAt, session: item })),
  ];
  const range = getRange(period, anchor);
  const dayKey = date => localDay(date.getTime());
  const inRange = key => parseLocalDay(key) >= parseLocalDay(range.start) && parseLocalDay(key) <= parseLocalDay(range.end) && (period !== 'day' || key === selectedDay);
  const filteredSessions = sessions.filter(item => inRange(item.localDay));
  const filteredEntries = entries.filter(item => inRange(item.day)).sort((a, b) => b.day.localeCompare(a.day) || b.timestamp - a.timestamp);
  const activityDays = new Set([...sessions.map(item => item.localDay), ...entries.map(item => item.day)]);
  const monthStart = startDay(anchor);
  monthStart.setDate(1);
  const leading = (monthStart.getDay() + 6) % 7;
  const monthDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const calendar = Array.from({ length: leading + monthDays }, (_, i) => i < leading ? null : new Date(anchor.getFullYear(), anchor.getMonth(), i - leading + 1));
  const weekStart = startDay(anchor);
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  const weekDates = Array.from({ length: 7 }, (_, i) => { const date = new Date(weekStart); date.setDate(date.getDate() + i); return date; });
  const dates = monthOpen ? calendar : weekDates;
  const labels = language === 'my'
    ? { periods: ['နေ့', 'အပတ်', 'လ', 'နှစ်'], sections: ['တရားအားထုတ်မှု', 'ကုသိုလ်မှတ်တမ်း', 'ကုသိုလ်မျိုးစေ့ ကြာပန်းများ'], previous: 'ယခင်ကာလ', next: 'နောက်ကာလ', empty: 'ဤကာလအတွက် မှတ်တမ်း မရှိသေးပါ။', round: 'အကြော့', noRecords: 'မှတ်တမ်းမရှိသေးပါ။' }
    : { periods: ['Day', 'Week', 'Month', 'Year'], sections: ['Practice', 'Merit history', 'Merit lotuses'], previous: 'Previous period', next: 'Next period', empty: 'ဤကာလအတွက် မှတ်တမ်း မရှိသေးပါ။', round: 'Round', noRecords: 'No records in this period.' };
  const fmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' });
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const shift = delta => {
    const next = startDay(anchor);
    if (monthOpen) next.setMonth(next.getMonth() + delta);
    else next.setDate(next.getDate() + delta * 7);
    setAnchor(next);
    if (period === 'day') setSelectedDay(dayKey(next));
  };

  if (!state) return <StateBlock kind="loading" message={t.loading} />;
  const dayDate = key => parseLocalDay(key);
  const lotusCounts = meritLotusCounts(state);
  const flowerDays = [...lotusCounts.keys()].filter(inRange).sort((a, b) => dayDate(b) - dayDate(a));
  const summary = section === 'practice'
    ? `${number.format(Math.round(filteredSessions.reduce((sum, item) => sum + sessionDurationMs(item), 0) / 60000))} ${language === 'my' ? 'မိနစ်' : 'min'} · ${number.format(filteredSessions.length)} ${language === 'my' ? 'ကြိမ်' : 'sessions'}`
    : section === 'merit' ? `${number.format(filteredEntries.length)} ${language === 'my' ? 'ခု' : 'records'}` : '';
  const meritNames = language === 'my'
    ? { precepts:'သီလခံယူခြင်း', sitting:'ထိုင်တရား', walking:'စင်္ကြံတရား', listening:'တရားနာခြင်း', reading:'တရားစာပေဖတ်ခြင်း', offering:'အလှူပြုခြင်း', sila:'သီလ', saddha:'သဒ္ဓါ', viriya:'ဝီရိယ', panna:'ပညာ', samadhi:'သမာဓိ', sati:'သတိ' }
    : { precepts:'Precepts', sitting:'Sitting meditation', walking:'Walking meditation', listening:'Listening', reading:'Reading', offering:'Offering', sila:'Ethical conduct', saddha:'Confidence', viriya:'Energy', panna:'Wisdom', samadhi:'Concentration', sati:'Mindfulness' };
  const detailText = (kind, detail) => {
    if (!detail) return '';
    const offerings = { water: ['ရေချမ်း','Water'], light: ['ဆီမီး','Lamp'], flowers: ['ပန်း','Flowers'], meal: ['ဆွမ်း','Meal'], other: ['အခြား','Other'] };
    if (kind === 'offering' && offerings[detail]) return offerings[detail][language === 'my' ? 0 : 1];
    if (kind === 'precepts' && (detail === '5' || detail === '8')) return language === 'my' ? (detail === '5' ? 'ငါးပါးသီလ' : 'ရှစ်ပါးသီလ') : (detail === '5' ? 'Five precepts' : 'Eight precepts');
    return detail;
  };

  return <>
    <div className="journal-tabs" role="tablist">{sections.map((key, i) => <button key={key} type="button" role="tab" aria-selected={section === key} onClick={() => setSection(key)}>{labels.sections[i]}</button>)}</div>
    <section className="journal-calendar" aria-label={labels.sections[sections.indexOf(section)]}>
      <header><button type="button" onClick={() => setMonthOpen(!monthOpen)}>{fmt.format(anchor)} {monthOpen ? '⌃' : '⌄'}</button><div><button type="button" aria-label={labels.previous} onClick={() => shift(-1)}>‹</button><button type="button" aria-label={labels.next} onClick={() => shift(1)}>›</button></div></header>
      <div className="journal-calendar-grid">{(language === 'my' ? ['တ','အ','ဗ','ကြာ','သော','စ','နွေ'] : ['M','T','W','T','F','S','S']).map((name, i) => <span className="journal-weekday" key={i}>{name}</span>)}{dates.map((date, i) => <span className="journal-calendar-cell" key={i}>{date && <button type="button" aria-pressed={period === 'day' && selectedDay === dayKey(date)} onClick={() => { setAnchor(date); setSelectedDay(dayKey(date)); setPeriod('day'); setMonthOpen(false); }}>{number.format(date.getDate())}{(section === 'lotuses' ? lotusCounts : activityDays).has(dayKey(date)) && <i />}</button>}</span>)}</div>
    </section>
    <div className="journal-filters" role="tablist">{periods.map((value, i) => <button key={value} type="button" role="tab" aria-selected={period === value} onClick={() => { setPeriod(value); if (value === 'day') setSelectedDay(dayKey(anchor)); }}>{labels.periods[i]}</button>)}</div>
    <div className="journal-summary"><span>{dayFormat.format(dayDate(range.start))}{range.start !== range.end ? ` – ${dayFormat.format(dayDate(range.end))}` : ''}</span><strong>{summary}</strong></div>
    {section !== 'lotuses' && <>
      <h2 className="journal-list-heading">{labels.sections[sections.indexOf(section)]}</h2>
      {(section === 'practice' ? filteredSessions : filteredEntries.map(entry => entry.session).filter(Boolean)).map(session => <article className="journal-entry" key={session.id}><div><strong>{meritNames[session.kind] ?? session.kind}</strong><span className="journal-time"> · {timeFormat.format(session.startedAt)}</span></div><span>{formatMinutes(sessionDurationMs(session), number, t)}</span>{session.note && <details><summary>{language === 'my' ? 'မှတ်စုကြည့်ရန်' : 'View note'}</summary><p>{session.note}</p></details>}</article>)}
      {section === 'merit' && filteredEntries.filter(item => !item.session).map(item => <article className="journal-entry" key={item.id}><div><strong>{meritNames[item.kind] ?? item.kind}</strong>{item.timestamp > 0 && <span className="journal-time"> · {timeFormat.format(item.timestamp)}</span>}</div>{item.detail && <span>{detailText(item.kind, item.detail)}</span>}{item.note && <details><summary>{language === 'my' ? 'မှတ်စုကြည့်ရန်' : 'View note'}</summary><p>{item.note}</p></details>}</article>)}
      {(section === 'practice' ? filteredSessions.length : filteredEntries.length) === 0 && <p className="journal-empty">{labels.noRecords}</p>}
    </>}
    {section === 'lotuses' && <>
      <h2 className="journal-list-heading">{labels.sections[2]}</h2>
      {(period === 'day' ? [anchor] : period === 'week' ? weekDates : flowerDays.map(dayDate)).map(date => { const key = dayKey(date); const count = lotusCounts.get(key) ?? 0; return <article className="journal-entry journal-lotus-row" key={key}><span>{dayFormat.format(date)}</span><strong>🪷 {count ? `× ${number.format(count)}` : '—'}</strong></article>; })}
      {!flowerDays.length && period !== 'day' && period !== 'week' && <p className="journal-empty">{labels.noRecords}</p>}
    </>}
    {section === 'practice' && !filteredSessions.length && <StateBlock kind="empty" message={labels.empty} actionLabel={t.startPracticeCta} onAction={onGoToday} />}
  </>;
}
