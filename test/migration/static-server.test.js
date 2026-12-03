import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { serveStatic } from '../../tools/migration/static-server.js';

test('static preview serves files at exactly one prefix and rejects paths outside it', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'councils-preview-test-'));
  await mkdir(path.join(root, 'example'));
  await writeFile(path.join(root, 'example/index.html'), '<h1>Example</h1>');
  const server = await serveStatic(root, '/preview');
  try {
    const response = await fetch(`${server.origin}/preview/example/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(await response.text(), '<h1>Example</h1>');
    assert.equal((await fetch(`${server.origin}/example/`)).status, 404);
    assert.equal((await fetch(`${server.origin}/preview/preview/example/`)).status, 404);
    assert.equal((await fetch(`${server.origin}/preview/missing`)).status, 404);
  } finally {
    await server.close();
    await rm(root, { recursive: true });
  }
});
