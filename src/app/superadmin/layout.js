import { requireSuperAdminAccess } from '@/lib/dal';
import SuperAdminShell from './SuperAdminShell';

export const dynamic = 'force-dynamic';

export default async function SuperAdminLayout({ children }) {
  await requireSuperAdminAccess();
  return <SuperAdminShell>{children}</SuperAdminShell>;
}
