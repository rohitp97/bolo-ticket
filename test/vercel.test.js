import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

// Serves each api/<name>.js file at /api/<name>, the way Vercel maps them.
async function withFunction(name, run) {
  const { default: handler } = await import(`../api/${name}.js`);
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}/api/${name}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('every API route the page calls has a Vercel function', async () => {
  const page = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const called = [...new Set([...page.matchAll(/'\/api\/(\w+)'/g)].map((m) => m[1]))];
  for (const name of called) await withFunction(name, async () => {});
  assert.ok(called.length >= 4);
});

test('config and health answer as functions', async () => {
  await withFunction('config', async (url) => assert.deepEqual(Object.keys(await (await fetch(url)).json()), ['sarvam']));
  await withFunction('health', async (url) => assert.deepEqual(await (await fetch(url)).json(), { ok: true }));
});

test('a paid route without a key says "key not set"', async () => {
  const before = process.env.SARVAM_API_KEY;
  delete process.env.SARVAM_API_KEY;
  try {
    // A fresh import reads the environment again.
    const { createHandler } = await import('../server.js');
    const server = createServer(createHandler());
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/tts`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'hi', language: 'en-IN' }) });
    assert.equal(response.status, 503);
    server.close();
  } finally {
    if (before !== undefined) process.env.SARVAM_API_KEY = before;
  }
});
