import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Heading, Screen } from '../../components/Screen';
import { ago, useNow } from '../../components/Status';
import { ease, Glass, Icon, Press, rise, Toggle } from '../../components/ui';
import { closeness, type Alert } from '../../lib/alerts';
import { alertPrice, alertTitle, removeAlert, toggleAlert, useAlerts } from '../../lib/alertStore';
import { useMarket } from '../../lib/market';
import { inr, META } from '../../lib/price';
import { FONT, RADIUS, SPACE, TYPE, useT } from '../../lib/theme';

function Bar({ value, color }: { value: number; color: string }) {
  const t = useT();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(value, { duration: 800, easing: ease });
  }, [value, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(4, w.value * 100)}%` }));
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: t.sunken, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: color, shadowColor: color, shadowOpacity: 0.8, shadowRadius: 6 }, fill]} />
    </View>
  );
}

function AlertCard({ a, i }: { a: Alert; i: number }) {
  const t = useT();
  const now = useNow();
  const snap = useMarket((s) => s.snap);
  const price = snap ? alertPrice(snap, a) : 0;
  const tone = t.metal[a.metal];
  const gap = Math.abs(price - a.target);
  const status = a.firedAt ? `Triggered ${ago(a.firedAt, now)}` : !a.on ? 'Paused' : price ? `${inr(gap)} to go` : '';
  return (
    <Animated.View entering={rise(2 + i)} layout={LinearTransition.duration(300).easing(ease)}>
      <Glass style={{ padding: SPACE.card, gap: 12, opacity: a.on ? 1 : 0.6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: RADIUS.control, backgroundColor: tone + '1F', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: tone, fontFamily: FONT.numBold, fontSize: 14 }}>{META[a.metal].symbol}</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[TYPE.subtitle, { color: t.text }]}>{alertTitle(a)}</Text>
            <Text style={[TYPE.label, { color: t.muted }]}>
              {a.cond === 'below' ? 'Price drop' : 'Price rise'} · {META[a.metal].unit}
              {a.gst ? ' · incl. GST' : ''}
            </Text>
          </View>
          <Toggle on={a.on} onChange={() => toggleAlert(a.id)} label={`${alertTitle(a)} alert`} />
        </View>
        <Bar value={a.on ? closeness(price, a.target) : 0} color={a.firedAt ? t.up : tone} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: FONT.numMedium, flex: 1 }}>{price ? `Now ${inr(price)}` : ' '}</Text>
          <Text style={{ color: a.firedAt ? t.up : t.muted, fontSize: 12, marginRight: 12 }}>{status}</Text>
          <Press onPress={() => removeAlert(a.id)} label="Delete alert" scale={0.9}>
            <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="trash" size={16} color={t.faint} />
            </View>
          </Press>
        </View>
      </Glass>
    </Animated.View>
  );
}

export default function Alerts() {
  const t = useT();
  const alerts = useAlerts((s) => s.alerts);
  return (
    <Screen tabs>
      <Heading
        title="Alerts"
        right={
          <Press onPress={() => router.push('/alert')} label="New alert">
            <View
              style={{
                height: 44,
                paddingHorizontal: 16,
                borderRadius: 22,
                backgroundColor: t.accent,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                shadowColor: t.accent,
                shadowOpacity: 0.35,
                shadowRadius: 14,
                elevation: 6,
              }}
            >
              <Icon name="plus" size={16} color={t.onAccent} width={2.4} />
              <Text style={{ color: t.onAccent, fontSize: 14, fontWeight: '600' }}>New</Text>
            </View>
          </Press>
        }
      />
      <Animated.Text entering={rise(1)} style={[TYPE.label, { color: t.muted }]}>
        Checked every 15 minutes, even when the app is closed
      </Animated.Text>
      {alerts.map((a, i) => (
        <AlertCard key={a.id} a={a} i={i} />
      ))}
      {!alerts.length && (
        <Animated.View entering={rise(2)}>
          <Glass style={{ padding: 24, alignItems: 'center', gap: 12 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bell" size={24} color={t.accent} />
            </View>
            <Text style={[TYPE.subtitle, { color: t.text }]}>No alerts yet</Text>
            <Text style={[TYPE.body, { color: t.muted, textAlign: 'center' }]}>Get a notification when gold, silver or platinum reaches your price.</Text>
          </Glass>
        </Animated.View>
      )}
    </Screen>
  );
}
