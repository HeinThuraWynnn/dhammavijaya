import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, type YouTubeTalk } from '@repo/shared';
import IconButton from './IconButton';

export default function TalkRow({ talk, my, onPlay, onNote }: { talk: YouTubeTalk; my: boolean; onPlay: () => void; onNote: () => void }) {
  const [focused, setFocused] = useState(false);
  const [available, setAvailable] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const offset = useMemo(() => new Animated.Value(0), []);
  const overflow = Math.max(0, textWidth - available);
  useEffect(() => {
    offset.stopAnimation();
    offset.setValue(0);
    if (!focused || overflow < 2) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.delay(600), Animated.timing(offset, { toValue: -overflow, duration: Math.max(1800, overflow * 35), easing: Easing.linear, useNativeDriver: true }),
      Animated.delay(900), Animated.timing(offset, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [focused, offset, overflow]);
  return <View style={s.row}>
    <Pressable style={s.content} onPress={onPlay} onHoverIn={() => setFocused(true)} onHoverOut={() => setFocused(false)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onLongPress={() => setFocused(true)} onPressOut={() => setFocused(false)} accessibilityRole="button" accessibilityLabel={`${talk.title}, ${my ? 'ဖွင့်ရန်' : 'Play'}`}>
      <Text style={s.meta}>YouTube · {talk.kind}</Text>
      <View style={s.clip} onLayout={event => setAvailable(event.nativeEvent.layout.width)}>
        {focused && overflow > 1 ? <Animated.Text numberOfLines={1} style={[s.movingTitle, { transform: [{ translateX: offset }] }]}>{talk.title}</Animated.Text> : <Text numberOfLines={1} ellipsizeMode="tail" style={s.title}>{talk.title}</Text>}
        <Text numberOfLines={1} onLayout={event => setTextWidth(event.nativeEvent.layout.width)} style={s.measure} accessible={false}>{talk.title}</Text>
      </View>
    </Pressable>
    <IconButton icon="play" onPress={onPlay} label={my ? 'ဖွင့်ရန်' : 'Play'} />
    <IconButton icon="note" onPress={onNote} label={my ? 'မှတ်စုရေးရန်' : 'Add note'} />
  </View>;
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderControl, gap: 6 },
  content: { flex: 1, minWidth: 0, gap: 5, paddingVertical: 3 }, meta: { color: colors.inkMuted, fontSize: 12 }, clip: { overflow: 'hidden', position: 'relative' },
  title: { color: colors.inkPrimary, fontSize: 16, fontWeight: '600' }, movingTitle: { color: colors.inkPrimary, fontSize: 16, fontWeight: '600', alignSelf: 'flex-start' }, measure: { position: 'absolute', opacity: 0, left: 0, color: colors.inkPrimary, fontSize: 16, fontWeight: '600' },
});
