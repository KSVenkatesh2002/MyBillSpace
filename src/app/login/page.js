'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/apiClient';
import { CONFIG } from '@/lib/config';
import { Eye, EyeOff, Mail } from 'lucide-react';

function LoginForm() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiClient.login(form.email, form.password);

      if (data.success) {
        const orgId = data.user?.orgId || '';
        const orgSlug = data.user?.orgSlug || '';
        const userId = data.user?.id;
        const role = data.user?.role;
        const requestedRedirect = searchParams.get('redirect') || '';
        const isSafeRedirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//');

        if (role === 'superAdmin') {
          router.push(isSafeRedirect ? requestedRedirect : '/superadmin');
        } else if (orgId && userId) {
          const allowedPrefixUuid = `/${orgId}/${userId}`;
          const allowedPrefixSlug = orgSlug ? `/${orgSlug}/${userId}` : '';
          const canHonorRedirect = isSafeRedirect && (
            requestedRedirect.startsWith(allowedPrefixUuid) ||
            (allowedPrefixSlug && requestedRedirect.startsWith(allowedPrefixSlug))
          );
          const defaultDest = role === 'admin' ? `${allowedPrefixUuid}/analytics` : allowedPrefixUuid;
          router.push(canHonorRedirect ? requestedRedirect : defaultDest);
        } else {
          setError('Your account is not linked to any organization.');
          setLoading(false);
          return;
        }
        router.refresh();
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="text-center mb-6">
          <Link href="/" className="inline-block h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center font-black text-white text-xl shadow-lg mb-4 mx-auto">
            {CONFIG.SITE_INITIAL}
          </Link>
          <h2 className="text-xl font-black text-white">Welcome Back</h2>
          <p className="text-xs text-zinc-400 mt-1">Access secure multi-user features</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/40 border border-rose-800/40 rounded-xl text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-300 font-semibold mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-black border border-zinc-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-orange-500 transition shadow-inner shadow-black/50"
                required
                autoComplete="off"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-300 font-semibold mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-black border border-zinc-800 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500"
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                title={showPassword ? "Hide Password" : "Show Password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs py-3 rounded-xl transition shadow-lg shadow-orange-600/20 disabled:opacity-55"
          >
            {loading ? 'Logging in...' : 'Login to Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs">
          <span className="text-zinc-400">Don&apos;t have an account?</span>{' '}
          <Link href="/register" className="text-orange-400 hover:underline font-semibold">
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
