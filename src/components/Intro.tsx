import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { A_PATH, GOLD_STOPS, TREND_PATH } from './Mark';
import { ease } from './ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const A_LEN = 2 * Math.hypot(136, 320);
const TREND_LEN = Math.hypot(46, 38) + Math.hypot(36, 24) + Math.hypot(92, 92);

// Plays once over the native splash: the A draws, the trend line rises through it, then everything fades up into the app.
export function Intro() {
  const [done, setDone] = useState(false);
  const a = useSharedValue(0);
  const trend = useSharedValue(0);
  const out = useSharedValue(0);
  useEffect(() => {
    a.set(withTiming(1, { duration: 650, easing: ease }));
    trend.set(withDelay(450, withTiming(1, { duration: 550, easing: ease })));
    out.set(
      withDelay(
        1250,
        withTiming(1, { duration: 420, easing: ease }, (f) => f && runOnJS(setDone)(true)),
      ),
    );
  }, [a, trend, out]);
  const aProps = useAnimatedProps(() => ({ strokeDashoffset: A_LEN * (1 - a.value) }));
  const tProps = useAnimatedProps(() => ({ strokeDashoffset: TREND_LEN * (1 - trend.value) }));
  const dot = useAnimatedProps(() => ({ r: 22 * trend.value }));
  const wrap = useAnimatedStyle(() => ({ opacity: 1 - out.value }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: 1 + out.value * 0.08 }, { translateY: -out.value * 12 }] }));
  const word = useAnimatedStyle(() => ({ opacity: trend.value, transform: [{ translateY: (1 - trend.value) * 8 }] }));
  if (done) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: '#070B16', alignItems: 'center', justifyContent: 'center', gap: 20 }, wrap]}
    >
      <Animated.View style={mark}>
        <Svg width={132} height={132} viewBox="0 0 512 512">
          <Defs>
            <LinearGradient id="ig" x1="0.15" y1="0" x2="0.85" y2="1">
              {GOLD_STOPS.map(([o, c]) => (
                <Stop key={o} offset={o} stopColor={c} />
              ))}
            </LinearGradient>
          </Defs>
          <AnimatedPath
            animatedProps={aProps}
            d={A_PATH}
            fill="none"
            stroke="url(#ig)"
            strokeWidth={56}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[A_LEN, A_LEN]}
          />
          <AnimatedPath
            animatedProps={tProps}
            d={TREND_PATH}
            fill="none"
            stroke="#FFF1CC"
            strokeWidth={26}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[TREND_LEN, TREND_LEN]}
          />
          <AnimatedCircle animatedProps={dot} cx={364} cy={212} fill="#FFF1CC" />
        </Svg>
      </Animated.View>
      <Animated.View style={word}>
        <Text style={{ color: '#E5C07B', fontSize: 14, fontWeight: '600', letterSpacing: 8, marginLeft: 8 }}>AURUM</Text>
      </Animated.View>
    </Animated.View>
  );
}
