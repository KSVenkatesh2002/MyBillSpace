const PUBLIC_EXACT_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/about',
  '/contact',
  '/creator',
  '/privacy',
  '/terms',
  '/sitemap',
  '/sitemap.xml',
]);

export function isPublicPath(pathname) {
  if (PUBLIC_EXACT_PATHS.has(pathname)) return true;
  if (pathname === '/docs' || pathname.startsWith('/docs/')) return true;
  if (/\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|xsl|woff|woff2|map|txt|xml)$/i.test(pathname)) {
    return true;
  }
  return false;
}

export function evaluateProxyAccess({ pathname, search = '', payload = null }) {
  if (isPublicPath(pathname)) {
    return { action: 'next' };
  }

  const segments = pathname.split('/').filter(Boolean);
  const isSuperAdminRoute = pathname === '/superadmin' || pathname.startsWith('/superadmin/');
  const isTaskCreateRedirect = pathname === '/task-create';
  const isWorkspaceRoute = segments.length >= 2;

  if (!isSuperAdminRoute && !isTaskCreateRedirect && !isWorkspaceRoute) {
    return { action: 'next' };
  }

  if (!payload || !payload.email) {
    return {
      action: 'redirect',
      location: `/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`
    };
  }

  const userOrg = payload.orgId || payload.orgSlug;

  if (isSuperAdminRoute && payload.role !== 'superAdmin') {
    const target = userOrg && payload.userId ? `/${userOrg}/${payload.userId}` : '/';
    return { action: 'redirect', location: target };
  }

  if (isWorkspaceRoute && payload.role !== 'superAdmin') {
    const [urlOrgId, urlUserId] = segments;
    const matchesUser = !payload.userId || urlUserId === payload.userId;
    const matchesOrg =
      !userOrg || urlOrgId === payload.orgId || (payload.orgSlug && urlOrgId === payload.orgSlug);

    if (!matchesUser || !matchesOrg) {
      const target = userOrg && payload.userId ? `/${userOrg}/${payload.userId}` : '/';
      return { action: 'redirect', location: target };
    }
  }

  return { action: 'next' };
}

