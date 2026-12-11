import { useMemo, useState } from 'react';
import { Animated, Image, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { burmeseNumber, colors, localDay, meritLotusCounts, parseLocalDay, type PracticeState } from '@repo/shared';
import type { Language } from './LanguageToggle';

type Section = 'practice' | 'merit' | 'flowers';
type Period = 'today' | 'week' | 'month' | 'year';
const sections: Section[] = ['practice', 'merit', 'flowers'];
const periods: Period[] = ['today', 'week', 'month', 'year'];
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
function range(period: Period, anchor: Date) {
  const start = startOfDay(anchor); const end = startOfDay(anchor);
  if (period === 'week') { start.setDate(start.getDate() - (start.getDay() + 6) % 7); end.setTime(start.getTime()); end.setDate(end.getDate() + 6); }
  if (period === 'month') { start.setDate(1); end.setMonth(end.getMonth() + 1, 0); }
  if (period === 'year') { start.setMonth(0, 1); end.setMonth(11, 31); }
  return { start: localDay(start.getTime()), end: localDay(end.getTime()) };
}
function shift(date: Date, period: Period, delta: number) {
  const next = startOfDay(date);
  if (period === 'today') next.setDate(next.getDate() + delta);
  if (period === 'week') next.setDate(next.getDate() + delta * 7);
  if (period === 'month') { next.setDate(1); next.setMonth(next.getMonth() + delta); }
  if (period === 'year') { next.setMonth(0, 1); next.setFullYear(next.getFullYear() + delta); }
  return next;
}
function Accordion({ title, time, subtitle, note }: { title: string; time?: string; subtitle?: string; note?: string }) {
  const [open, setOpen] = useState(false);
  return <View style={s.entry}><Pressable disabled={!note} accessibilityRole={note ? 'button' : undefined} accessibilityState={note ? { expanded: open } : undefined} onPress={() => setOpen(!open)} style={s.entryRow}>
    <View style={s.entryText}><Text style={s.entryTitle}>{title}{time ? <Text style={s.entryTime}> | {time}</Text> : null}</Text>{subtitle ? <Text style={s.muted}>{subtitle}</Text> : null}</View>{note ? <Text style={s.chevron}>{open ? '−' : '+'}</Text> : null}
  </Pressable>{open && note ? <Text style={s.note}>{note}</Text> : null}</View>;
}
export default function JournalOverview({ practice, language, now }: { practice?: PracticeState; language: Language; now: number }) {
  const my = language === 'my';
  const [section, setSection] = useState<Section>('merit');
  const [period, setPeriod] = useState<Period>('today');
  const [anchor, setAnchor] = useState(() => new Date(now));
  const [day, setDay] = useState<string | null>(() => localDay(now));
  const [monthOpen, setMonthOpen] = useState(false);
  const fade = useMemo(() => new Animated.Value(1), []);
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 30 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) < 65) return; const index = sections.indexOf(section); const next = Math.max(0, Math.min(2, index + (g.dx < 0 ? 1 : -1))); if (next !== index) { fade.setValue(0); setSection(sections[next]); Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start(); } },
  }), [section, fade]);
  const allActivities = practice?.meritActivities ?? [];
  const activityIds = new Set(allActivities.map(item => item.id));
  const entries = [
    ...allActivities.map(item => ({ id: item.id, kind: item.kind, day: item.day, detail: item.detail, note: item.note, timestamp: item.recordedAt })),
    ...(practice?.merit ?? []).filter(item => !activityIds.has(item.id)).map(item => ({ id: item.id, kind: item.activity === 'samatha' ? 'sitting' : item.activity, day: item.day, detail: item.detail, note: item.note, timestamp: 0 })),
    ...(practice?.history ?? []).filter(item => !activityIds.has(`timer-${item.id}`)).map(item => ({ id: `session-${item.id}`, kind: item.kind, day: item.localDay, detail: undefined, note: undefined, timestamp: item.startedAt })),
  ];
  const chosen = range(period, anchor);
  const inRange = (value: string) => parseLocalDay(value).getTime() >= parseLocalDay(chosen.start).getTime() && parseLocalDay(value).getTime() <= parseLocalDay(chosen.end).getTime() && (!day || day === value);
  const sessions = (practice?.history ?? []).filter(item => inRange(item.localDay));
  const merit = entries.filter(item => inRange(item.day)).sort((a, b) => b.day.localeCompare(a.day) || b.timestamp - a.timestamp);
  const minutes = Math.round(sessions.reduce((sum, item) => sum + Math.max(0, item.endedAt - item.startedAt), 0) / 60000);
  const fmt = new Intl.DateTimeFormat(my ? 'my-MM' : 'en', { year: 'numeric', month: 'short', day: 'numeric' });
  const dateFromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
  const days = new Set((section === 'practice' ? (practice?.history ?? []).map(item => item.localDay) : entries.map(item => item.day)));
  const calendarDate = startOfDay(anchor); calendarDate.setDate(1);
  const leading = (calendarDate.getDay() + 6) % 7;
  const monthLength = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const calendar = Array.from({ length: leading + monthLength }, (_, i) => i < leading ? null : new Date(anchor.getFullYear(), anchor.getMonth(), i - leading + 1));
  const weekStart = startOfDay(anchor); weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => { const date = new Date(weekStart); date.setDate(date.getDate() + i); return date; });
  const names: Record<string, string> = my ? { precepts: 'သီလခံယူခြင်း', sitting: 'ထိုင်တရား', walking: 'စင်္ကြံတရား', listening: 'တရားနာခြင်း', reading: 'တရားစာပေဖတ်ခြင်း', offering: 'အလှူပြုခြင်း' } : { precepts: 'Precepts', sitting: 'Sitting meditation', walking: 'Walking meditation', listening: 'Listening', reading: 'Reading', offering: 'Offering' };
  const sectionNames = my ? ['တရားအားထုတ်မှု', 'ကုသိုလ်မှတ်တမ်း', 'ကုသိုလ်မျိုးစေ့ ကြာပန်းများ'] : ['Practice', 'Merit', 'Lotuses'];
  const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const lotusCounts = meritLotusCounts(practice);
  const flowerCount = (key: string) => lotusCounts.get(key) ?? 0;
  const flowerDays = [...lotusCounts.keys()].filter(inRange).map(dateFromKey).sort((a, b) => b.getTime() - a.getTime());
  const num = (value: number | string) => my ? String(value).replace(/[0-9]/g, digit => burmeseNumber(Number(digit))) : String(value);
  const sessionDuration = (value: number) => {
    const minutes = Math.round(Math.max(0, value) / 60000);
    if (minutes === 90) return my ? `${num(1)} နာရီခွဲ` : '1.5 hours';
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const remainder = minutes % 60;
      const hourText = my ? 'နာရီ' : hours === 1 ? 'hour' : 'hours';
      return remainder ? `${num(hours)} ${hourText} ${num(remainder)} ${my ? 'မိနစ်' : 'min'}` : `${num(hours)} ${hourText}`;
    }
    return `${num(minutes)} ${my ? 'မိနစ်' : 'min'}`;
  };
  const detailLabel = (kind: string, detail?: string) => {
    if (!detail) return '';
    const offerings: Record<string, [string, string]> = { water: ['ရေချမ်း', 'Water'], light: ['ဆီမီး', 'Lamp'], flowers: ['ပန်း', 'Flowers'], meal: ['ဆွမ်း', 'Meal'], other: ['အခြား', 'Other'] };
    if (kind === 'offering' && offerings[detail]) return offerings[detail][my ? 0 : 1];
    if (kind === 'precepts' && (detail === '5' || detail === '8')) return my ? (detail === '5' ? 'ငါးပါးသီလ' : 'ရှစ်ပါးသီလ') : (detail === '5' ? 'Five precepts' : 'Eight precepts');
    return num(detail);
  };
  const periodNames = my ? ['နေ့', 'အပတ်', 'လ', 'နှစ်'] : ['Day', 'Week', 'Month', 'Year'];
  return <View style={s.root}>
    <View style={s.tabs} accessibilityRole="tablist">{sections.map((value, i) => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: section === value }} onPress={() => setSection(value)} style={[s.tab, section === value && s.selected]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.tabText}>{sectionNames[i]}</Text></Pressable>)}</View>
    <Animated.View {...pan.panHandlers} style={{ opacity: fade, gap: 10 }}>
      <View style={s.calendarCard}>
        <View style={s.calendarHeader}>
          <Pressable accessibilityRole="button" accessibilityLabel={my ? 'လပြက္ခဒိန်' : 'Month calendar'} onPress={() => setMonthOpen(!monthOpen)}><Text style={s.title}>{new Intl.DateTimeFormat(my ? 'my-MM' : 'en', { month: 'long', year: 'numeric' }).format(anchor)} {monthOpen ? '⌃' : '⌄'}</Text></Pressable>
          <View style={s.calendarArrows}><Pressable accessibilityRole="button" accessibilityLabel={my ? 'ယခင်အပတ်' : 'Previous week'} onPress={() => { const next = shift(anchor, monthOpen ? 'month' : 'week', -1); setAnchor(next); setDay(period === 'today' ? localDay(next.getTime()) : null); }}><Text style={s.calendarArrow}>‹</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={my ? 'နောက်အပတ်' : 'Next week'} onPress={() => { const next = shift(anchor, monthOpen ? 'month' : 'week', 1); setAnchor(next); setDay(period === 'today' ? localDay(next.getTime()) : null); }}><Text style={s.calendarArrow}>›</Text></Pressable></View>
        </View>
        <View style={s.calendarGrid}>{(my ? ['တ','အ','ဗ','ကြာ','သော','စ','နွေ'] : ['M','T','W','T','F','S','S']).map((v,i) => <Text key={i} style={s.weekday}>{v}</Text>)}{(monthOpen ? calendar : weekDays).map((date, i) => { const key = date && localDay(date.getTime()); const marked = section === 'flowers' ? Boolean(key && flowerCount(key)) : Boolean(key && days.has(key)); return <View key={i} style={s.cell}>{date && key && <Pressable accessibilityRole="button" accessibilityLabel={fmt.format(date)} accessibilityState={{ selected: period === 'today' && day === key }} onPress={() => { setAnchor(date); setPeriod('today'); setDay(key); setMonthOpen(false); }} style={[s.day, period === 'today' && day === key && s.daySelected]}><Text style={[s.dayNumber, period === 'today' && day === key && s.dayTextSelected]}>{num(date.getDate())}</Text>{marked && <View style={s.dot} />}</Pressable>}</View>; })}</View>
      </View>
      <View style={s.filters}>{periods.map((value, i) => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: period === value }} onPress={() => { setPeriod(value); setDay(value === 'today' ? localDay(anchor.getTime()) : null); }} style={[s.filter, period === value && s.selected]}><Text style={s.filterText}>{periodNames[i]}</Text></Pressable>)}</View>
      <View style={s.compactSummary}><Text style={s.compactRange}>{fmt.format(dateFromKey(chosen.start))}{chosen.start !== chosen.end ? ` – ${fmt.format(dateFromKey(chosen.end))}` : ''}</Text><Text style={s.compactValue}>{section === 'practice' ? `${num(minutes)} ${my ? 'မိနစ်' : 'min'} · ${num(sessions.length)} ${my ? 'ကြိမ်' : 'sessions'}` : section === 'merit' ? `${num(merit.length)} ${my ? 'ခု' : 'records'}` : ''}</Text></View>
      {section === 'flowers' ? <View style={s.card}>
        <Text style={s.title}>{my ? 'ကုသိုလ်မျိုးစေ့ ကြာပန်းများ' : 'Merit seed lotuses'}</Text>
        <Text style={s.muted}>{my ? 'ကုသိုလ်မျိုးစေ့ ၆ ခု ပြည့်တိုင်း ကြာပန်းတစ်ပွင့်' : 'One lotus for each completed round of six seeds'}</Text>
        {(period === 'today' ? [anchor] : (period === 'week' ? weekDays : flowerDays)).map(date => { const key = localDay(date.getTime()); const count = flowerCount(key); return <View key={key} style={s.flowerRow}><Text style={s.dayLabel}>{fmt.format(date)}</Text><View style={s.flowerIcons}>{Array.from({ length: Math.min(count, 6) }, (_, i) => <Image key={i} source={require('./assets/splash-icon.png')} style={s.flower} />)}<Text style={s.flowerCount}>{count ? `× ${num(count)}` : '—'}</Text></View></View>; })}
      </View> : <>
        <Text style={s.title}>{section === 'practice' ? (my ? 'အားထုတ်မှုမှတ်တမ်း' : 'Practice history') : (my ? 'ကုသိုလ်မှတ်တမ်း' : 'Merit history')}</Text>
        {section === 'practice' ? sessions.map(item => <Accordion key={item.id} title={names[item.kind]} time={num(timeFmt.format(item.startedAt))} subtitle={sessionDuration(item.endedAt - item.startedAt)} note={item.note} />) : merit.map(item => <Accordion key={item.id} title={names[item.kind] || item.kind} time={item.timestamp ? num(timeFmt.format(item.timestamp)) : undefined} subtitle={detailLabel(item.kind, item.detail)} note={item.note} />)}
        {(section === 'practice' ? sessions.length : merit.length) === 0 && <Text style={s.muted}>{my ? 'ဤကာလအတွက် မှတ်တမ်း မရှိသေးပါ။' : 'No records in this period.'}</Text>}
      </>}
    </Animated.View>
  </View>;
}
const s = StyleSheet.create({
  root: { gap: 10 }, heading: { color: colors.inkPrimary, fontSize: 28, fontWeight: '700' }, tabs: { flexDirection: 'row', backgroundColor: '#eee8de', borderRadius: 16, padding: 4 }, tab: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12 }, selected: { backgroundColor: '#fffdf8' }, tabText: { color: colors.inkPrimary, fontWeight: '600', fontSize: 12 }, filters: { flexDirection: 'row', backgroundColor: '#eee8de', padding: 4, borderRadius: 15 }, filter: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 42, borderRadius: 11 }, filterText: { fontSize: 12, lineHeight: 24, includeFontPadding: true, textAlignVertical: 'center', color: colors.inkPrimary, fontWeight: '600' },
  calendarCard: { backgroundColor: colors.bgSurface, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: colors.borderSubtle }, compactSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }, compactRange: { color: colors.inkSecondary, fontSize: 12, flexShrink: 1 }, compactValue: { color: colors.accentPrimary, fontSize: 12, fontWeight: '700' },
  range: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, arrowText: { fontSize: 28, color: colors.accentPrimary }, rangeText: { flex: 1, textAlign: 'center', color: colors.inkSecondary, fontSize: 12 }, summary: { backgroundColor: '#46362e', padding: 20, borderRadius: 20, gap: 5 }, summaryLabel: { color: '#d8c3ae', fontSize: 12 }, summaryValue: { color: '#fffdf8', fontSize: 32, fontWeight: '700' }, summaryHint: { color: '#d8c3ae', fontSize: 12 }, card: { backgroundColor: colors.bgSurface, borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.borderSubtle }, title: { fontSize: 16, fontWeight: '700', color: colors.inkPrimary }, muted: { color: colors.inkSecondary, fontSize: 12, lineHeight: 22 }, calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, calendarArrows: { flexDirection: 'row', gap: 8 }, calendarArrow: { fontSize: 25, color: colors.accentPrimary, paddingHorizontal: 8 }, calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.2857%', textAlign: 'center', color: colors.inkMuted, fontSize: 11, paddingVertical: 2 }, cell: { width: '14.2857%', alignItems: 'center' }, day: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 19 }, daySelected: { backgroundColor: colors.accentPrimary }, dayNumber: { color: colors.inkPrimary, fontSize: 13 }, dayTextSelected: { color: '#fff' }, dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#d49d4a' }, entry: { backgroundColor: colors.bgSurface, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle }, entryRow: { flexDirection: 'row', alignItems: 'center' }, entryText: { flex: 1, gap: 3 }, entryTitle: { color: colors.inkPrimary, fontSize: 14, fontWeight: '600' }, entryTime: { color: colors.inkSecondary, fontSize: 12, fontWeight: '400' }, chevron: { color: colors.accentPrimary, fontSize: 22, paddingHorizontal: 8 }, note: { color: colors.inkSecondary, paddingTop: 10, lineHeight: 23 }, flowerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, borderTopWidth: 1, borderColor: colors.borderSubtle }, dayLabel: { color: colors.inkPrimary, fontSize: 12 }, flowerIcons: { flexDirection: 'row', alignItems: 'center', gap: 3 }, flower: { width: 28, height: 28 }, flowerCount: { color: colors.inkSecondary, fontSize: 13 },
});
