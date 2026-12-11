import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { plot } from '../lib/path';
import { EASE, RADIUS, useT } from '../lib/theme';

export const ease = Easing.bezier(...EASE);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export function rise(i = 0) {
  return FadeInDown.duration(560)
    .delay(60 + i * 70)
    .easing(ease);
}

// Android's SVG drops the alpha of rgba() stop colors, so it goes in stopOpacity.
function stop(rgba: string) {
  const [r, g, b, a = '1'] = rgba.replace(/[^\d.,]/g, '').split(',');
  return { stopColor: `rgb(${r},${g},${b})`, stopOpacity: Number(a) };
}

export function Backdrop() {
  const t = useT();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <Path d="M32 0H0V32" stroke={t.grid} strokeWidth="1" fill="none" />
          </Pattern>
          <RadialGradient id="g1" cx="85%" cy="0%" rx="70%" ry="35%">
            <Stop offset="0" {...stop(t.glow)} />
            <Stop offset="1" stopColor={stop(t.glow).stopColor} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="g2" cx="0%" cy="100%" rx="70%" ry="40%">
            <Stop offset="0" {...stop(t.glow2)} />
            <Stop offset="1" stopColor={stop(t.glow2).stopColor} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grid)" />
        <Rect width="100%" height="100%" fill="url(#g1)" />
        <Rect width="100%" height="100%" fill="url(#g2)" />
      </Svg>
    </View>
  );
}

export function Glass({ children, style, radius = RADIUS.card }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const t = useT();
  return (
    <View
      style={[
        { backgroundColor: t.surface, borderRadius: radius, borderWidth: 1, borderColor: t.border, borderTopColor: t.highlight, overflow: 'hidden' },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Press({
  children,
  onPress,
  style,
  scale = 0.97,
  haptic = true,
  disabled,
  label,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  scale?: number;
  haptic?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPressIn={() => s.set(withTiming(scale, { duration: 120, easing: ease }))}
      onPressOut={() => s.set(withTiming(1, { duration: 220, easing: ease }))}
      onPress={() => {
        if (haptic) Haptics.selectionAsync();
        onPress?.();
      }}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

export function LiveDot({ color, size = 6 }: { color: string; size?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
  }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - p.value), transform: [{ scale: 1 + p.value * 2 }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: color }, ring]} />
      <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

export function FlashText({ value, children, style }: { value: number; children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useT();
  const last = useRef(value);
  const dir = useSharedValue(0);
  const k = useSharedValue(0);
  useEffect(() => {
    if (value === last.current) return;
    dir.value = value > last.current ? 1 : -1;
    last.current = value;
    k.value = 1;
    k.value = withTiming(0, { duration: 900, easing: ease });
  }, [value, dir, k]);
  const base = (StyleSheet.flatten(style)?.color as string) ?? t.text;
  const anim = useAnimatedStyle(() => ({ color: interpolateColor(k.value, [0, 1], [base, dir.value > 0 ? t.up : t.down]) }));
  return <Animated.Text style={[style, anim]}>{children}</Animated.Text>;
}

export function Spark({
  values,
  color,
  width,
  height,
  pad = 4,
  draw = 0,
}: {
  values: number[];
  color: string;
  width: number;
  height: number;
  pad?: number;
  draw?: number;
}) {
  const p = plot(values, width, height, pad);
  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = 0;
    prog.value = withTiming(1, { duration: 1100, easing: ease });
  }, [draw, prog]);
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: p.length * (1 - prog.value) }));
  const areaProps = useAnimatedProps(() => ({ opacity: Math.max(0, (prog.value - 0.4) / 0.6) }));
  const id = `sp${color.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.28" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <AnimatedPath animatedProps={areaProps} d={p.area} fill={`url(#${id})`} />
      <AnimatedPath
        animatedProps={lineProps}
        d={p.line}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={[p.length, p.length]}
      />
    </Svg>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  height = 40,
  solid,
}: {
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  height?: number;
  solid?: boolean;
}) {
  const t = useT();
  const [w, setW] = useState(0);
  const idx = Math.max(
    0,
    options.findIndex(([k]) => k === value),
  );
  const x = useSharedValue(0);
  const cell = w ? (w - 8) / options.length : 0;
  useEffect(() => {
    x.value = withTiming(idx * cell, { duration: 340, easing: ease });
  }, [idx, cell, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', padding: 4, borderRadius: RADIUS.control, backgroundColor: t.sunken, borderWidth: 1, borderColor: t.border }}
    >
      {w > 0 && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 4,
              left: 4,
              bottom: 4,
              width: cell,
              borderRadius: RADIUS.inner,
              backgroundColor: solid ? t.accent : t.highlight,
              borderWidth: solid ? 0 : 1,
              borderColor: t.border,
              shadowColor: t.accent,
              shadowOpacity: solid ? 0.35 : 0,
              shadowRadius: 12,
              elevation: solid ? 4 : 0,
            },
            ind,
          ]}
        />
      )}
      {options.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) Haptics.selectionAsync();
              onChange(k);
            }}
            style={{ flex: 1, height, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: height >= 40 ? 14 : 12, fontWeight: '600', color: on ? (solid ? t.onAccent : t.text) : t.muted }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  const t = useT();
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    k.value = withTiming(on ? 1 : 0, { duration: 300, easing: ease });
  }, [on, k]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(k.value, [0, 1], [t.sunken, t.accent]) }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: k.value * 20 }],
    backgroundColor: interpolateColor(k.value, [0, 1], [t.muted, t.onAccent]),
  }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      hitSlop={8}
      onPress={() => {
        Haptics.selectionAsync();
        onChange();
      }}
    >
      <Animated.View style={[{ width: 48, height: 28, borderRadius: 14, padding: 3, borderWidth: 1, borderColor: t.border }, track]}>
        <Animated.View style={[{ width: 20, height: 20, borderRadius: 10 }, knob]} />
      </Animated.View>
    </Pressable>
  );
}

