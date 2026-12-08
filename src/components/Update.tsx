import { useEffect } from 'react';
import { Alert, Linking, Modal, ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { RELEASES_PAGE } from '../lib/release';
import { RADIUS, SPACE, TYPE, useT } from '../lib/theme';
import { CURRENT, checkForUpdate, installUpdate, later, openUpdate, useUpdate } from '../lib/update';
import { Mark } from './Mark';
import { ease, Glass, Icon, PrimaryButton, Press, Spinning, type IconName } from './ui';

const mb = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

const install = () =>
  installUpdate().catch((e) =>
    Alert.alert(
      'Update failed',
      e instanceof Error && /damaged|Android app/.test(e.message) ? e.message : 'Couldn’t download the update. Check your internet connection and try again.',
    ),
  );

function checkedAgo(t?: number) {
  if (!t) return 'not checked yet';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'checked just now';
  if (m < 60) return `checked ${m} min ago`;
  if (m < 1440) return `checked ${Math.round(m / 60)} h ago`;
  return `checked ${Math.round(m / 1440)} d ago`;
}

function Progress({ value }: { value: number }) {
  const t = useT();
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withTiming(value, { duration: 240, easing: ease }));
  }, [value, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.round(w.value * 100)}%` }));
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: t.sunken, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: t.accent }, fill]} />
    </View>
  );
}

export function UpdateHost() {
  const t = useT();
  const { latest, popup, progress } = useUpdate();
  if (!latest || !popup) return null;
  const busy = progress !== undefined;
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={later}>
      <View style={{ flex: 1, backgroundColor: t.scrim, justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: t.surfaceSolid, borderRadius: RADIUS.sheet, borderWidth: 1, borderColor: t.border, padding: 24, gap: 16 }}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: '#070B16', alignItems: 'center', justifyContent: 'center' }}>
              <Mark size={44} />
            </View>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>Update available</Text>
            <Text style={[TYPE.body, { color: t.muted }]}>
              v{CURRENT} → <Text style={{ color: t.accent, fontWeight: '700' }}>v{latest.version}</Text>
            </Text>
          </View>
          {latest.notes.length > 0 && (
            <View style={{ backgroundColor: t.sunken, borderRadius: RADIUS.tile, padding: 16, gap: 8 }}>
              <Text style={[TYPE.label, { color: t.muted }]}>What’s new</Text>
              <ScrollView style={{ maxHeight: 200 }} contentContainerStyle={{ gap: 8 }}>
                {latest.notes.map((n, i) => (
                  <Text key={i} style={[TYPE.body, { color: t.sub, lineHeight: 20 }]}>
                    • {n}
                  </Text>
                ))}
              </ScrollView>
            </View>
          )}
          {busy ? (
            <View style={{ gap: 8 }}>
              <Progress value={progress} />
              <Text style={[TYPE.label, { color: t.muted, textAlign: 'center' }]}>
                Downloading… {Math.round(progress * 100)}% of {mb(latest.size)}
              </Text>
            </View>
          ) : (
            <Text style={[TYPE.label, { color: t.muted, textAlign: 'center' }]}>{latest.size ? `${mb(latest.size)} · ` : ''}Your alerts and settings stay</Text>
          )}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Press onPress={later} label={busy ? 'Hide' : 'Later'} style={{ flex: 1 }}>
              <View style={{ height: 48, borderRadius: RADIUS.tile, alignItems: 'center', justifyContent: 'center', backgroundColor: t.sunken }}>
                <Text style={{ color: t.sub, fontSize: 16, fontWeight: '600' }}>{busy ? 'Hide' : 'Later'}</Text>
              </View>
            </Press>
            <View style={{ flex: 1.5, opacity: busy ? 0.6 : 1 }} pointerEvents={busy ? 'none' : 'auto'}>
              <PrimaryButton label={busy ? 'Downloading…' : 'Update now'} icon={busy ? undefined : 'download'} onPress={install} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function SettingRow({
  icon,
  title,
  sub,
  onPress,
  right,
  tone,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  tone?: string;
}) {
  const t = useT();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SPACE.card, paddingVertical: 14, minHeight: 64 }}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: RADIUS.control,
          backgroundColor: (tone ?? t.accent) + '1F',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={18} color={tone ?? t.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[TYPE.body, { color: t.text, fontWeight: '600' }]}>{title}</Text>
        {!!sub && <Text style={[TYPE.label, { color: t.muted }]}>{sub}</Text>}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Press onPress={onPress} label={title} scale={0.98}>
      {body}
    </Press>
  ) : (
    body
  );
}

export function Divider() {
  const t = useT();
  return <View style={{ height: 1, backgroundColor: t.border, marginLeft: SPACE.card + 48 }} />;
}

export function UpdateCard() {
  const t = useT();
  const { latest, checking, checkedAt, error, progress } = useUpdate();
  const busy = progress !== undefined;
  return (
    <Glass>
      {latest ? (
        <SettingRow
          icon="download"
          title={`Update available · v${latest.version}`}
          sub={busy ? `Downloading… ${Math.round(progress * 100)}%` : `You have v${CURRENT} · tap to see what’s new`}
          onPress={openUpdate}
          right={
            <Press onPress={install} label="Update" disabled={busy}>
              <View
                style={{
                  height: 36,
                  paddingHorizontal: 16,
                  borderRadius: RADIUS.control,
                  backgroundColor: t.accent,
                  justifyContent: 'center',
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Text style={{ color: t.onAccent, fontWeight: '700', fontSize: 14 }}>{busy ? `${Math.round(progress * 100)}%` : 'Update'}</Text>
              </View>
            </Press>
          }
        />
      ) : (
        <SettingRow
          icon={error ? 'alert' : 'check'}
          tone={error ? t.warn : t.up}
          title={checking ? 'Checking for updates…' : error ? 'Couldn’t check for updates' : 'You’re up to date'}
          sub={error ?? `Aurum v${CURRENT} · ${checkedAgo(checkedAt)}`}
          onPress={() => checkForUpdate(true)}
          right={
            checking ? (
              <Spinning spinning>
                <Icon name="refresh" size={18} color={t.accent} />
              </Spinning>
            ) : (
              <Text style={{ color: t.accent, fontWeight: '700', fontSize: 14 }}>Check now</Text>
            )
          }
        />
      )}
      {busy && (
        <View style={{ paddingHorizontal: SPACE.card, paddingBottom: 12 }}>
          <Progress value={progress} />
        </View>
      )}
      <Divider />
      <SettingRow
        icon="tag"
        tone={t.sub}
        title="All releases"
        sub="Past versions and release notes on GitHub"
        onPress={() => Linking.openURL(RELEASES_PAGE)}
        right={<Icon name="external" size={18} color={t.faint} />}
      />
    </Glass>
  );
}
