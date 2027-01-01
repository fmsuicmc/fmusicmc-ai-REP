// Regression tests for API endpoint validation in lib/llm.js.
// Run from the repository root:  node --test tests/llm-endpoint.test.mjs
// No dependencies: fetch is stubbed, so no network or real key is involved.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatReply } from '../fmusicmc-ai/lib/llm.js';

let calls = [];
globalThis.fetch = async (url, options) => {
  calls.push({ url: String(url), headers: options.headers });
  return {
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'A specific reply.' } }] })
  };
};

const req = { tweetText: 'Staking yields keep climbing this week', maxChars: 240 };
const reply = endpoint => {
  calls = [];
  return chatReply(req, { endpoint, model: 'test-model', apiKey: 'test-key' });
};

test('plain HTTP to a remote endpoint is refused before any request', async () => {
  await assert.rejects(
    reply('http://api.example.com/v1/chat/completions'),
    /plain HTTP/
  );
  assert.equal(calls.length, 0, 'fetch must not be called');
});

test('an invalid endpoint URL is refused before any request', async () => {
  await assert.rejects(reply('not a url'), /Invalid API endpoint/);
  assert.equal(calls.length, 0, 'fetch must not be called');
});

test('credentials embedded in the endpoint URL are refused', async () => {
  await assert.rejects(
    reply('https://user:pass@api.example.com/v1/chat/completions'),
    /embedded credentials/
  );
  assert.equal(calls.length, 0, 'fetch must not be called');
});

test('plain HTTP to localhost stays allowed for local servers', async () => {
  const out = await reply('http://localhost:11434/v1/chat/completions');
  assert.equal(out, 'A specific reply.');
  assert.equal(calls.length, 1);
});

test('OpenRouter headers go only to the real openrouter.ai host', async () => {
  await reply('https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[0].headers['X-Title'], 'fmusicmc ai');

  await reply('https://openrouter.ai.example.com/v1/chat/completions');
  assert.equal(calls[0].headers['X-Title'], undefined);
  assert.equal(calls[0].headers['HTTP-Referer'], undefined);
});
