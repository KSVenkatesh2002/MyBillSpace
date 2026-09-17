'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Settings, 
  LogOut, 
  FileText,
  Menu,
  X
} from 'lucide-react';
import { logout } from '@/lib/store/authSlice';
import { CONFIG } from '@/lib/config';
import FilterControls from './FilterControls';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.auth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeOrgId = params?.orgId || currentUser?.orgId || 'Org';
  const activeUserId = params?.userId || currentUser?.userId || currentUser?.id;
  const basePath = (activeOrgId && activeUserId) ? `/${activeOrgId}/${activeUserId}` : '';

  const handleLogout = async () => {
    await dispatch(logout()).unwrap();
    router.push('/');
  };

  const navItems = [
    { label: 'Dashboard', href: basePath || '/', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Projects', href: `${basePath}/projects`, icon: <FolderKanban className="w-4 h-4" /> },
    { label: 'Reports', href: `${basePath}/reports`, icon: <FileText className="w-4 h-4" /> },
    { label: 'Settings', href: `${basePath}/profile`, icon: <Settings className="w-4 h-4" /> }
  ];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-[#0a0a0a] border-b border-zinc-800 px-3.5 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-orange-600 flex items-center justify-center text-white font-bold text-xs shadow-md">
            B
          </div>
          <span className="text-white font-bold text-xs tracking-wide">{CONFIG.SITE_NAME}</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Backdrop for Mobile */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Aside */}
      <aside className={`w-60 bg-[#0a0a0a] border-r border-zinc-800/80 h-screen flex flex-col fixed left-0 top-0 z-50 transition-transform duration-200 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}>
        {/* Brand & Org */}
        <div className="p-4 pb-3 border-b border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-orange-600 flex items-center justify-center text-white font-bold text-xs shadow-md shadow-orange-600/20">
              B
            </div>
            <div>
              <h1 className="text-white font-bold text-xs tracking-wide">{CONFIG.SITE_NAME}</h1>
              <p className="text-[9px] text-zinc-500 font-medium uppercase tracking-widest">{activeOrgId}</p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden text-zinc-500 hover:text-zinc-300 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1 custom-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg transition font-medium text-xs ${
                  isActive 
                    ? 'bg-orange-500/10 text-orange-400 font-bold border border-orange-500/20' 
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}

          {/* Global Filters */}
          {pathname === basePath && (
            <div className="mt-5 pt-3 border-t border-zinc-800/80">
              <h3 className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 px-2">Filters</h3>
              <div className="px-0.5">
                <FilterControls isSidebar={true} />
              </div>
            </div>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-zinc-800/80">
          <div className="flex items-center gap-2.5 px-1 py-1 mb-1.5">
            <img 
              src={currentUser?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80"} 
              alt="User" 
              className="w-7 h-7 rounded-full object-cover border border-zinc-700 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{currentUser?.name || 'User'}</p>
              <p className="text-[9px] text-zinc-500 truncate">{currentUser?.email || activeUserId}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-2 py-1 rounded-lg transition text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 text-xs font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
