import { SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold, useFonts } from '@expo-google-fonts/space-grotesk';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Intro } from '../components/Intro';
import { UpdateHost } from '../components/Update';
import { checkAlerts, pullFiredFromNative } from '../lib/alertStore';
import { onSnapshot, refresh } from '../lib/market';
import { METALS } from '../lib/price';
import { dayChange } from '../lib/quotes';
import { native } from '../lib/native';
import { useT } from '../lib/theme';
import { checkForUpdate } from '../lib/update';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

const SPOT_EVERY = 15000;

onSnapshot((snap) => {
  checkAlerts(snap);
  native?.setSnapshot(
    JSON.stringify({
      at: snap.at,
      ibjaAt: snap.ibjaAt,
      spot: snap.spot,
      cal: snap.cal,
      dayChange: Object.fromEntries(METALS.map((m) => [m, dayChange(snap, m) ?? null])),
      ibja: { session: snap.ibja.session, gold: snap.ibja.gold, silver: snap.ibja.silver, platinum: snap.ibja.platinum },
    }),
  );
});

export default function Root() {
  const t = useT();
  const [fonts] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold });

  useEffect(() => {
    if (fonts) SplashScreen.hideAsync();
  }, [fonts]);

  useEffect(() => {
    pullFiredFromNative();
    refresh(true);
    checkForUpdate();
    let timer = setInterval(() => refresh(), SPOT_EVERY);
    const sub = AppState.addEventListener('change', (s) => {
      clearInterval(timer);
      if (s === 'active') {
        pullFiredFromNative();
        refresh();
        timer = setInterval(() => refresh(), SPOT_EVERY);
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.bg);
  }, [t]);

  if (!fonts) return null;
  const base = t.dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: t.bg, card: t.bg, primary: t.accent, text: t.text, border: t.border } };
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <ThemeProvider value={theme}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="metal/[id]" />
          <Stack.Screen name="support" />
          <Stack.Screen name="alert" options={{ presentation: 'transparentModal', animation: 'none' }} />
        </Stack>
        <UpdateHost />
        <Intro />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
