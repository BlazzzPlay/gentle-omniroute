import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';

test('public package manifest exposes one OmniRoute extension with host-only peer dependencies', () => {
  const root = new URL('../', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  assert.deepEqual(manifest.pi.extensions, [
    './extensions/omniroute.js',
  ]);
  for (const entry of manifest.pi.extensions) {
    assert.ok(statSync(new URL(entry, root)).isFile(), `${entry} must exist`);
    assert.ok(manifest.files.includes('extensions/'), `${entry} must be packaged`);
  }
  for (const dependency of ['@earendil-works/pi-coding-agent', '@earendil-works/pi-ai']) {
    assert.equal(typeof manifest.peerDependencies[dependency], 'string');
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      assert.equal(manifest[field]?.[dependency], undefined, `${dependency} must come from the host`);
    }
    const bundled = manifest.bundleDependencies ?? manifest.bundledDependencies ?? [];
    assert.notEqual(bundled, true, 'host dependencies must not be bundled');
    assert.ok(!bundled.includes(dependency), `${dependency} must not be bundled`);
  }
});
