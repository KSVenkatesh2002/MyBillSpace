import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLocalDate, formatLocalDate, calculateWeekBadge } from '../src/lib/utils/weekDate.js';

test('Week date parsing handles YYYY-MM-DD strings without timezone shift', () => {
  const parsed = parseLocalDate('2026-03-01');
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 2); // March is 0-indexed month 2
  assert.equal(parsed.getDate(), 1);
  assert.equal(formatLocalDate(parsed), '2026-03-01');
});

test('Sunday to Saturday week boundary calculation', () => {
  const sunday = parseLocalDate('2026-03-01'); // Sunday
  assert.equal(sunday.getDay(), 0);

  const saturday = new Date(sunday);
  saturday.setDate(sunday.getDate() + 6);
  assert.equal(saturday.getDay(), 6); // Saturday
  assert.equal(formatLocalDate(saturday), '2026-03-07');
});

test('Week badge identifies Current Week accurately', () => {
  const today = new Date();
  const todaySun = new Date(today);
  todaySun.setDate(today.getDate() - today.getDay());
  const sunStr = formatLocalDate(todaySun);

  assert.equal(calculateWeekBadge(sunStr), 'Current Week');
});

test('Week badge identifies Previous Week and Next Week accurately', () => {
  const today = new Date();
  const prevSun = new Date(today);
  prevSun.setDate(today.getDate() - today.getDay() - 7);
  
  const nextSun = new Date(today);
  nextSun.setDate(today.getDate() - today.getDay() + 7);

  assert.equal(calculateWeekBadge(formatLocalDate(prevSun)), 'Previous Week');
  assert.equal(calculateWeekBadge(formatLocalDate(nextSun)), 'Next Week');
});
