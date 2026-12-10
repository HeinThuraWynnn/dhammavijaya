import { useState } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export type ActionIcon = 'play' | 'note' | 'close' | 'save' | 'expand' | 'minimize' | 'youtube' | 'stop' | 'resume' | 'back' | 'refresh' | 'next' | 'plus' | 'download' | 'book' | 'delete';
export default function IconButton({ icon, label, onPress, disabled, style }: { icon: ActionIcon; label: string; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const [visible, setVisible] = useState(false);
  return <View style={[styles.wrap, style]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: Boolean(disabled) }} disabled={disabled}
      onPress={onPress} onLongPress={() => setVisible(true)} onPressOut={() => setVisible(false)} onHoverIn={() => setVisible(true)} onHoverOut={() => setVisible(false)} onFocus={() => setVisible(true)} onBlur={() => setVisible(false)}
      style={[styles.button, disabled && styles.disabled]}><Svg accessible={false} width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="#514032" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {icon === 'play' && <Path d="M8 4.5 19 12 8 19.5Z" />}
        {icon === 'note' && <Path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4M4 22h16" />}
        {icon === 'close' && <Path d="M6 6l12 12M18 6 6 18" />}
        {icon === 'save' && <><Path d="M5 3h12l3 3v15H4V3h1Zm2 0v6h10V3M7 21v-8h10v8" /></>}
        {icon === 'minimize' && <Path d="M5 12h14" />}
        {icon === 'expand' && <Path d="M5 9V5h4m6 0h4v4M5 15v4h4m6 0h4v-4" />}
        {icon === 'youtube' && <><Rect x="3" y="5" width="18" height="14" rx="4" /><Path d="m10 9 5 3-5 3Z" /></>}
        {icon === 'stop' && <Rect x="6" y="6" width="12" height="12" rx="2" />}
        {icon === 'resume' && <Path d="M8 4.5 19 12 8 19.5Z" />}
        {icon === 'back' && <Path d="M19 12H5m6-6-6 6 6 6" />}
        {icon === 'next' && <Path d="M5 12h14m-6-6 6 6-6 6" />}
        {icon === 'plus' && <Path d="M12 5v14M5 12h14" />}
        {icon === 'download' && <Path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3" />}
        {icon === 'book' && <Path d="M12 6c-2-1.8-5-2-8-1v13c3-1 6-.8 8 1m0-13c2-1.8 5-2 8-1v13c-3-1-6-.8-8 1m0-13v13" />}
        {icon === 'delete' && <Path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />}
        {icon === 'refresh' && <Path d="M20 7v5h-5M4 17v-5h5M5 9a7 7 0 0 1 12-2l3 5M4 12l3 5a7 7 0 0 0 12-2" />}
      </Svg></Pressable>
    {visible && <View pointerEvents="none" style={styles.tooltip}><Text style={styles.label}>{label}</Text></View>}
  </View>;
}
const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 1 }, button: { minWidth: 48, height: 48, borderRadius: 14, backgroundColor: '#eee7dc', justifyContent: 'center', alignItems: 'center' },
  disabled: { opacity: 0.45 }, tooltip: { position: 'absolute', bottom: 54, alignSelf: 'center', backgroundColor: '#3f332c', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, minWidth: 100, zIndex: 10 }, label: { color: '#fff', textAlign: 'center', fontSize: 12 },
});
