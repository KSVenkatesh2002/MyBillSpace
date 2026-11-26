import { NextResponse } from 'next/server';
import { taskService } from '@/lib/services/taskService';
import { getAuthUser } from '@/lib/auth';
import { dbService } from '@/lib/db/dbService';

async function resolveSessionContext() {
  const user = await getAuthUser();
  if (!user || !user.email) return null;
  const dbUser = await dbService.findUserByEmail(user.email);
  if (!dbUser || dbUser.isDeleted) return null;
  return {
    userId: dbUser._id?.toString() || user.userId || user.id,
    orgId: dbUser.organization?._id || dbUser.organization?.id || user.orgId || null,
    email: dbUser.email,
    name: dbUser.name || user.name || dbUser.email,
    role: dbUser.role || user.role || 'user',
  };
}

export async function GET(request, { params }) {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const result = await taskService.getTaskById(id, ctx);

    return NextResponse.json(result);
  } catch (error) {
    const status = error.message === 'Task not found' ? 404 :
                   error.message === 'Forbidden' ? 403 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

export async function POST(request, { params }) {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    if (body.action === 'addTimeEntry') {
      const result = await taskService.addTimeEntry(
        id,
        ctx.userId,
        ctx.name,
        body.entry
      );
      return NextResponse.json(result);
    } else if (body.action === 'deleteTimeEntry') {
      const result = await taskService.deleteTimeEntry(
        id,
        body.entryId,
        ctx.userId
      );
      return NextResponse.json(result);
    } else if (body.action === 'updateTimeEntry') {
      const result = await taskService.updateTimeEntry(
        id,
        body.entryId,
        ctx.userId,
        ctx.name,
        body.entry
      );
      return NextResponse.json(result);
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    const status = error.message === 'Task not found' ? 404 :
                   error.message === 'Forbidden' ? 403 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

export async function PATCH(request, { params }) {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const result = await taskService.updateTask(
      id,
      ctx.userId,
      ctx.name,
      body
    );

    return NextResponse.json(result);
  } catch (error) {
    const status = error.message === 'Task not found' ? 404 :
                   error.message === 'Forbidden' ? 403 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

export async function DELETE(request, { params }) {
  try {
    const ctx = await resolveSessionContext();
    if (!ctx) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const result = await taskService.deleteTask(id, ctx.userId);

    return NextResponse.json(result);
  } catch (error) {
    const status = error.message === 'Task not found' ? 404 :
                   error.message === 'Forbidden' ? 403 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
