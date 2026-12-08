import { requireOptionalNativeModule } from 'expo';

type AurumNative = {
  setAlerts(json: string): void;
  getAlerts(): string | null;
  setSnapshot(json: string): void;
  notify(title: string, body: string): void;
};

// Absent on web and in Expo Go; every caller treats it as optional.
export const native = requireOptionalNativeModule<AurumNative>('AurumNative');
