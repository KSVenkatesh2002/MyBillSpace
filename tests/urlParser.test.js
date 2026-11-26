import test from 'node:test';
import assert from 'node:assert/strict';
import { extractClickUpTaskId } from '../src/lib/utils/urlParser.js';

test('extractClickUpTaskId extracts valid ID from full ClickUp URL', () => {
  const url = 'https://app.clickup.com/t/8675309';
  const id = extractClickUpTaskId(url);
  assert.equal(id, '8675309');
});

test('extractClickUpTaskId handles plain task IDs', () => {
  const url = '8675309';
  const id = extractClickUpTaskId(url);
  assert.equal(id, '8675309');
});

test('extractClickUpTaskId returns null for invalid URLs', () => {
  assert.equal(extractClickUpTaskId(''), null);
  assert.equal(extractClickUpTaskId(null), null);
  assert.equal(extractClickUpTaskId(undefined), null);
});
