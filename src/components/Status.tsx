import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useMarket } from '../lib/market';
import { FONT, RADIUS, useT } from '../lib/theme';
import { LiveDot, rise } from './ui';

export function useNow(every = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

export function ago(at: number, now: number) {
  const m = Math.floor((now - at) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  return new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function StatusPill() {
  const t = useT();
  const now = useNow();
  const { snap, status } = useMarket();
  const stale = !!snap && now - snap.at > 30 * 60000;
  const [color, label, text] =
    status === 'offline'
      ? [t.warn, 'OFFLINE', snap ? `showing ${ago(snap.at, now)}` : 'check your connection']
      : !snap
        ? [t.muted, 'LOADING', 'fetching live rates']
        : stale
          ? [t.muted, 'PAUSED', `updated ${ago(snap.at, now)}`]
          : [t.up, 'LIVE', `updated ${ago(snap.at, now)}`];
  return (
    <Animated.View
      entering={rise(1)}
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 36,
        paddingHorizontal: 14,
        borderRadius: RADIUS.pill,
        backgroundColor: t.surface,
        borderWidth: 1,
        borderColor: t.border,
      }}
    >
      {color === t.up ? <LiveDot color={color} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />}
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: t.sub, fontSize: 12 }}>{text}</Text>
      {snap && (
        <>
          <Text style={{ color: t.faint, fontSize: 12 }}>|</Text>
          <Text style={{ color: t.sub, fontSize: 12 }}>
            USD/INR <Text style={{ color: t.text, fontFamily: FONT.num }}>{snap.spot.usdinr.toFixed(2)}</Text>
          </Text>
        </>
      )}
    </Animated.View>
  );
}
