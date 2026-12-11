import { router } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Mark } from '../../components/Mark';
import { Heading, Screen } from '../../components/Screen';
import { Divider, SettingRow, UpdateCard } from '../../components/Update';
import { Glass, Icon, rise } from '../../components/ui';
import { REPO_PAGE } from '../../lib/release';
import { FONT, RADIUS, SPACE, TYPE, useT } from '../../lib/theme';
import { CURRENT } from '../../lib/update';

function Section({ title, i, children }: { title: string; i: number; children: React.ReactNode }) {
  const t = useT();
  return (
    <Animated.View entering={rise(i)} style={{ gap: 8 }}>
      <Text style={[TYPE.overline, { color: t.faint, fontSize: 11, letterSpacing: 1.2, marginLeft: 4 }]}>{title}</Text>
      {children}
    </Animated.View>
  );
}

export default function Settings() {
  const t = useT();
  return (
    <Screen tabs>
      <Heading title="Settings" />

      <Animated.View entering={rise(1)}>
        <Glass style={{ padding: SPACE.card, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: '#070B16',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <Mark size={44} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[TYPE.subtitle, { color: t.text, fontSize: 18 }]}>Aurum</Text>
            <Text style={[TYPE.label, { color: t.muted }]}>Live gold, silver and platinum rates</Text>
          </View>
          <View style={{ paddingHorizontal: 10, height: 28, borderRadius: RADIUS.pill, backgroundColor: t.accentSoft, justifyContent: 'center' }}>
            <Text style={{ color: t.accent, fontFamily: FONT.num, fontSize: 12 }}>v{CURRENT}</Text>
          </View>
        </Glass>
      </Animated.View>

      <Section title="UPDATES" i={2}>
        <UpdateCard />
      </Section>

      <Section title="ABOUT" i={3}>
        <Glass>
          <SettingRow icon="database" tone={t.sub} title="Where prices come from" sub="IBJA daily rates, Swissquote spot prices and Yahoo Finance USD/INR" />
          <Divider />
          <SettingRow
            icon="scale"
            tone={t.sub}
            title="How they're calculated"
            sub="World price × USD/INR, matched to the latest IBJA rate. Excludes 3% GST unless shown."
          />
          <Divider />
          <SettingRow
            icon="code"
            tone={t.sub}
            title="Source code"
            sub="Open source under the MIT License"
            onPress={() => Linking.openURL(REPO_PAGE)}
            right={<Icon name="external" size={18} color={t.faint} />}
          />
          <Divider />
          <SettingRow icon="heart" tone={t.down} title="Support the developer" sub="Buy me a coffee" onPress={() => router.push('/support')} />
        </Glass>
      </Section>

      <Animated.Text entering={rise(4)} style={[TYPE.caption, { color: t.faint, textAlign: 'center' }]}>
        Rates are indicative. Your jeweller&apos;s price may include making charges.
      </Animated.Text>
    </Screen>
  );
}
