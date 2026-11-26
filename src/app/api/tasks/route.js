import { NextResponse } from 'next/server';
import { taskService } from '@/lib/services/taskService';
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
    const filters = {};
    for (const [key, value] of searchParams.entries()) {
      if (key !== 'page' && key !== 'limit') {
        filters[key] = value;
      }
    }

    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '15';

    const userRole = dbUser.role || 'user';

    // RBAC: Only admin or superAdmin can query organization-wide tasks
    if (filters.scope === 'org' && userRole !== 'admin' && userRole !== 'superAdmin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Organization-level scope requires admin access.' },
        { status: 403 }
      );
    }

    const userCtx = {
      userId: dbUser._id?.toString() || user.userId || user.id,
      orgId: dbUser.organization?._id || dbUser.organization?.id || user.orgId,
      email: dbUser.email,
      role: userRole
    };

    const result = await taskService.getTasks(
      userCtx,
      filters,
      { page, limit }
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getAuthUser();
    if (!user || !user.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized login required' }, { status: 401 });
    }

    const dbUser = await dbService.findUserByEmail(user.email);
    if (!dbUser || dbUser.isDeleted) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const result = await taskService.createTask(
      dbUser._id?.toString() || user.userId,
      dbUser.email,
      dbUser.name || user.name,
      body
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: error.message.includes('required') ? 400 : 500 }
    );
  }
}
