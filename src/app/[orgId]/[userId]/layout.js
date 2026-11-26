import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import { CONFIG } from '@/lib/config';
import { requireWorkspaceAccess } from '@/lib/dal';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children, taskModal, params }) {
  const { orgId, userId } = await params;
  await requireWorkspaceAccess(orgId, userId);

  if (CONFIG.USE_NEW_UI) {
    // New UI Layout (Sidebar based)
    return (
      <div className="min-h-screen bg-black text-slate-100 font-sans selection:bg-orange-500 selection:text-white flex">
        <Sidebar />
        <div className="flex-1 md:pl-64 flex flex-col min-h-screen overflow-x-hidden pt-14 md:pt-0">
          <div className="flex-1 w-full max-w-[1500px] mx-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-5">
            {children}
          </div>
          {taskModal}
        </div>
      </div>
    );
  }

  // Legacy UI Layout (Top-nav based)
  return (
    <div className="min-h-screen bg-black text-slate-100 font-sans selection:bg-orange-500 selection:text-white flex flex-col">
      <div className="sticky top-0 z-50 bg-black max-w-[1500px] w-full mx-auto px-3 sm:px-5 lg:px-6 pt-2.5">
        <Header />
      </div>
      <div className="flex-1 max-w-[1500px] w-full mx-auto px-3 sm:px-5 lg:px-6 pb-6">
        {children}
      </div>
      {taskModal}
    </div>
  );
}
