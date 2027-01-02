// Regression tests for own-project detection in lib/llm.js.
// Run from the repository root:  node --test tests/own-projects.test.mjs
// Detection used to be a plain substring check, so "$ETH" fired on "method"
// and "$AVAIL" on "available", making replies promote projects the post
// never mentioned.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectOwnInTweet } from '../fmusicmc-ai/lib/llm.js';

test('a project name inside a longer word does not count as a mention', () => {
  const text = 'this method is available nearby, based on the data';
  assert.deepEqual(detectOwnInTweet(text, ['$ETH', '$AVAIL', '$NEAR', '$BASE']), []);
});

test('cashtag, hashtag, mention and bare name all match as exact tokens', () => {
  assert.deepEqual(detectOwnInTweet('watching $ETH today', ['$ETH']), ['$ETH']);
  assert.deepEqual(detectOwnInTweet('watching #Avail today', ['$AVAIL']), ['$AVAIL']);
  assert.deepEqual(detectOwnInTweet('watching @AvailProject today', ['@AvailProject']), ['@AvailProject']);
  assert.deepEqual(detectOwnInTweet('Avail shipped an update.', ['$AVAIL']), ['$AVAIL']);
});

test('a longer tag that merely starts with the project name does not match', () => {
  assert.deepEqual(detectOwnInTweet('$ETHEREUM and #AvailProject_2 are different', ['$ETH', '#AvailProject']), []);
});

test('matching is case-insensitive and handles names with punctuation', () => {
  assert.deepEqual(detectOwnInTweet('staking with ether.fi grows', ['ether.fi']), ['ether.fi']);
  assert.deepEqual(detectOwnInTweet('staking with ether.fix grows', ['ether.fi']), []);
});

test('empty or symbol-only entries never match', () => {
  assert.deepEqual(detectOwnInTweet('any post at all', ['$', '#', '@', '']), []);
  assert.deepEqual(detectOwnInTweet('', ['$ETH']), []);
  assert.deepEqual(detectOwnInTweet(null, ['$ETH']), []);
});
