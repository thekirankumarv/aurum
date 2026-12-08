import { PermissionsAndroid, Platform } from 'react-native';
import { create } from 'zustand';
import { due, fire, toggle, type Alert } from './alerts';
import { native } from './native';
import { readPrefs, writePrefs } from './prefs';
import { inr, KARAT, META } from './price';
import { quote, type Snapshot } from './quotes';

const FILE = 'aurum.alerts.json';

export const useAlerts = create<{ alerts: Alert[] }>(() => ({
  alerts: Array.isArray(readPrefs(FILE).alerts) ? (readPrefs(FILE).alerts as Alert[]) : [],
}));

function save(alerts: Alert[]) {
  writePrefs(FILE, { alerts });
  useAlerts.setState({ alerts });
  native?.setAlerts(JSON.stringify(alerts));
}

export async function addAlert(a: Omit<Alert, 'id' | 'on'>) {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(() => null);
  }
  save([{ ...a, id: String(Date.now()), on: true }, ...useAlerts.getState().alerts]);
}

export const toggleAlert = (id: string) => save(toggle(useAlerts.getState().alerts, id));
export const removeAlert = (id: string) => save(useAlerts.getState().alerts.filter((a) => a.id !== id));

export function alertTitle(a: Alert) {
  const what = a.metal === 'gold' ? `Gold ${KARAT[a.purity]}` : META[a.metal].name;
  return `${what} ${a.cond === 'below' ? 'below' : 'above'} ${inr(a.target)}`;
}

export function alertPrice(snap: Snapshot, a: Alert) {
  return quote(snap, a.metal, a.purity, a.gst).price;
}

// Foreground check; the native worker does the same while the app is closed.
export function checkAlerts(snap: Snapshot) {
  const { alerts } = useAlerts.getState();
  const hit = due(alerts, (a) => alertPrice(snap, a));
  if (!hit.length) return;
  hit.forEach((a) => native?.notify(alertTitle(a), `Now ${inr(alertPrice(snap, a))} ${META[a.metal].unit}${a.gst ? ' incl. GST' : ''}`));
  save(
    fire(
      alerts,
      hit.map((a) => a.id),
      Date.now(),
    ),
  );
}

// Picks up alerts the native worker fired while the app was closed.
export function pullFiredFromNative() {
  const raw = native?.getAlerts();
  if (!raw) return;
  try {
    const list = JSON.parse(raw) as Alert[];
    if (Array.isArray(list)) {
      writePrefs(FILE, { alerts: list });
      useAlerts.setState({ alerts: list });
    }
  } catch {}
}
