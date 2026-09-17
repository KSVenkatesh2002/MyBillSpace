import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTaskVariance, calculateWeekTotals, formatTaskCopyText } from '../src/lib/utils/taskCalculations.js';

test('Hour variance calculation identifies on track task correctly', () => {
  const result = calculateTaskVariance(10, 8);
  assert.equal(result.variance, 2);
  assert.equal(result.isOver, false);
});

test('Hour variance calculation identifies over budget task correctly', () => {
  const result = calculateTaskVariance(5, 7.5);
  assert.equal(result.variance, -2.5);
  assert.equal(result.isOver, true);
  assert.equal(result.label, 'Over by 2.5h');
});

test('Week totals calculation sums billable hours across tasks', () => {
  const sampleTasks = [
    { bill: { billedHours: 4.5 } },
    { bill: { billedHours: 3.0 } },
    { bill: { billedHours: 2.5 } },
  ];
  const total = calculateWeekTotals(sampleTasks);
  assert.equal(total, 10.0);
});

test('Task copy text formatter creates exact clipboard text structure', () => {
  const sampleTask = {
    _id: 'task-123',
    name: 'Refactor Authentication Flow',
    project: 'Auth',
    workDate: '2026-09-15',
    bill: { billedHours: 6.0 }
  };
  const text = formatTaskCopyText(sampleTask);
  assert.ok(text.includes('id: task-123'));
  assert.ok(text.includes('name: Refactor Authentication Flow'));
  assert.ok(text.includes('project: Auth'));
  assert.ok(text.includes('bill hours: 6'));
});
