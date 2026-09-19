import { Geist, Geist_Mono, Jost } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

import { CONFIG } from "@/lib/config";

export const metadata = {
  metadataBase: new URL(CONFIG.SITE_URL),
  title: {
    default: `${CONFIG.SITE_NAME} | Task Management & Billing Analytics`,
    template: `%s | ${CONFIG.SITE_NAME}`,
  },
  description: `${CONFIG.SITE_NAME} - Cloud-native multi-user task management, developer time tracking, status audit logging, and billing reports.`,
  keywords: [
    'My Bill Space',
    'mybillspace',
    'my bill space',
    'billing management',
    'time tracking',
    'task management',
    'developer billing',
    'project archive',
    'work audit logging'
  ],
  authors: [{ name: 'My Bill Space Team' }],
  creator: 'My Bill Space',
  publisher: 'My Bill Space',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: `${CONFIG.SITE_NAME} | Task Management & Billing Analytics`,
    description: `${CONFIG.SITE_NAME} - Cloud-native multi-user task management, developer time tracking, and billing reports.`,
    url: CONFIG.SITE_URL,
    siteName: CONFIG.SITE_NAME,
    images: [
      {
        url: '/logo.png',
        width: 800,
        height: 600,
        alt: `${CONFIG.SITE_NAME} Logo`,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${CONFIG.SITE_NAME} | Task Management & Billing Analytics`,
    description: `${CONFIG.SITE_NAME} - Cloud-native multi-user task management and billing reports.`,
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

import { ReduxProvider } from "@/lib/store/ReduxProvider";
import TanstackProvider from "@/lib/providers/TanstackProvider";

export default function RootLayout({ children, authModal }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${jost.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-black text-slate-100" suppressHydrationWarning>
        <TanstackProvider>
          <ReduxProvider>
            {children}
            {authModal}
          </ReduxProvider>
        </TanstackProvider>
      </body>
    </html>
  );
}
