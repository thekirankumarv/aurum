import { router } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Heading, Screen } from '../components/Screen';
import { Glass, Icon, Press, rise, type IconName } from '../components/ui';
import { RADIUS, SPACE, TYPE, useT } from '../lib/theme';

const COFFEE = 'https://buymeacoffee.com/thekirankumarv';
const COFFEE_YELLOW = '#FFDD00';

const PERKS: [IconName, string, string][] = [
  ['sparkle', 'Free, with no ads', 'No subscriptions, no locked features'],
  ['lock', 'Private by design', 'No account, nothing tracked'],
  ['trend', 'Always improving', 'New features and fixes keep coming'],
];

export default function Support() {
  const t = useT();
  return (
    <Screen>
      <Heading
        title="Support"
        right={
          <Press onPress={() => router.back()} label="Back" scale={0.9}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" color={t.sub} />
            </View>
          </Press>
        }
      />

      <Animated.View entering={rise(1)} style={{ alignItems: 'center', gap: 12, paddingTop: 8, paddingHorizontal: 8 }}>
        <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 26,
              backgroundColor: t.accent + '22',
              borderWidth: 1,
              borderColor: t.accent + '44',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="cup" size={34} color={t.accent} />
          </View>
        </View>
        <Text style={[TYPE.headline, { color: t.text, fontSize: 24 }]}>Enjoying Aurum?</Text>
        <Text style={[TYPE.body, { color: t.muted, textAlign: 'center', lineHeight: 21 }]}>
          Aurum is built and looked after by one developer. If it helps you track rates, a coffee keeps it going.
        </Text>
      </Animated.View>

      <Animated.View entering={rise(2)}>
        <Glass style={{ padding: SPACE.card, gap: 16 }}>
          {PERKS.map(([icon, title, sub]) => (
            <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View
                style={{ width: 38, height: 38, borderRadius: RADIUS.control, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name={icon} size={18} color={t.accent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[TYPE.subtitle, { color: t.text, fontSize: 15 }]}>{title}</Text>
                <Text style={[TYPE.label, { color: t.muted }]}>{sub}</Text>
              </View>
            </View>
          ))}
        </Glass>
      </Animated.View>

      <Animated.View entering={rise(3)} style={{ gap: 10 }}>
        <Press onPress={() => Linking.openURL(COFFEE)} label="Buy me a coffee">
          <View
            style={{
              height: 58,
              borderRadius: 18,
              backgroundColor: COFFEE_YELLOW,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <Icon name="cup" size={20} color="#0A0A0F" />
            <Text style={{ color: '#0A0A0F', fontSize: 17, fontWeight: '800' }}>Buy me a coffee</Text>
            <Icon name="external" size={16} color="#0A0A0F" />
          </View>
        </Press>
        <Text style={[TYPE.caption, { color: t.faint, textAlign: 'center' }]}>Opens buymeacoffee.com · pay securely by card</Text>
      </Animated.View>

      <Animated.Text entering={rise(4)} style={[TYPE.label, { color: t.muted, textAlign: 'center' }]}>
        Thank you for being here 💛
      </Animated.Text>
    </Screen>
  );
}
