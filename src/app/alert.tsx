import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ease, Icon, Press, PrimaryButton, Segmented, Toggle } from '../components/ui';
import { stepTarget, type Condition } from '../lib/alerts';
import { addAlert } from '../lib/alertStore';
import { useMarket } from '../lib/market';
import { inr, KARAT, META, METALS, PURITIES, type MetalId, type Purity } from '../lib/price';
import { quote } from '../lib/quotes';
import { FONT, RADIUS, TYPE, useT } from '../lib/theme';

const STEPS = [1, 3, 5, 10];

export default function NewAlert() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ metal?: string; purity?: string; gst?: string }>();
  const snap = useMarket((s) => s.snap);
  const [metal, setMetal] = useState<MetalId>(METALS.includes(params.metal as MetalId) ? (params.metal as MetalId) : 'gold');
  const [purity, setPurity] = useState<Purity>(PURITIES.includes(params.purity as Purity) ? (params.purity as Purity) : '916');
  const [cond, setCond] = useState<Condition>('below');
  const [step, setStep] = useState(3);
  const [gst, setGst] = useState(!!params.gst);

  const k = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(1, { duration: 480, easing: ease });
  }, [k]);
  const close = () => {
    k.set(withTiming(0, { duration: 260, easing: ease }, (done) => done && runOnJS(router.back)()));
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  });
  const scrim = useAnimatedStyle(() => ({ opacity: k.value }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - k.value) * 640 }] }));

  const p = metal === 'gold' ? purity : '999';
  const price = snap ? quote(snap, metal, p, gst).price : 0;
  const target = stepTarget(price, cond, step);

  const create = async () => {
    if (!price) return;
    await addAlert({ metal, purity: p, cond, target, gst });
    close();
    setTimeout(() => router.navigate('/alerts'), 280);
  };

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View
        style={[
          {
            backgroundColor: t.surfaceSolid,
            borderTopLeftRadius: RADIUS.sheet,
            borderTopRightRadius: RADIUS.sheet,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: t.border,
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: insets.bottom + 24,
            gap: 16,
          },
          sheet,
        ]}
      >
        <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: t.border, alignSelf: 'center' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>New alert</Text>
            <Text style={[TYPE.label, { color: t.muted }]}>
              {META[metal].name} {metal === 'gold' ? KARAT[p] : '999'} · now {price ? inr(price) : '—'}
            </Text>
          </View>
          <Press onPress={close} label="Close" scale={0.9}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 }}>
              <Icon name="close" color={t.sub} />
            </View>
          </Press>
        </View>

        <Segmented options={METALS.map((m) => [m, META[m].name] as [MetalId, string])} value={metal} onChange={setMetal} />
        {metal === 'gold' && <Segmented solid options={PURITIES.map((x) => [x, KARAT[x]] as [Purity, string])} value={purity} onChange={setPurity} />}
        <Segmented
          options={[
            ['below', 'Falls below'],
            ['above', 'Rises above'],
          ]}
          value={cond}
          onChange={setCond}
        />

        <View
          style={{
            borderRadius: RADIUS.tile,
            padding: 16,
            gap: 8,
            backgroundColor: t.sunken,
            borderWidth: 1,
            borderColor: t.accent + '59',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Text style={{ color: t.text, fontFamily: FONT.num, fontSize: 28, letterSpacing: -0.6, flex: 1 }}>{price ? inr(target) : '—'}</Text>
            <Text style={[TYPE.label, { color: t.muted }]}>{META[metal].unit}</Text>
          </View>
          <Text style={[TYPE.label, { color: t.muted }]}>
            {step}% {cond === 'above' ? 'above' : 'below'} the current price
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {STEPS.map((v) => {
            const on = v === step;
            return (
              <Press key={v} onPress={() => setStep(v)} label={`${v} percent`}>
                <View
                  style={{
                    height: 40,
                    paddingHorizontal: 16,
                    borderRadius: RADIUS.pill,
                    justifyContent: 'center',
                    backgroundColor: on ? t.accentSoft : t.sunken,
                    borderWidth: 1,
                    borderColor: on ? t.accent + '66' : 'transparent',
                  }}
                >
                  <Text style={{ color: on ? t.accent : t.sub, fontSize: 14, fontWeight: '600' }}>
                    {cond === 'above' ? '+' : '−'}
                    {v}%
                  </Text>
                </View>
              </Press>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[TYPE.body, { color: t.text, fontWeight: '500' }]}>Compare with GST price</Text>
            <Text style={[TYPE.label, { color: t.muted }]}>Use the price you&apos;d actually pay</Text>
          </View>
          <Toggle on={gst} onChange={() => setGst(!gst)} label="Compare with GST price" />
        </View>

        <PrimaryButton label="Create alert" onPress={create} />
      </Animated.View>
    </View>
  );
}
