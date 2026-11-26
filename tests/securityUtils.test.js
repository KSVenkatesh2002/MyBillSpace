import test from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from '../src/lib/token.js';
import { evaluateProxyAccess, isPublicPath } from '../src/lib/routeGuard.js';

test('isPublicPath allows public pages and blocks protected paths', () => {
  assert.equal(isPublicPath('/'), true);
  assert.equal(isPublicPath('/login'), true);
  assert.equal(isPublicPath('/creator'), true);
  assert.equal(isPublicPath('/docs/architecture/overview'), true);
  assert.equal(isPublicPath('/org-123/user-456/projects'), false);
  assert.equal(isPublicPath('/superadmin'), false);
});

test('evaluateProxyAccess allows public routes without payload', () => {
  assert.deepEqual(evaluateProxyAccess({ pathname: '/' }), { action: 'next' });
  assert.deepEqual(evaluateProxyAccess({ pathname: '/docs/api/endpoints' }), { action: 'next' });
  assert.deepEqual(evaluateProxyAccess({ pathname: '/login' }), { action: 'next' });
});

test('evaluateProxyAccess redirects unauthenticated direct links to /login with redirect param', () => {
  const res = evaluateProxyAccess({
    pathname: '/org-123/user-456/projects',
    search: '?tab=all',
    payload: null,
  });

  assert.deepEqual(res, {
    action: 'redirect',
    location: '/login?redirect=%2Forg-123%2Fuser-456%2Fprojects%3Ftab%3Dall',
  });
});

test('evaluateProxyAccess blocks non-superAdmin direct access to /superadmin', () => {
  const res = evaluateProxyAccess({
    pathname: '/superadmin/users',
    payload: {
      userId: 'user-456',
      email: 'dev@example.com',
      role: 'user',
      orgId: 'org-123',
      orgSlug: 'acme',
    },
  });

  assert.deepEqual(res, {
    action: 'redirect',
    location: '/org-123/user-456',
  });
});

test('evaluateProxyAccess redirects user accessing another user or org workspace link', () => {
  const res = evaluateProxyAccess({
    pathname: '/other-org/other-user/reports',
    payload: {
      userId: 'user-456',
      email: 'dev@example.com',
      role: 'user',
      orgId: 'org-123',
      orgSlug: 'acme',
    },
  });

  assert.deepEqual(res, {
    action: 'redirect',
    location: '/org-123/user-456',
  });
});

test('evaluateProxyAccess allows authenticated user to access own workspace via UUID or slug', async () => {
  process.env.JWT_SECRET = 'test-secret-for-proxy';
  const token = await signToken({
    userId: 'user-456',
    email: 'dev@example.com',
    role: 'user',
    orgId: 'org-123',
    orgSlug: 'acme',
  });
  const payload = await verifyToken(token);

  assert.deepEqual(
    evaluateProxyAccess({ pathname: '/org-123/user-456/reports', payload }),
    { action: 'next' }
  );
  assert.deepEqual(
    evaluateProxyAccess({ pathname: '/acme/user-456/projects', payload }),
    { action: 'next' }
  );
});
