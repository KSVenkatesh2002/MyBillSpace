/**
 * Single Source of Truth (SSOT) Configuration
 * All global site configuration and constants live here.
 */

export const CONFIG = {
  USE_NEW_UI: true, // Fallback flag to switch between old and new UI layouts
  SITE_NAME: 'My Bill Space',
  SITE_INITIAL: 'B',
  SITE_URL: 'https://mybillspace.vercel.app',
  SUBTITLE: 'Pro Desktop Edition',
  DESCRIPTION: 'Multi-User Task Management • Status Change Audit Logging • Timeframe & Project Text Exports',

  // Status Colors (Single Source of Truth)
  DEFAULT_STATUS_COLORS: {
    'not started': 'bg-zinc-500',
    'inprocess': 'bg-amber-500',
    'ready for dev': 'bg-cyan-500',
    'ready for code review': 'bg-purple-500',
    'code review done': 'bg-zinc-500',
    'ready for qa': 'bg-blue-500',
    'qa done': 'bg-zinc-500',
    'completed': 'bg-emerald-500',
    'complete': 'bg-emerald-500',
    'done': 'bg-emerald-500'
  },
  COLOR_OPTIONS: [
    { label: 'Gray', value: 'bg-zinc-500' },
    { label: 'Slate', value: 'bg-slate-500' },
    { label: 'Red', value: 'bg-red-500' },
    { label: 'Rose', value: 'bg-rose-500' },
    { label: 'Orange', value: 'bg-orange-500' },
    { label: 'Amber', value: 'bg-amber-500' },
    { label: 'Yellow', value: 'bg-yellow-500' },
    { label: 'Emerald', value: 'bg-emerald-500' },
    { label: 'Teal', value: 'bg-teal-500' },
    { label: 'Cyan', value: 'bg-cyan-500' },
    { label: 'Sky', value: 'bg-sky-500' },
    { label: 'Blue', value: 'bg-blue-500' },
    { label: 'Indigo', value: 'bg-indigo-500' },
    { label: 'Violet', value: 'bg-violet-500' },
    { label: 'Purple', value: 'bg-purple-500' },
    { label: 'Fuchsia', value: 'bg-fuchsia-500' },
    { label: 'Pink', value: 'bg-pink-500' }
  ],


  DEFAULT_DB_NAME: 'bill',
  JWT_COOKIE_NAME: 'auth_token',
  JWT_EXPIRY_DAYS: 7,

  // Fallback DB settings
  MOCK_USER: {
    username: 'admin',
    password: 'adminpassword', // Will be hashed or matched in memory
    name: 'Admin User',
    userId: 'mock-admin-id'
  }
};
