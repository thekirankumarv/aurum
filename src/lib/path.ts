export type Plot = { line: string; area: string; xs: number[]; ys: number[]; length: number; min: number; max: number };

export function plot(values: number[], w: number, h: number, pad = 0): Plot {
  if (!values.length) return { line: '', area: '', xs: [], ys: [], length: 0, min: 0, max: 0 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const n = values.length;
  const xs = values.map((_, i) => (n === 1 ? w : (i * w) / (n - 1)));
  const ys = values.map((v) => (max === min ? h / 2 : pad + (1 - (v - min) / span) * (h - pad * 2)));
  const pts = xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`);
  const line = n === 1 ? `M0,${ys[0].toFixed(1)} L${pts[0]}` : 'M' + pts.join(' L');
  let length = n === 1 ? w : 0;
  for (let i = 1; i < n; i++) length += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  return { line, area: `${line} L${w},${h} L0,${h} Z`, xs, ys, length, min, max };
}

export function yFor(p: Plot, value: number, h: number, pad = 0) {
  if (p.max === p.min) return h / 2;
  const v = Math.min(Math.max(value, p.min), p.max);
  return pad + (1 - (v - p.min) / (p.max - p.min)) * (h - pad * 2);
}

export function nearest(n: number, fraction: number) {
  return Math.round(Math.min(Math.max(fraction, 0), 1) * (n - 1));
}
