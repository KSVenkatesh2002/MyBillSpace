import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getAuthUser } from './auth';
import { dbService } from './db/dbService';

export const getVerifiedSessionUser = cache(async () => {
  const authUser = await getAuthUser();
  if (!authUser || !authUser.email) {
    return null;
  }

  const dbUser = await dbService.findUserByEmail(authUser.email);
  if (!dbUser || dbUser.isDeleted) {
    return null;
  }

  const orgUuid = dbUser.organization?._id || dbUser.organization?.id || null;
  const orgSlug = dbUser.organization?.slug || dbUser.orgId || null;

  return {
    id: dbUser._id.toString(),
    userId: dbUser._id.toString(),
    email: dbUser.email,
    name: dbUser.name,
    role: dbUser.role || 'user',
    orgId: orgUuid ? orgUuid.toString() : (orgSlug ? orgSlug.toString() : ''),
    orgSlug: orgSlug ? orgSlug.toString() : '',
    organization: dbUser.organization || null,
  };
});

export async function requireWorkspaceAccess(orgId, userId) {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(`/${orgId}/${userId}`)}`);
  }

  const realOrgSegment = user.orgId || user.orgSlug;
  const isOwner = user.id === userId;
  const isMatchingOrg = Boolean(
    orgId && (orgId === user.orgId || (user.orgSlug && orgId === user.orgSlug))
  );

  if (user.role === 'superAdmin') {
    if (isOwner && (!orgId || isMatchingOrg || !realOrgSegment)) {
      return user;
    }
    redirect(realOrgSegment ? `/${realOrgSegment}/${user.id}` : '/superadmin');
  }

  if (!realOrgSegment) {
    redirect('/');
  }

  if (!isOwner || !isMatchingOrg) {
    redirect(`/${realOrgSegment}/${user.id}`);
  }

  return user;
}

export async function requireSuperAdminAccess() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect('/login?redirect=/superadmin');
  }

  if (user.role !== 'superAdmin') {
    const realOrgSegment = user.orgId || user.orgSlug;
    redirect(realOrgSegment ? `/${realOrgSegment}/${user.id}` : '/');
  }

  return user;
}

