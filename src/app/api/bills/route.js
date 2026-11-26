import { NextResponse } from 'next/server';
import { billService } from '@/lib/services/billService';
import { getAuthUser } from '@/lib/auth';
import { dbService } from '@/lib/db/dbService';

async function requireSuperAdmin() {
  const user = await getAuthUser();
  if (!user || !user.email) {
    return { error: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }) };
  }
  const dbUser = await dbService.findUserByEmail(user.email);
  if (!dbUser || dbUser.isDeleted) {
    return { error: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }) };
  }
  if (dbUser.role !== 'superAdmin') {
    return { error: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }) };
  }
  return { dbUser };
}

export async function GET() {
  try {
    const authCheck = await requireSuperAdmin();
    if (authCheck.error) return authCheck.error;

    const result = await billService.getBills();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authCheck = await requireSuperAdmin();
    if (authCheck.error) return authCheck.error;

    const body = await request.json();
    const result = await billService.createBill(body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const isValidationError = error.message.includes('Missing required');
    return NextResponse.json(
      { success: false, error: error.message },
      { status: isValidationError ? 400 : 500 }
    );
  }
}
