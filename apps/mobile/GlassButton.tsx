import { Pressable, StyleSheet, type PressableProps } from 'react-native';

/** A shared glass finish that keeps each control's existing layout and tint. */
export default function GlassButton({ style, ...props }: PressableProps) {
  return <Pressable
    {...props}
    style={state => [
      styles.surface,
      typeof style === 'function' ? style(state) : style,
      state.pressed && !props.disabled && styles.pressed,
    ]}
  />;
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
    boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.90), inset 0 -1px 2px rgba(76, 54, 37, 0.16), 0 2px 5px rgba(76, 54, 37, 0.12)',
  },
  pressed: {
    boxShadow: 'inset 0 1px 4px rgba(76, 54, 37, 0.24), inset 0 -1px 1px rgba(255, 255, 255, 0.62)',
  },
});
