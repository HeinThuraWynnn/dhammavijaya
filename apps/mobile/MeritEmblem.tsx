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
    <Image source={require('../web/public/icon-512.png')} style={[styles.layer, styles.dim]} />
    {lit.map(seed => <Image key={seed} source={petals[seed]} style={styles.layer} />)}
  </View>;
}

const styles = StyleSheet.create({
  emblem: { width: '84%', maxWidth: 240, aspectRatio: 1, alignSelf: 'center' },
  layer: { position: 'absolute', width: '100%', height: '100%' },
  dim: { opacity: 0.2, tintColor: '#797369' },
});
