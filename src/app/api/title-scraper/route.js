import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';

function isBlockedHostname(hostname) {
  const host = (hostname || '').toLowerCase();
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (host === '0.0.0.0' || host === '::1' || host === '169.254.169.254') return true;
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  return false;
}

export async function GET(request) {
  try {
    const user = await getAuthUser();
    if (!user || !user.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');

    if (!url) {
      return NextResponse.json({ success: false, error: 'Valid URL is required' }, { status: 400 });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json({ success: false, error: 'Valid URL is required' }, { status: 400 });
    }

    if ((parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') || isBlockedHostname(parsedUrl.hostname)) {
      return NextResponse.json({ success: false, error: 'Forbidden target URL' }, { status: 400 });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json({ success: false, error: 'Failed to fetch the target page' });
    }

    const html = await response.text();
    const match = html.match(/<title>([^<]*)<\/title>/i);
    const title = match ? match[1].trim() : '';

    return NextResponse.json({
      success: true,
      title: title.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message });
  }
}
