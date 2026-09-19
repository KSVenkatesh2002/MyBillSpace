import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Hours variance calculation: on budget (positive variance)', () => {
  const allocated = 10;
  const actual = 8;
  const variance = allocated - actual;
  assert.strictEqual(variance, 2);
  assert.strictEqual(variance >= 0, true);
});

test('Hours variance calculation: over budget (negative variance)', () => {
  const allocated = 5;
  const actual = 7.5;
  const variance = allocated - actual;
  assert.strictEqual(variance, -2.5);
  assert.strictEqual(variance < 0, true);
});

test('Role-based scope restriction rules', () => {
  function canAccessScope(role, requestedScope) {
    if (requestedScope === 'system') {
      return role === 'superAdmin';
    }
    if (requestedScope === 'org') {
      return role === 'admin' || role === 'superAdmin';
    }
    return true; // personal user scope
  }

  // Normal user cannot access org or system
  assert.strictEqual(canAccessScope('user', 'user'), true);
  assert.strictEqual(canAccessScope('user', 'org'), false);
  assert.strictEqual(canAccessScope('user', 'system'), false);

  // Org admin can access user and org, but not system
  assert.strictEqual(canAccessScope('admin', 'user'), true);
  assert.strictEqual(canAccessScope('admin', 'org'), true);
  assert.strictEqual(canAccessScope('admin', 'system'), false);

  // Super admin can access everything
  assert.strictEqual(canAccessScope('superAdmin', 'user'), true);
  assert.strictEqual(canAccessScope('superAdmin', 'org'), true);
  assert.strictEqual(canAccessScope('superAdmin', 'system'), true);
});

test('Active member detection logic', () => {
  const members = [
    { id: 'u1', name: 'Alice' },
    { id: 'u2', name: 'Bob' },
    { id: 'u3', name: 'Charlie' }
  ];

  const tasksInRange = [
    { id: 't1', user_id: 'u1', actual_hours: 4 },
    { id: 't2', user_id: 'u1', actual_hours: 2 }
  ];

  const activeUserIds = new Set(tasksInRange.map(t => t.user_id));

  assert.strictEqual(activeUserIds.has('u1'), true);
  assert.strictEqual(activeUserIds.has('u2'), false);
  assert.strictEqual(activeUserIds.has('u3'), false);
  assert.strictEqual(activeUserIds.size, 1);
  assert.strictEqual(members.length, 3);
});

test('Status distribution aggregation', () => {
  const tasks = [
    { status: 'completed' },
    { status: 'completed' },
    { status: 'inprocess' },
    { status: 'ready for qa' }
  ];

  const statusMap = {};
  tasks.forEach(t => {
    statusMap[t.status] = (statusMap[t.status] || 0) + 1;
  });

  assert.strictEqual(statusMap['completed'], 2);
  assert.strictEqual(statusMap['inprocess'], 1);
  assert.strictEqual(statusMap['ready for qa'], 1);
});
