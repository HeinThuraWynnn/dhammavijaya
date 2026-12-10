import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

function SvgIcon({ size = 20, color = '#302A24', children }: IconProps & { children: ReactNode }) {
  return (
    <Svg
      accessible={false}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export function IconToday(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M7 3v4m10-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    </SvgIcon>
  );
}

export function IconMeditation(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3.5 2" />
    </SvgIcon>
  );
}

export function IconLotus(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Path d="M12 3c2.5 3 3.5 6 3.5 9.5S14 18.5 12 20c-2-1.5-3.5-4-3.5-7.5S9.5 6 12 3Z" />
      <Path d="M8.5 13.5C6 12 4 9.5 3.5 6.5c3 .5 5.2 2.2 6.2 4.5" />
      <Path d="M15.5 13.5C18 12 20 9.5 20.5 6.5c-3 .5-5.2 2.2-6.2 4.5" />
      <Path d="M4.5 17.5c2.2.8 4.6.6 7.5-.5 2.9 1.1 5.3 1.3 7.5.5" />
    </SvgIcon>
  );
}

export function IconAccount(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <Circle cx={12} cy={8.5} r={3.5} />
      <Path d="M5 19.5c1.6-3.1 4.2-4.5 7-4.5s5.4 1.4 7 4.5" />
    </SvgIcon>
  );
}

export function IconTalks(props: IconProps) {
  return <SvgIcon {...props}><Circle cx={12} cy={12} r={9} /><Path d="m10 8 6 4-6 4Z" /></SvgIcon>;
}

export function IconBooks(props: IconProps) {
  return <SvgIcon {...props}><Path d="M12 6c-2-1.8-5-2-8-1v13c3-1 6-.8 8 1m0-13c2-1.8 5-2 8-1v13c-3-1-6-.8-8 1m0-13v13" /></SvgIcon>;
}

export function IconJournal(props: IconProps) {
  return <SvgIcon {...props}><Path d="M6 3h12v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M5 17h13M9 7h5M9 10h4" /></SvgIcon>;
}
