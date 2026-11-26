import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { dbService } from '@/lib/db/dbService';
import { normalizeWeekStartDay } from '@/lib/utils/weekUtils';

const DEFAULT_ENABLED_FIELDS = {
  allocatedHours: true,
  billedHours: true,
  actualHours: true,
  project: true,
  clickupId: true,
  weekStartDay: 0,
};

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !authUser.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await dbService.findUserByEmail(authUser.email);
    if (!user || user.isDeleted || !user.organization) {
      return NextResponse.json({ success: false, error: 'User organization not found' }, { status: 404 });
    }

    const enabledFields = {
      ...DEFAULT_ENABLED_FIELDS,
      ...(user.organization.enabledFields || {}),
      weekStartDay: normalizeWeekStartDay(user.organization.enabledFields?.weekStartDay),
    };

    return NextResponse.json({
      success: true,
      organization: {
        id: user.organization._id || user.organization.id,
        name: user.organization.name,
        slug: user.organization.slug,
        dynamicFields: user.organization.dynamicFields || [],
        enabledFields
      }
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser || !authUser.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await dbService.findUserByEmail(authUser.email);
    if (!user || user.isDeleted) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'admin' && user.role !== 'superAdmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { dynamicFields, enabledFields } = body;

    if (dynamicFields !== undefined) {
      if (!Array.isArray(dynamicFields)) {
        return NextResponse.json({ success: false, error: 'Invalid dynamic fields structure' }, { status: 400 });
      }

      for (const field of dynamicFields) {
        if (!field.name || !field.label || !field.type) {
          return NextResponse.json({ success: false, error: 'Fields must contain name, label and type' }, { status: 400 });
        }
        if (!['dropdown', 'pill', 'text', 'toggle', 'checkbox'].includes(field.type)) {
          return NextResponse.json({ success: false, error: `Unsupported field type: ${field.type}` }, { status: 400 });
        }
      }
    }

    if (!user.organization) {
      return NextResponse.json({ success: false, error: 'User organization not found' }, { status: 404 });
    }

    const existingEnabled = user.organization.enabledFields || {};
    let nextEnabled = enabledFields !== undefined
      ? { ...DEFAULT_ENABLED_FIELDS, ...existingEnabled, ...enabledFields }
      : { ...DEFAULT_ENABLED_FIELDS, ...existingEnabled };

    if (nextEnabled.weekStartDay !== undefined) {
      const parsedDay = Number(nextEnabled.weekStartDay);
      if (!Number.isInteger(parsedDay) || parsedDay < 0 || parsedDay > 6) {
        return NextResponse.json({ success: false, error: 'weekStartDay must be an integer between 0 and 6' }, { status: 400 });
      }
      nextEnabled = { ...nextEnabled, weekStartDay: parsedDay };
    }

    const orgId = user.organization._id || user.organization.id;
    const updatedOrg = await dbService.updateOrganizationConfig(orgId, dynamicFields, nextEnabled);

    return NextResponse.json({
      success: true,
      dynamicFields: updatedOrg.dynamicFields,
      enabledFields: {
        ...DEFAULT_ENABLED_FIELDS,
        ...(updatedOrg.enabledFields || {}),
        weekStartDay: normalizeWeekStartDay(updatedOrg.enabledFields?.weekStartDay),
      }
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