export function Pill({ text, color, bg, style }: { text: string; color: string; bg: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 }, style]}>
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

const ICONS = {
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66 M20 4v5h-5',
  back: 'M15 18l-6-6 6-6',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.94 1.94 0 0 0 3.4 0',
  plus: 'M12 5v14 M5 12h14',
  close: 'M18 6L6 18 M6 6l12 12',
  trend: 'M3 17l6-6 4 4 8-8 M15 7h6v6',
  check: 'M20 6L9 17l-5-5',
  trash: 'M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  tag: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01',
  code: 'M16 18l6-6-6-6 M8 6l-6 6 6 6',
  external: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3',
  alert: 'M12 9v4 M12 17h.01 M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
  database: 'M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3z M21 12c0 1.66-4 3-9 3s-9-1.34-9-3 M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5',
  heart: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z',
  cup: 'M17 8h1a4 4 0 0 1 0 8h-1 M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z M6 2v2 M10 2v2 M14 2v2',
  sparkle: 'M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  scale: 'M12 3v18 M5 21h14 M3 7h18 M6 7l-3 7a3 3 0 0 0 6 0z M18 7l-3 7a3 3 0 0 0 6 0z',
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color, width = 2 }: { name: IconName; size?: number; color: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={ICONS[name]} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Spinning({ spinning, children }: { spinning: boolean; children: ReactNode }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (spinning) r.value = withRepeat(withTiming(r.value + 360, { duration: 800, easing: Easing.inOut(Easing.cubic) }), -1, false);
    else r.value = withTiming(Math.ceil(r.value / 360) * 360, { duration: 400, easing: ease });
  }, [spinning, r]);
  const anim = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function PrimaryButton({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  const t = useT();
  const s = useSharedValue(-1);
  const [w, setW] = useState(0);
  useEffect(() => {
    s.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [s]);
  const sheen = useAnimatedStyle(() => ({ transform: [{ translateX: s.value > 0.2 ? ((s.value - 0.2) / 0.8) * w * 1.6 - w * 0.4 : -w }] }));
  return (
    <Press
      onPress={onPress}
      label={label}
      style={{ borderRadius: RADIUS.tile, shadowColor: t.accent, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}
    >
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{
          height: 48,
          borderRadius: RADIUS.tile,
          backgroundColor: t.accent,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          overflow: 'hidden',
        }}
      >
        {icon && <Icon name={icon} size={18} color={t.onAccent} width={2.2} />}
        <Text style={{ color: t.onAccent, fontSize: 16, fontWeight: '600' }}>{label}</Text>
        {w > 0 && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: w * 0.35 }, sheen]}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                  <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.4" />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#sheen)" />
            </Svg>
          </Animated.View>
        )}
      </View>
    </Press>
  );
}
