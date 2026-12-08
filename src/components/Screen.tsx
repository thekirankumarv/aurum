import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACE, TYPE, useT } from '../lib/theme';
import { Backdrop, rise } from './ui';

export const TAB_BAR = 80;

export function Screen({ children, tabs }: { children: ReactNode; tabs?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingHorizontal: SPACE.gutter,
          paddingBottom: (tabs ? TAB_BAR + insets.bottom : insets.bottom) + 24,
          gap: SPACE.gap,
        }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Heading({ title, right }: { title: string; right?: ReactNode }) {
  const t = useT();
  return (
    <Animated.View entering={rise(0)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[TYPE.overline, { color: t.accent }]}>AURUM</Text>
        <Text style={[TYPE.headline, { color: t.text }]}>{title}</Text>
      </View>
      {right}
    </Animated.View>
  );
}
