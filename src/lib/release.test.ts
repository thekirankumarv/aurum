import assert from 'node:assert/strict';
import { isNewer, parseRelease, RELEASES, whatsNew } from './release';

assert.ok(isNewer('1.3.0', '1.2.1'));
assert.ok(isNewer('1.10.0', '1.9.9'));
assert.ok(isNewer('2', '1.9'));
assert.ok(!isNewer('1.2.1', '1.2.1'));
assert.ok(!isNewer('1.2', '1.2.0'));
assert.ok(!isNewer('1.2.0', '1.10.0'));

const body = "## Install\n1. Download the APK.\n\n## What's new\n- **Bill scanning:** photograph a bill\n- Faster `voice` entry\n\n**SHA-256:** `abc`\n";
assert.deepEqual(whatsNew(body), ['Bill scanning: photograph a bill', 'Faster voice entry']);
assert.deepEqual(whatsNew('Fixed a crash\n'), ['Fixed a crash']);

const asset = (name: string, url = `https://github.com/${RELEASES}/releases/download/v1.3.0/${name}`) => ({
  name,
  browser_download_url: url,
  size: 19_000_000,
  digest: 'sha256:ff00',
});
assert.deepEqual(parseRelease({ tag_name: 'v1.3.0', published_at: '2026-11-20T10:00:00Z', body, assets: [asset('notes.txt'), asset('Aurum-v1.3.0.apk')] }), {
  version: '1.3.0',
  date: '2026-11-20',
  notes: ['Bill scanning: photograph a bill', 'Faster voice entry'],
  url: `https://github.com/${RELEASES}/releases/download/v1.3.0/Aurum-v1.3.0.apk`,
  size: 19_000_000,
  sha256: 'ff00',
});
assert.equal(parseRelease({ tag_name: 'v1.3.0', assets: [] }), undefined);
assert.equal(parseRelease({ tag_name: 'beta', assets: [asset('a.apk')] }), undefined);
assert.equal(parseRelease({ tag_name: 'v1.3.0', assets: [asset('a.apk', 'https://evil.example/a.apk')] }), undefined);
assert.equal(parseRelease(null), undefined);

console.log('release ok');
