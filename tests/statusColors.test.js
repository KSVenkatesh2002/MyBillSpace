import test from 'node:test';
import assert from 'node:assert/strict';
import { getStatusColor } from '../src/lib/utils/statusColors.js';

test('Custom status color lookup prioritizes configured statusColors map', () => {
  const customColors = {
    'custom_review': { bg: 'bg-purple-500', text: 'text-white', border: 'border-purple-500' },
    'inprocess': { bg: 'bg-cyan-500', text: 'text-white', border: 'border-cyan-500' }
  };

  assert.deepEqual(getStatusColor('custom_review', customColors), { bg: 'bg-purple-500', text: 'text-white', border: 'border-purple-500' });
  assert.deepEqual(getStatusColor('inprocess', customColors), { bg: 'bg-cyan-500', text: 'text-white', border: 'border-cyan-500' });
});

test('Status color lookup falls back to default styles when no custom map is provided', () => {
  const color = getStatusColor('completed', {});
  assert.equal(color.text, 'text-emerald-400');
});
