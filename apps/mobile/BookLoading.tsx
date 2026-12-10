import { useEffect, useMemo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { burmeseNumber, colors } from '@repo/shared';

export function ProgressBar({ progress, label, my = false }: { progress: number | null; label: string; my?: boolean }) {
  const pulse = useMemo(() => new Animated.Value(0.35), []);
  useEffect(() => {
    if (progress !== null) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [progress, pulse]);
  const value = progress === null ? null : Math.max(0, Math.min(100, Math.round(progress)));
  return <View style={styles.progressWrap} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={value === null ? { text: label } : { min: 0, max: 100, now: value }}>
    <View style={styles.progressHead}><Text style={styles.caption}>{label}</Text>{value !== null && <Text style={styles.caption}>{my ? burmeseNumber(value) : value}%</Text>}</View>
    <View style={styles.track}><Animated.View style={[styles.fill, { width: value === null ? '35%' : `${value}%`, opacity: value === null ? pulse : 1 }]} /></View>
  </View>;
}

export function BookSkeleton({ my, kind = 'books' }: { my: boolean; kind?: 'books' | 'talks' }) {
  const pulse = useMemo(() => new Animated.Value(0.45), []);
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0.45, duration: 750, useNativeDriver: true })]));
    animation.start(); return () => animation.stop();
  }, [pulse]);
  return <View accessibilityRole="progressbar" accessibilityLabel={kind === 'talks' ? (my ? 'တရားတော်စာရင်း ဖွင့်နေသည်' : 'Loading talks') : (my ? 'စာအုပ်စာရင်း ဖွင့်နေသည်' : 'Loading books')} style={styles.skeleton}>
    {[0, 1, 2, 3].map(item => <Animated.View key={item} style={[styles.skeletonRow, { opacity: pulse }]}><View style={kind === 'books' ? styles.cover : styles.talkIcon} /><View style={styles.lines}><View style={styles.line} /><View style={[styles.line, styles.short]} /></View></Animated.View>)}
  </View>;
}

export function ReaderSkeleton({ my, progress, preparing }: { my: boolean; progress: number | null; preparing: boolean }) {
  const pulse = useMemo(() => new Animated.Value(0.45), []);
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0.45, duration: 750, useNativeDriver: true })]));
    animation.start(); return () => animation.stop();
  }, [pulse]);
  return <View style={styles.reader}>
    <Animated.View pointerEvents="none" style={[styles.readerPage, { opacity: pulse }]}><View style={styles.readerHeading} />{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <View key={i} style={[styles.readerLine, i % 3 === 2 && styles.short]} />)}</Animated.View>
    <View style={styles.readerCenter}><Text style={styles.readerLabel}>{preparing ? (my ? 'စာမျက်နှာ ပြင်ဆင်နေသည်…' : 'Preparing pages…') : (my ? 'စာအုပ် ဖွင့်နေသည်…' : 'Opening book…')}</Text>
      {!preparing && progress !== null && <Text style={styles.readerPercent}>{my ? burmeseNumber(Math.max(0, Math.min(100, Math.round(progress)))) : Math.max(0, Math.min(100, Math.round(progress)))}%</Text>}
      <ProgressBar my={my} progress={preparing ? null : progress} label={preparing ? (my ? 'စာမျက်နှာ ပြင်ဆင်နေသည်' : 'Preparing pages') : (my ? 'စာအုပ် ဖွင့်နေသည်' : 'Opening book')} />
    </View>
  </View>;
}
const styles = StyleSheet.create({
  progressWrap: { gap: 6, width: '100%' }, progressHead: { flexDirection: 'row', justifyContent: 'space-between' }, caption: { fontSize: 12, color: colors.inkSecondary }, track: { height: 7, borderRadius: 8, overflow: 'hidden', backgroundColor: '#e7dfd4' }, fill: { height: '100%', borderRadius: 8, backgroundColor: colors.accentPrimary },
  skeleton: { gap: 12, paddingTop: 8 }, skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14, backgroundColor: colors.bgSurface }, cover: { width: 52, height: 72, borderRadius: 6, backgroundColor: '#e9e2d8' }, lines: { flex: 1, gap: 10 }, line: { width: '90%', height: 12, borderRadius: 6, backgroundColor: '#e9e2d8' }, short: { width: '55%' },
  talkIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#e9e2d8' },
  reader: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', padding: 24 }, readerPage: { position: 'absolute', top: 24, bottom: 24, left: 24, right: 24, backgroundColor: colors.bgSurface, borderRadius: 12, padding: 24, gap: 18 }, readerHeading: { height: 20, width: '65%', borderRadius: 8, backgroundColor: '#e9e2d8', marginBottom: 20 }, readerLine: { height: 10, width: '100%', borderRadius: 6, backgroundColor: '#e9e2d8' }, readerCenter: { backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 16, padding: 20, gap: 10, alignItems: 'center' }, readerLabel: { fontSize: 14, color: colors.inkPrimary, fontWeight: '600', textAlign: 'center' }, readerPercent: { fontSize: 30, color: colors.accentPrimary, fontWeight: '700' },
});
