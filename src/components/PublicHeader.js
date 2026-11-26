'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CONFIG } from '@/lib/config';
import { apiClient } from '@/lib/apiClient';

export default function PublicHeader() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      try {
        const data = await apiClient.checkAuth();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      } catch (err) {}
      setLoading(false);
    }
    check();
  }, []);

  return (
    <header className="border-b border-zinc-900 bg-black/60 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="h-9 w-9 flex items-center justify-center transition-transform hover:scale-105">
            <Image src="/logo.png" alt="Logo" width={36} height={36} className="object-contain" />
          </Link>
          <Link href="/" className="text-md font-balmain font-semibold tracking-wider text-white hover:text-orange-400 transition">
            {CONFIG.SITE_NAME}
          </Link>
        </div>
        <nav className="flex items-center gap-4">
          {loading ? (
            <div className="h-8 w-20 bg-zinc-900 animate-pulse rounded-lg" />
          ) : currentUser ? (
            <Link
              href={
                currentUser.role === 'superAdmin'
                  ? '/superadmin'
                  : (currentUser.orgId
                      ? (currentUser.role === 'admin'
                          ? `/${currentUser.orgId}/${currentUser.userId || currentUser.id}/analytics`
                          : `/${currentUser.orgId}/${currentUser.userId || currentUser.id}`)
                      : '#')
              }
              className="bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-lg shadow-orange-600/25"
            >
              Go to App
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-zinc-450 hover:text-white text-xs font-bold px-3 py-2 rounded-xl transition">
                Sign In
              </Link>
              <Link href="/register" className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold px-4 py-2 rounded-xl transition hidden sm:inline-block">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
