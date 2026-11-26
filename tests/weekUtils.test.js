import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeWeekStartDay,
  getWeekEndDay,
  getWeekStartDate,
  getWeekEndDate,
  getWeekRange,
  calculateWeekBadge,
  formatLocalDate,
  parseLocalDate,
  toNoonIsoDate,
  getTaskLastLogTime,
  sortTasksByLastLogTime,
  matchesTaskSearch,
  parseClickupInfo,
} from '../src/lib/utils/weekUtils.js';

test('normalizeWeekStartDay handles valid 0..6 and falls back to 0', () => {
  assert.equal(normalizeWeekStartDay(6), 6);
  assert.equal(normalizeWeekStartDay('3'), 3);
  assert.equal(normalizeWeekStartDay(-1), 0);
  assert.equal(normalizeWeekStartDay(7), 0);
  assert.equal(normalizeWeekStartDay(undefined), 0);
});

test('getWeekEndDay computes paired end day for Sat-Fri and Wed-Tue', () => {
  assert.equal(getWeekEndDay(0), 6); // Sun -> Sat
  assert.equal(getWeekEndDay(6), 5); // Sat -> Fri
  assert.equal(getWeekEndDay(3), 2); // Wed -> Tue
  assert.equal(getWeekEndDay(1), 0); // Mon -> Sun
});

test('getWeekStartDate computes Sat-to-Fri and Wed-to-Tue boundaries accurately', () => {
  // 2026-11-26 is a Thursday (day=4)
  const thursday = parseLocalDate('2026-11-26');
  assert.equal(thursday.getDay(), 4);

  // Sun->Sat week: Sun 2026-11-22 to Sat 2026-11-28
  const sunStart = getWeekStartDate(thursday, 0);
  assert.equal(formatLocalDate(sunStart), '2026-11-22');
  assert.equal(formatLocalDate(getWeekEndDate(sunStart)), '2026-11-28');

  // Sat->Fri week: Sat 2026-11-21 to Fri 2026-11-27
  const satStart = getWeekStartDate(thursday, 6);
  assert.equal(formatLocalDate(satStart), '2026-11-21');
  assert.equal(formatLocalDate(getWeekEndDate(satStart)), '2026-11-27');

  // Wed->Tue week: Wed 2026-11-25 to Tue 2026-12-01
  const wedStart = getWeekStartDate(thursday, 3);
  assert.equal(formatLocalDate(wedStart), '2026-11-25');
  assert.equal(formatLocalDate(getWeekEndDate(wedStart)), '2026-12-01');

  assert.equal(getWeekRange('2026-11-26', 6), 'Nov 21, 2026 - Nov 27, 2026');
});

test('calculateWeekBadge respects custom weekStartDay', () => {
  const refThursday = parseLocalDate('2026-11-26');
  const currentSat = getWeekStartDate(refThursday, 6);
  const prevSat = new Date(currentSat);
  prevSat.setDate(prevSat.getDate() - 7);
  const nextSat = new Date(currentSat);
  nextSat.setDate(nextSat.getDate() + 7);

  assert.equal(calculateWeekBadge(currentSat, 6, refThursday), 'Current Week');
  assert.equal(calculateWeekBadge(prevSat, 6, refThursday), 'Previous Week');
  assert.equal(calculateWeekBadge(nextSat, 6, refThursday), 'Next Week');
});

test('toNoonIsoDate preserves calendar day for YYYY-MM-DD strings', () => {
  const iso = toNoonIsoDate('2026-11-26');
  assert.equal(formatLocalDate(new Date(iso)), '2026-11-26');
});

test('sortTasksByLastLogTime orders by latest timeEntries date descending', () => {
  const olderCreatedRecentLog = {
    _id: 'old-recent',
    name: 'Old Task With Recent Log',
    workDate: '2026-10-01T12:00:00.000Z',
    timeEntries: [
      { date: '2026-10-01T12:00:00.000Z' },
      { date: '2026-11-26T12:00:00.000Z' }
    ]
  };
  const newerCreatedOlderLog = {
    _id: 'new-older',
    name: 'Newer Task Older Log',
    workDate: '2026-11-20T12:00:00.000Z',
    timeEntries: [{ date: '2026-11-20T12:00:00.000Z' }]
  };
  const middleLog = {
    _id: 'mid',
    name: 'Mid Log',
    workDate: '2026-11-24T12:00:00.000Z',
    timeEntries: []
  };

  assert.equal(
    getTaskLastLogTime(olderCreatedRecentLog) > getTaskLastLogTime(newerCreatedOlderLog),
    true
  );

  const sorted = sortTasksByLastLogTime([newerCreatedOlderLog, middleLog, olderCreatedRecentLog]);
  assert.deepEqual(
    sorted.map((t) => t._id),
    ['old-recent', 'mid', 'new-older']
  );
});

test('matchesTaskSearch matches task name, ClickUp link/ID, and project', () => {
  const task = {
    name: 'Implement Auth Guard',
    nickName: 'Auth-01',
    clickupId: 'https://app.clickup.com/t/86d3tn93v',
    project: 'BillArchive'
  };

  assert.equal(matchesTaskSearch(task, 'auth'), true);
  assert.equal(matchesTaskSearch(task, '86d3tn93v'), true);
  assert.equal(matchesTaskSearch(task, 'clickup.com/t/86d3tn93v'), true);
  assert.equal(matchesTaskSearch(task, 'billarchive'), true);
  assert.equal(matchesTaskSearch(task, 'nonexistent'), false);
  assert.deepEqual(parseClickupInfo('86d3tn93v'), {
    hasClickup: true,
    clickupLabel: '86d3tn93v',
    clickupUrl: 'https://app.clickup.com/t/86d3tn93v'
  });
});

