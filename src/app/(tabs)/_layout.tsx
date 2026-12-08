import { router, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { ease, Icon, type IconName } from '../../components/ui';
import { RADIUS, useT } from '../../lib/theme';

const TABS: Record<string, [string, IconName]> = { index: ['Markets', 'trend'], alerts: ['Alerts', 'bell'], settings: ['Settings', 'settings'] };

type BarProps = { state: { index: number; routes: { key: string; name: string }[] } };

function Bar({ state }: BarProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const cell = w / state.routes.length;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(state.index * cell, { duration: 360, easing: ease });
  }, [state.index, cell, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: insets.bottom,
        paddingHorizontal: 16,
        backgroundColor: t.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: t.border,
        borderTopColor: t.highlight,
      }}
    >
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 80, flexDirection: 'row', alignItems: 'center' }}>
        {w > 0 && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 14, left: 0, width: cell, alignItems: 'center' }, ind]}>
            <View style={{ width: 96, height: 52, borderRadius: RADIUS.tile, backgroundColor: t.accentSoft, borderWidth: 1, borderColor: t.border }} />
          </Animated.View>
        )}
        {state.routes.map((r, i) => {
          const [label, icon] = TABS[r.name] ?? [r.name, 'trend'];
          const on = state.index === i;
          const c = on ? t.accent : t.muted;
          return (
            <Pressable
              key={r.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (!on) Haptics.selectionAsync();
                router.navigate(r.name === 'index' ? '/' : `/${r.name}`);
              }}
              style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <Icon name={icon} size={22} color={c} />
              <Text style={{ color: c, fontSize: 11, fontWeight: '600' }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, animation: 'fade' }}
      tabBar={(p) => <Bar {...(p as unknown as BarProps)} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
