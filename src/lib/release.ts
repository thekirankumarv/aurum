export const RELEASES = 'thekirankumarv/aurum';
export const RELEASES_PAGE = `https://github.com/${RELEASES}/releases`;
export const REPO_PAGE = `https://github.com/${RELEASES}`;
export const LATEST_API = `https://api.github.com/repos/${RELEASES}/releases/latest`;

export interface Release {
  version: string;
  date: string;
  notes: string[];
  url: string;
  size: number;
  sha256?: string;
}

export function isNewer(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

export function whatsNew(body = ''): string[] {
  const m = body.match(/##\s*What[’']s new[^\n]*\n([\s\S]*?)(?=\n##\s|\n\*\*SHA|$)/i);
  return (m ? m[1] : body)
    .split('\n')
    .filter((l) => !/^\s*#/.test(l) && !/SHA-256/i.test(l))
    .map((l) =>
      l
        .replace(/^\s*[-*]\s+/, '')
        .replace(/\*\*|`/g, '')
        .trim(),
    )
    .filter(Boolean);
}

interface Raw {
  tag_name?: string;
  published_at?: string;
  body?: string;
  assets?: { name?: string; browser_download_url?: string; size?: number; digest?: string }[];
}

export function parseRelease(raw: unknown): Release | undefined {
  const r = raw as Raw;
  const version = String(r?.tag_name ?? '').replace(/^v/i, '');
  const apk = r?.assets?.find((a) => /\.apk$/i.test(a.name ?? ''));
  const url = apk?.browser_download_url ?? '';
  if (!/^\d+(\.\d+)*$/.test(version) || !url.startsWith(`https://github.com/${RELEASES}/releases/download/`)) return;
  return {
    version,
    date: (r.published_at ?? '').slice(0, 10),
    notes: whatsNew(r.body),
    url,
    size: apk?.size ?? 0,
    sha256: apk?.digest?.startsWith('sha256:') ? apk.digest.slice(7) : undefined,
  };
}
