import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Image, Mask, Polygon } from 'react-native-svg';
import type { LotusSeed } from '@repo/shared';

const logo = require('../web/public/icon-512.png');
const petals = {
  panna: '50.5,49.8 14,0 87,0',
  saddha: '50.5,49.8 87,0 100,0 100,66',
  viriya: '50.5,49.8 100,66 100,100 50.5,100',
  sati: '50.5,49.8 50.5,100 0,100 0,66',
  samadhi: '50.5,49.8 0,66 0,0 14,0',
} satisfies Record<Exclude<LotusSeed, 'sila'>, string>;

export default function MeritEmblem({ lit, label }: { lit: readonly LotusSeed[]; label: string }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.emblem}>
      <Svg accessible={false} width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <Mask id="sila" x={0} y={0} width={100} height={100} maskUnits="userSpaceOnUse">
            <Circle cx={50.5} cy={49.8} r={20.2} fill="white" />
          </Mask>
          {Object.entries(petals).map(([seed, points]) => (
            <Mask key={seed} id={seed} x={0} y={0} width={100} height={100} maskUnits="userSpaceOnUse" maskType="luminance">
              <Polygon points={points} fill="white" />
              <Circle cx={50.5} cy={49.8} r={28.5} fill="black" />
            </Mask>
          ))}
        </Defs>
        <Image href={logo} width={100} height={100} opacity={0.22} />
        {lit.map(seed => (
          <Image key={seed} href={logo} width={100} height={100} mask={`url(#${seed})`} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  emblem: { width: '84%', maxWidth: 240, aspectRatio: 1, alignSelf: 'center' },
});
