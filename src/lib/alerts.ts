import type { MetalId, Purity } from './price';

export type Condition = 'below' | 'above';

export type Alert = {
  id: string;
  metal: MetalId;
  purity: Purity;
  cond: Condition;
  target: number;
  gst: boolean;
  on: boolean;
  firedAt?: number;
};

export function crossed(a: Pick<Alert, 'cond' | 'target'>, price: number) {
  return a.cond === 'below' ? price <= a.target : price >= a.target;
}

export function due(alerts: Alert[], priceOf: (a: Alert) => number | undefined) {
  return alerts.filter((a) => {
    const p = priceOf(a);
    return a.on && !a.firedAt && p !== undefined && crossed(a, p);
  });
}

export function fire(alerts: Alert[], ids: string[], at: number): Alert[] {
  return alerts.map((a) => (ids.includes(a.id) ? { ...a, on: false, firedAt: at } : a));
}

export function toggle(alerts: Alert[], id: string): Alert[] {
  return alerts.map((a) => (a.id === id ? { ...a, on: !a.on, firedAt: undefined } : a));
}

// 0..1, how close the price is to the target; 8% away or more reads as empty.
export function closeness(price: number, target: number) {
  if (!price) return 0;
  return Math.max(0, Math.min(1, 1 - Math.abs(price - target) / price / 0.08));
}

export function stepTarget(price: number, cond: Condition, pct: number) {
  const raw = price * (1 + ((cond === 'above' ? 1 : -1) * pct) / 100);
  const step = raw >= 100000 ? 100 : 10;
  return Math.round(raw / step) * step;
}
