import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export const A_PATH = 'M120 416 L256 96 L392 416';
export const TREND_PATH = 'M190 318 L236 280 L272 304 L364 212';
export const GOLD_STOPS: [string, string][] = [
  ['0', '#FBE7B0'],
  ['0.45', '#E5C07B'],
  ['1', '#B9862C'],
];

export function Mark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id="mark" x1="0.15" y1="0" x2="0.85" y2="1">
          {GOLD_STOPS.map(([o, c]) => (
            <Stop key={o} offset={o} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <Path d={A_PATH} fill="none" stroke="url(#mark)" strokeWidth={56} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={TREND_PATH} fill="none" stroke="#FFF1CC" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={364} cy={212} r={22} fill="#FFF1CC" />
    </Svg>
  );
}
