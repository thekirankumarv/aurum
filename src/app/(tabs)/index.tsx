import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Heading, Screen } from '../../components/Screen';
import { StatusPill } from '../../components/Status';
import { FlashText, Glass, Icon, Press, rise, Spark, Spinning } from '../../components/ui';
import { refresh, useMarket } from '../../lib/market';
import { inr, META, METALS, pct, type MetalId } from '../../lib/price';
import { chart, quote, type Snapshot } from '../../lib/quotes';
import { FONT, RADIUS, SPACE, TYPE, useT } from '../../lib/theme';

function MetalCard({ snap, metal, i }: { snap: Snapshot; metal: MetalId; i: number }) {
  const t = useT();
  const { width } = useWindowDimensions();
  const q = quote(snap, metal);
  const series = chart(snap, metal, '1D');
  const color = q.change >= 0 ? t.up : t.down;
  const tone = t.metal[metal];
  return (
    <Animated.View entering={rise(2 + i)}>
      <Press onPress={() => router.push(`/metal/${metal}`)} scale={0.98} label={`${META[metal].name} details`}>
        <Glass style={{ padding: SPACE.card, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: RADIUS.control,
                backgroundColor: tone + '1F',
                borderWidth: 1,
                borderColor: tone + '40',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: tone, fontFamily: FONT.numBold, fontSize: 14 }}>{META[metal].symbol}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[TYPE.subtitle, { color: t.text }]}>{META[metal].name}</Text>
              <Text style={[TYPE.label, { color: t.muted }]}>
                {metal === 'gold' ? '24K' : '999'} · {META[metal].unit}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <FlashText value={Math.round(q.price)} style={[TYPE.title, { color: t.text }]}>
                {inr(q.price)}
              </FlashText>
              <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{pct(q.change)}</Text>
            </View>
          </View>
          <Spark values={series.v} color={color} width={width - SPACE.gutter * 2 - SPACE.card * 2 - 2} height={44} />
        </Glass>
      </Press>
    </Animated.View>
  );
}

function Skeleton({ i }: { i: number }) {
  const t = useT();
  return (
    <Animated.View entering={rise(2 + i)}>
      <Glass style={{ height: 126, padding: SPACE.card, gap: 12 }}>
        <View style={{ width: 120, height: 14, borderRadius: 7, backgroundColor: t.sunken }} />
        <View style={{ width: 80, height: 10, borderRadius: 5, backgroundColor: t.sunken }} />
      </Glass>
    </Animated.View>
  );
}

export default function Markets() {
  const t = useT();
  const { snap, refreshing } = useMarket();
  return (
    <Screen tabs>
      <Heading
        title="Markets"
        right={
          <Press onPress={() => refresh(true)} label="Refresh rates">
            <Glass radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Spinning spinning={refreshing}>
                <Icon name="refresh" size={18} color={t.accent} width={2.2} />
              </Spinning>
            </Glass>
          </Press>
        }
      />
      <StatusPill />
      {METALS.map((m, i) => (snap ? <MetalCard key={m} snap={snap} metal={m} i={i} /> : <Skeleton key={m} i={i} />))}
      <Animated.Text entering={rise(6)} style={[TYPE.caption, { color: t.faint, textAlign: 'center' }]}>
        Excl. 3% GST · IBJA-adjusted live rates · change since yesterday&apos;s close
      </Animated.Text>
    </Screen>
  );
}
