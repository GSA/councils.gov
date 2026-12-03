import assert from 'node:assert/strict';
import test from 'node:test';
import { htmlContract } from '../../tools/migration/inventory.js';

test('captures page metadata, headings, and redirect distinction without scripts', () => {
  const contract = htmlContract(`<title>A &amp; B</title>
    <meta name="description" content="Description">
    <meta property="og:title" content="Social title">
    <link rel="canonical" href="https://www.councils.gov/example/">
    <h1 class="heading">Hello <span>world</span></h1>
    <script>const access_key = "synthetic-secret";</script>`);
  assert.equal(contract.title, 'A &amp; B');
  assert.deepEqual(contract.headings, [{ level: 1, text: 'Hello world' }]);
  assert.equal(contract.metadata.length, 3);
  assert.equal(contract.redirect, false);
  assert.ok(!JSON.stringify(contract).includes('synthetic-secret'));
});

test('detects redirect documents', () => {
  assert.equal(htmlContract('<meta http-equiv="refresh" content="0;url=/new/">').redirect, true);
});
