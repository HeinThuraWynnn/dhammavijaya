import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@repo/shared';

export type Language = 'en' | 'my';

export default function LanguageToggle({ language, onChange }: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  return <View style={styles.pill}>
    {(['en', 'my'] as const).map(option => {
      const selected = language === option;
      return <Pressable key={option} accessibilityRole="button"
        accessibilityLabel={option === 'en' ? 'English' : 'မြန်မာ'}
        accessibilityState={{ selected }} onPress={() => onChange(option)}
        style={styles.segment}>
        {selected && <View pointerEvents="none" style={styles.thumb} />}
        <Text style={[styles.label, selected && styles.selectedLabel]}>{option === 'en' ? 'EN' : 'MM'}</Text>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(87, 65, 46, 0.20)',
    borderRadius: 24,
    backgroundColor: 'rgba(105, 81, 58, 0.10)',
    boxShadow: 'inset 0 1px 3px rgba(76, 54, 37, 0.13), inset 0 -1px 1px rgba(255, 255, 255, 0.65)',
  },
  segment: { width: 46, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  thumb: {
    position: 'absolute',
    top: 3,
    right: 0,
    bottom: 3,
    left: 0,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.84)',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.95), 0 2px 5px rgba(76, 54, 37, 0.18)',
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.inkSecondary },
  selectedLabel: { fontWeight: '700', color: colors.accentPrimary },
});
