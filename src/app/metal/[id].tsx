import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chart } from '../../components/Chart';
import { FlashText, Glass, Icon, Pill, PrimaryButton, Press, rise, Segmented, Backdrop } from '../../components/ui';
import { useMarket } from '../../lib/market';
import { changePct, inr, KARAT, META, METALS, PURITIES, type MetalId, type Purity } from '../../lib/price';
import { chart, quote, type Range } from '../../lib/quotes';
import { FONT, RADIUS, SPACE, TYPE, useT } from '../../lib/theme';

const time = (ts: number) => new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const day = (ts: number) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

function Stat({ k, v, dim }: { k: string; v: string; dim?: boolean }) {
  const t = useT();
  return (
    <Glass radius={RADIUS.tile} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 16, gap: 4 }}>
      <Text style={[TYPE.caption, { color: t.muted }]}>{k}</Text>
      <Text style={{ color: dim ? t.faint : t.text, fontFamily: FONT.num, fontSize: 16 }}>{v}</Text>
    </Glass>
  );
}

export default function MetalDetail() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const metal: MetalId = METALS.includes(id as MetalId) ? (id as MetalId) : 'gold';
  const snap = useMarket((s) => s.snap);
  const [purity, setPurity] = useState<Purity>('999');
  const [range, setRange] = useState<Range>('1D');
  const [gst, setGst] = useState(false);

  if (!snap) {
    return (
      <View style={{ flex: 1 }}>
        <Backdrop />
      </View>
    );
  }

  const p = metal === 'gold' ? purity : '999';
  const q = quote(snap, metal, p, gst);
  const s = chart(snap, metal, range, p, gst);
  const first = range === '1D' ? q.price / (1 + q.change / 100) : s.v[0];
  const ch = range === '1D' ? q.change : changePct(q.price, first);
  const up = ch >= 0;
  const color = up ? t.up : t.down;
  const min = Math.min(...s.v);
  const max = Math.max(...s.v);
  const n = s.t.length;
  const fmt = range === '1D' ? time : day;
  const per10 = metal === 'silver' ? q.price / 100 : q.price * 10;
  const pmOut = snap.ibja.session === 'PM';

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: SPACE.gutter, paddingBottom: insets.bottom + 24, gap: SPACE.gap }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press onPress={() => router.back()} label="Back">
            <Glass radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="back" color={t.text} />
            </Glass>
          </Press>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[TYPE.subtitle, { color: t.text }]}>{META[metal].name}</Text>
            <Text style={[TYPE.caption, { color: t.muted }]}>
              {metal === 'gold' ? KARAT[p] : '999'} · {META[metal].unit}
              {gst ? ' · incl. GST' : ''}
            </Text>
          </View>
          <Press onPress={() => setGst(!gst)} label={gst ? 'Show price without GST' : 'Show price with GST'}>
            <Glass
              radius={22}
              style={{ height: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderColor: gst ? t.accent : t.border }}
            >
              <Text style={{ color: gst ? t.accent : t.muted, fontSize: 12, fontWeight: '600' }}>GST</Text>
            </Glass>
          </Press>
        </View>

        {metal === 'gold' && (
          <Animated.View entering={rise(0)}>
            <Segmented solid options={PURITIES.map((x) => [x, KARAT[x]] as [Purity, string])} value={purity} onChange={setPurity} />
          </Animated.View>
        )}

        <Animated.View entering={rise(1)} style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
          <FlashText value={Math.round(q.price)} style={[TYPE.display, { color: t.text, lineHeight: 50 }]}>
            {inr(q.price)}
          </FlashText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pill text={`${up ? '▲' : '▼'} ${inr(Math.abs(q.price - first))} · ${Math.abs(ch).toFixed(2)}%`} color={color} bg={up ? t.upSoft : t.downSoft} />
            <Text style={[TYPE.label, { color: t.muted }]}>{range === '1D' ? 'today' : range === '1M' ? 'past month' : 'past 3 months'}</Text>
          </View>
          <Text style={[TYPE.label, { color: t.sub }]}>{gst ? `Without GST ${inr(q.price / 1.03)}` : `With 3% GST ${inr(q.price * 1.03)}`}</Text>
        </Animated.View>

        <Animated.View entering={rise(2)}>
          <Glass style={{ padding: SPACE.card, gap: 12 }}>
            <Segmented
              height={36}
              options={[
                ['1D', '1D'],
                ['1M', '1M'],
                ['3M', '3M'],
              ]}
              value={range}
              onChange={setRange}
            />
            <Chart
              values={s.v}
              times={s.t}
              color={color}
              refValue={range === '1D' ? first : undefined}
              drawKey={`${metal}${p}${range}${gst}`}
              format={inr}
              labelOf={(ts) => (ts === snap.at ? 'Now' : fmt(ts))}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {n > 1 ? (
                [s.t[0], s.t[Math.floor(n / 3)], s.t[Math.floor((2 * n) / 3)]].map((ts, i) => (
                  <Text key={i} style={[TYPE.caption, { color: t.faint }]}>
                    {fmt(ts)}
                  </Text>
                ))
              ) : (
                <Text style={[TYPE.caption, { color: t.faint }]}>Collecting today&apos;s prices…</Text>
              )}
              <Text style={[TYPE.caption, { color: t.faint }]}>Now</Text>
            </View>
          </Glass>
        </Animated.View>

        <Animated.View entering={rise(3)} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat k={`IBJA ${pmOut ? 'evening' : 'morning'} rate`} v={inr(q.ibja)} />
            <Stat k={pmOut ? 'Next IBJA rate' : 'IBJA evening'} v={pmOut ? 'Tomorrow' : 'Awaited'} dim />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat k={range === '1D' ? 'Day range' : 'Range'} v={`${inr(min)} – ${inr(max)}`} />
            <Stat k="Per 10 g" v={inr(per10)} />
          </View>
        </Animated.View>

        <Animated.View entering={rise(4)}>
          <PrimaryButton
            label="Set price alert"
            icon="bell"
            onPress={() => router.push({ pathname: '/alert', params: { metal, purity: p, gst: gst ? '1' : '' } })}
          />
        </Animated.View>
        <Text style={[TYPE.caption, { color: t.faint, textAlign: 'center' }]}>Live price follows the world market, adjusted to the IBJA rate</Text>
      </ScrollView>
    </View>
  );
}
