import { Image, StyleSheet, View } from 'react-native';
import type { LotusSeed } from '@repo/shared';

const petals = {
  sila: require('./assets/merit/sila.png'),
  panna: require('./assets/merit/panna.png'),
  saddha: require('./assets/merit/saddha.png'),
  viriya: require('./assets/merit/viriya.png'),
  sati: require('./assets/merit/sati.png'),
  samadhi: require('./assets/merit/samadhi.png'),
} satisfies Record<LotusSeed, number>;

export default function MeritEmblem({ lit, label }: { lit: readonly LotusSeed[]; label: string }) {
  return <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.emblem}>
    <View style={styles.canvas}>
      <Image resizeMode="contain" source={require('../web/site-assets/icon-512.png')} style={[styles.layer, styles.dim]} />
      {lit.map(seed => <Image resizeMode="contain" key={seed} source={petals[seed]} style={styles.layer} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  emblem: { width: '84%', maxWidth: 240, alignSelf: 'center' },
  canvas: { width: '100%', aspectRatio: 1 },
  layer: { position: 'absolute', width: '100%', height: '100%', left: 0, top: 0 },
  // Keep inactive petals recognizable; a tint overlay turns the transparent
  // PNG into a solid mask and hides active neighbouring petals.
  dim: { opacity: 0.24 },
});
