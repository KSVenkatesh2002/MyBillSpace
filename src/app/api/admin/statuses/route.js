import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { dbService } from '@/lib/db/dbService';

export async function GET(request) {
  try {
    const user = await getAuthUser();
    if (!user || !user.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await dbService.findUserByEmail(user.email);
    if (!dbUser || dbUser.isDeleted) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedOrgId = searchParams.get('orgId');

    const userOrgId = dbUser.organization?._id || dbUser.organization?.id || null;
    const targetOrgId = dbUser.role === 'superAdmin'
      ? (requestedOrgId || userOrgId || 'system_default')
      : (userOrgId || 'system_default');

    const statuses = await dbService.getStatuses(targetOrgId);
    return NextResponse.json({ success: true, statuses });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getAuthUser();
    if (!user || !user.email) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const dbUser = await dbService.findUserByEmail(user.email);
    if (!dbUser || dbUser.isDeleted) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (dbUser.role !== 'admin' && dbUser.role !== 'superAdmin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Admin access only.' },
        { status: 403 }
      );
    }

    const { statuses, orgId } = await request.json();

    let targetOrgId = 'system_default';
    if (dbUser.role === 'admin') {
      targetOrgId = dbUser.organization?._id || dbUser.organization?.id || 'system_default';
    } else if (dbUser.role === 'superAdmin') {
      targetOrgId = orgId || 'system_default';
    }

    if (!Array.isArray(statuses)) {
      return NextResponse.json(
        { success: false, error: 'Statuses must be an array.' },
        { status: 400 }
      );
    }

    const cleanedStatuses = statuses
      .map(s => s?.trim())
      .filter(s => s && s.length > 0);

    const updated = await dbService.saveStatuses(cleanedStatuses, targetOrgId);

    return NextResponse.json({
      success: true,
      statuses: updated
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
