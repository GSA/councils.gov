import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const require = createRequire(import.meta.url);
const trim = require('trim');

test('Decap trim override preserves both-sided and directional Unicode whitespace', () => {
  assert.equal(require('trim/package.json').version, '0.0.3');
  const whitespace = [' ', '\t', '\n', '\r\n', '\u00a0', '\u2003', '\u2028', '\u2029', '\ufeff'];
  for (const space of whitespace) {
    const value = `${space}Markdown  **content**${space}`;
    assert.equal(trim(value), value.trim());
    assert.equal(trim.left(value), value.trimStart());
    assert.equal(trim.right(value), value.trimEnd());
  }
  assert.equal(trim(''), '');
  assert.equal(trim(' \t\n'), '');
});

test('Decap trim fallback preserves strings when native trim methods are unavailable', () => {
  const source = readFileSync(require.resolve('trim'), 'utf8');
  const module = { exports: {} };
  const fallback = runInNewContext(`
    String.prototype.trim = undefined;
    String.prototype.trimLeft = undefined;
    String.prototype.trimRight = undefined;
    ${source}
    module.exports;
  `, { module, exports: module.exports });
  for (const value of ['', ' ', '\t\n', ' text ', 'a  b', '\u00a0text\ufeff']) {
    assert.equal(fallback(value), value.trim());
    assert.equal(fallback.left(value), value.trimStart());
    assert.equal(fallback.right(value), value.trimEnd());
  }
});

test('published Decap bundle embeds the patched trim module, not the legacy dependency', () => {
  const bundle = readFileSync(require.resolve('decap-cms'), 'utf8');
  // Match the module by its exported API/body, not a generic trim regex that
  // also occurs in unrelated UI code. No dependency files are rewritten.
  const match = bundle.match(/\d+\(e,t\)\{(\(t=e\.exports=function\(e\)\{return e\.trim\?e\.trim\(\):t\.right\(t\.left\(e\)\)\}\)\.left=function\(e\)[\s\S]*?return e\.slice\(0,n\+1\)\})\},/);
  assert.ok(match, 'Expected patched trim module in the pinned published Decap bundle');
  const module = { exports: {} };
  runInNewContext(match[1], { e: module, t: module.exports });
  const embedded = module.exports;
  assert.equal(typeof embedded.left, 'function');
  assert.equal(typeof embedded.right, 'function');
  for (const value of ['', ' \t\n', '\u00a0Markdown  **text**\ufeff', 'x' + ' '.repeat(100000) + 'y']) {
    assert.equal(embedded(value), trim(value));
    assert.equal(embedded.left(value), trim.left(value));
    assert.equal(embedded.right(value), trim.right(value));
  }
});

test('Decap trim handles long trailing whitespace within a bounded child process', () => {
  // A process timeout bounds this regression check without a fragile per-call
  // timing assertion. This is not a general malicious-content security test.
  execFileSync(process.execPath, ['-e', `
    const assert = require('node:assert/strict');
    const trim = require(${JSON.stringify(require.resolve('trim'))});
    const value = 'x' + ' '.repeat(1000000) + 'y';
    assert.equal(trim(value), value);
    assert.equal(trim.right(value), value);
    assert.equal(trim('x' + ' '.repeat(1000000)), 'x');
  `], { timeout: 5000, stdio: 'pipe' });
});
