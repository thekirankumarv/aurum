import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { nearest, plot, yFor } from '../lib/path';
import { FONT, RADIUS, useT } from '../lib/theme';
import { ease, LiveDot } from './ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PAD = 16;

export function Chart({
  values,
  times,
  color,
  refValue,
  height = 190,
  drawKey,
  format,
  labelOf,
}: {
  values: number[];
  times: number[];
  color: string;
  refValue?: number;
  height?: number;
  drawKey: string;
  format: (v: number) => string;
  labelOf: (t: number) => string;
}) {
  const t = useT();
  const [w, setW] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const p = plot(values, w, height, PAD);
  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = 0;
    prog.value = withTiming(1, { duration: 1100, easing: ease });
  }, [drawKey, prog]);
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: p.length * (1 - prog.value) }));
  const fadeProps = useAnimatedProps(() => ({ opacity: Math.max(0, (prog.value - 0.4) / 0.6) }));

  const n = values.length;
  const move = (x: number) => {
    if (!w || n < 2) return;
    const i = nearest(n, x / w);
    setScrub((prev) => {
      if (prev !== i) Haptics.selectionAsync();
      return i;
    });
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-10, 10])
    .runOnJS(true)
    .onStart((e) => move(e.x))
    .onUpdate((e) => move(e.x))
    .onFinalize(() => setScrub(null));

  const refY = refValue !== undefined && w ? yFor(p, refValue, height, PAD) : null;
  const sx = scrub !== null ? p.xs[scrub] : 0;
  const tipLeft = Math.min(Math.max(sx - 60, 0), Math.max(w - 120, 0));

  return (
    <GestureDetector gesture={pan}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
        {w > 0 && (
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id="cfill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity="0.32" />
                <Stop offset="1" stopColor={color} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <Line key={f} x1={0} x2={w} y1={height * f} y2={height * f} stroke={t.grid} strokeWidth={1} />
            ))}
            {refY !== null && <Line x1={0} x2={w} y1={refY} y2={refY} stroke={t.accent} strokeOpacity={0.5} strokeDasharray="3 4" />}
            <AnimatedPath animatedProps={fadeProps} d={p.area} fill="url(#cfill)" />
            <AnimatedPath
              animatedProps={fadeProps}
              d={p.line}
              stroke={color}
              strokeOpacity={0.18}
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <AnimatedPath
              animatedProps={lineProps}
              d={p.line}
              stroke={color}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[p.length, p.length]}
            />
            {scrub !== null && <Line x1={sx} x2={sx} y1={0} y2={height} stroke={t.sub} strokeOpacity={0.35} strokeWidth={1} />}
          </Svg>
        )}
        {w > 0 && n > 0 && scrub === null && (
          <View style={{ position: 'absolute', left: w - 5, top: p.ys[n - 1] - 5 }} pointerEvents="none">
            <LiveDot color={color} size={10} />
          </View>
        )}
        {scrub !== null && (
          <>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: sx - 6,
                top: p.ys[scrub] - 6,
                width: 12,
                height: 12,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: color,
                backgroundColor: t.bg,
                shadowColor: color,
                shadowOpacity: 0.8,
                shadowRadius: 8,
                elevation: 4,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -8,
                left: tipLeft,
                width: 120,
                alignItems: 'center',
                paddingVertical: 6,
                borderRadius: RADIUS.inner + 2,
                backgroundColor: t.surfaceSolid,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ color: t.text, fontFamily: FONT.num, fontSize: 14 }}>{format(values[scrub])}</Text>
              <Text style={{ color: t.muted, fontSize: 11 }}>{labelOf(times[scrub])}</Text>
            </View>
          </>
        )}
      </View>
    </GestureDetector>
  );
}
