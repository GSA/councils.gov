import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Exercise the actual plugin in separate processes, before adopting an
// explicitly supplied clean-install candidate. No shared preset edits.
const roots = [process.cwd(), path.resolve(process.argv[2])];
const results = roots.map((root) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
  import { createRequire } from 'node:module';
  import { createHash } from 'node:crypto';
  import path from 'node:path';
  const require = createRequire(${JSON.stringify(path.join(root, 'package.json'))});
  const plugin = require('eleventy-plugin-svg-sprite');
  const pluginRequire = createRequire(require.resolve('eleventy-plugin-svg-sprite'));
  const glob = pluginRequire('glob');
  const uswds = path.resolve(path.dirname(require.resolve('@uswds/uswds')), '../..');
  const results = [];
  for (const folder of ['uswds-icons', 'usa-icons']) {
    const cwd = path.join(uswds, 'dist/img', folder);
    const files = await glob.glob('**/*.svg', { cwd });
    const hooks = []; const shortcodes = {};
    plugin({ on(name, callback) { hooks.push(callback); }, addShortcode(name, callback) { shortcodes[name] = callback; } }, {
      path: cwd, svgSpriteShortcode: folder + '_sprite', svgShortcode: folder + '_icon'
    });
    for (const hook of hooks) await hook();
    const sprite = shortcodes[folder + '_sprite']();
    const icon = shortcodes[folder + '_icon']('chevron_right', 'test-icon', 'Test icon');
    results.push({ folder, files, spriteHash: createHash('sha256').update(sprite).digest('hex'), symbols: (sprite.match(/<symbol\\b/g) || []).length, icon });
  }
  console.log(JSON.stringify({ glob: pluginRequire('glob/package.json').version, results }));
`], { maxBuffer: 5 * 1024 * 1024, timeout: 30000 }).toString()));
await writeFile('.migration/svg-glob-parity.json', JSON.stringify({ before: results[0], candidate: results[1] }, null, 2) + '\n', { mode: 0o600 });
const normalized = (result) => result.results.map((entry) => ({ ...entry, files: [...entry.files].sort() }));
assert.deepEqual(normalized(results[1]), normalized(results[0]), 'Discovered file sets, compiled sprites and fixed-name icon markup must match');
console.log(`SVG plugin parity passed: glob ${results[0].glob} → ${results[1].glob}; both icon sets retain file sets, sprite hashes and fixed-name shortcode markup. Raw discovery order is recorded, not asserted.`);
