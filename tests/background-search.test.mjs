// Regression tests for the background search context (SerpAPI / Wikipedia).
// Run from the repository root:  node --test tests/background-search.test.mjs
// No dependencies: the chrome.* APIs and fetch are stubbed, then the real
// service worker module is imported and driven through its message handler.

import { test } from 'node:test';
import assert from 'node:assert/strict';

// ─── chrome.* stub ──────────────────────────────────────────────────────────
const syncStore = {};
const localStore = { apiKey: 'test-llm-key', serpApiKey: 'test-serp-key' };

function storageArea(store) {
  return {
    get(keys, cb) {
      if (Array.isArray(keys)) {
        cb(Object.fromEntries(keys.filter(k => k in store).map(k => [k, store[k]])));
      } else {
        cb({ ...keys, ...Object.fromEntries(Object.keys(keys).filter(k => k in store).map(k => [k, store[k]])) });
      }
    },
    set(obj, cb) { Object.assign(store, obj); cb?.(); },
    remove(keys, cb) { for (const k of [].concat(keys)) delete store[k]; cb?.(); }
  };
}

let messageHandler;
globalThis.chrome = {
  storage: { sync: storageArea(syncStore), local: storageArea(localStore) },
  runtime: {
    onInstalled: { addListener() {} },
    onMessage: { addListener(fn) { messageHandler = fn; } },
    getURL: p => `chrome-extension://test/${p}`
  },
  tabs: { create: async () => {}, remove() {}, query(q, cb) { cb([]); } }
};

// ─── fetch stub ─────────────────────────────────────────────────────────────
let calls = [];
let llmRequestBody = null;
let serpBehavior = 'ok'; // 'ok' | 'fail'

globalThis.fetch = async (url, options) => {
  const u = String(url);
  calls.push(u);
  if (u.startsWith('https://serpapi.com/')) {
    if (serpBehavior === 'fail') return { ok: false, status: 500, json: async () => ({}) };
    return {
      ok: true,
      json: async () => ({
        organic_results: [{ snippet: 'Serp snippet about staking yields.' }]
      })
    };
  }
  if (u.includes('wikipedia.org')) {
    return { ok: true, json: async () => ({ extract: 'Wikipedia extract about staking.' }) };
  }
  // LLM endpoint
  llmRequestBody = JSON.parse(options.body);
  return {
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'A specific reply.' } }] })
  };
};

await import('../fmusicmc-ai/background.js');

function generateReply() {
  calls = [];
  llmRequestBody = null;
  return new Promise(resolve => {
    messageHandler(
      {
        type: 'GENERATE_REPLY',
        payload: {
          tweetText: '$ETH staking yields keep climbing as more validators join the network',
          tone: 'friendly',
          useSearch: true
        }
      },
      {},
      resolve
    );
  });
}

const promptText = () => llmRequestBody.messages.map(m => m.content).join('\n');

test('with a SerpAPI key, facts come from SerpAPI and Wikipedia is not called', async () => {
  localStore.serpApiKey = 'test-serp-key';
  serpBehavior = 'ok';
  const res = await generateReply();
  assert.equal(res.ok, true);
  const serpCall = calls.find(u => u.startsWith('https://serpapi.com/search.json'));
  assert.ok(serpCall, 'expected a SerpAPI request');
  assert.match(serpCall, /api_key=test-serp-key/);
  assert.match(decodeURIComponent(serpCall), /\$ETH/);
  assert.ok(!calls.some(u => u.includes('wikipedia.org')), 'Wikipedia must not be called');
  assert.match(promptText(), /Serp snippet about staking yields\./);
});

test('when SerpAPI fails, facts fall back to Wikipedia', async () => {
  localStore.serpApiKey = 'test-serp-key';
  serpBehavior = 'fail';
  const res = await generateReply();
  assert.equal(res.ok, true);
  assert.ok(calls.some(u => u.startsWith('https://serpapi.com/')));
  assert.ok(calls.some(u => u.includes('wikipedia.org')));
  assert.match(promptText(), /Wikipedia extract about staking\./);
});

test('without a SerpAPI key, only Wikipedia is used', async () => {
  localStore.serpApiKey = '';
  serpBehavior = 'ok';
  const res = await generateReply();
  assert.equal(res.ok, true);
  assert.ok(!calls.some(u => u.startsWith('https://serpapi.com/')));
  assert.ok(calls.some(u => u.includes('wikipedia.org')));
  assert.match(promptText(), /Wikipedia extract about staking\./);
});
