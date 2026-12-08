import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { readPrefs, writePrefs } from './prefs';
import { isNewer, LATEST_API, parseRelease, type Release } from './release';

export const CURRENT = Constants.expoConfig?.version ?? '0.0.0';
const NAME = 'aurum.update.json';
const EVERY_MS = 12 * 3600_000;
const LATER_MS = 24 * 3600_000;

interface State {
  latest?: Release;
  checkedAt?: number;
  checking: boolean;
  error?: string;
  progress?: number;
  popup: boolean;
}

const saved = readPrefs(NAME) as { latest?: Release; checkedAt?: number; later?: { v: string; until: number } };
const pending = (r?: Release) => (r && isNewer(r.version, CURRENT) ? r : undefined);

export const useUpdate = create<State>()(() => ({ latest: pending(saved.latest), checkedAt: saved.checkedAt, checking: false, popup: false }));

const save = (extra: object = {}) => {
  const { latest, checkedAt } = useUpdate.getState();
  writePrefs(NAME, { ...readPrefs(NAME), latest, checkedAt, ...extra });
};

const snoozed = (v: string) => {
  const l = readPrefs(NAME).later as { v?: string; until?: number } | undefined;
  return l?.v === v && Date.now() < (l.until ?? 0);
};

export async function checkForUpdate(manual = false) {
  const st = useUpdate.getState();
  if (st.checking) return;
  if (!manual && st.checkedAt && Date.now() - st.checkedAt < EVERY_MS) {
    if (st.latest && !snoozed(st.latest.version)) useUpdate.setState({ popup: true });
    return;
  }
  useUpdate.setState({ checking: true, error: undefined });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(LATEST_API, { signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json' } });
    if (res.status === 404) {
      useUpdate.setState({ latest: undefined, checkedAt: Date.now() });
      return save();
    }
    if (!res.ok)
      throw new Error(res.status === 403 ? 'GitHub is limiting checks right now. Try again in an hour.' : `GitHub returned an error (${res.status}).`);
    const latest = pending(parseRelease(await res.json()));
    useUpdate.setState({ latest, checkedAt: Date.now(), popup: !manual && !!latest && !snoozed(latest.version) });
    save();
  } catch (e) {
    const msg =
      ctrl.signal.aborted || e instanceof TypeError ? 'Couldn’t reach GitHub. Check your internet connection.' : String(e instanceof Error ? e.message : e);
    useUpdate.setState({ error: msg });
  } finally {
    clearTimeout(timer);
    useUpdate.setState({ checking: false });
  }
}

export const openUpdate = () => useUpdate.setState({ popup: true });

export function later() {
  const v = useUpdate.getState().latest?.version;
  useUpdate.setState({ popup: false });
  if (v) save({ later: { v, until: Date.now() + LATER_MS } });
}

export async function installUpdate() {
  const r = useUpdate.getState().latest;
  if (!r || useUpdate.getState().progress !== undefined) return;
  if (Platform.OS !== 'android') throw new Error('Updates install from the Android app.');
  useUpdate.setState({ progress: 0 });
  try {
    const dest = new File(Paths.cache, `Aurum-v${r.version}.apk`);
    if (dest.exists) dest.delete();
    const task = File.createDownloadTask(r.url, dest, {
      onProgress: ({ bytesWritten, totalBytes }) => useUpdate.setState({ progress: totalBytes > 0 ? bytesWritten / totalBytes : 0 }),
    });
    const apk = await task.downloadAsync();
    if (!apk) return;
    if (r.sha256 && (await apk.digest('SHA-256')) !== r.sha256.toLowerCase()) {
      apk.delete();
      throw new Error('The download was damaged. Try again.');
    }
    useUpdate.setState({ popup: false });
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: apk.contentUri,
      type: 'application/vnd.android.package-archive',
      flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
    });
  } finally {
    useUpdate.setState({ progress: undefined });
  }
}
