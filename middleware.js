/**
 * Host-level canonical redirects (Vercel Edge Middleware).
 * vercel.json redirects miss directory index routes such as /learn,
 * and a permanent vercel.json redirect is 308, not 301.
 *
 * - www → https://game2048.vip (308), keeping the path
 * - /learn /help /about /privacy /terms /contact → the same path with a trailing slash (301)
 *   www plus a slash-less directory collapses into one hop to the slashed apex URL.
 * Vercel upgrades HTTP to HTTPS on the same host before middleware runs, so
 * http://www.game2048.vip/ stays two hops (https://www, then this apex redirect).
 * http://game2048.vip/ and https://www.game2048.vip/ are each one hop.
 */
const TRAILING_SLASH_PATHS = new Set([
  '/learn',
  '/help',
  '/about',
  '/privacy',
  '/terms',
  '/contact',
]);

export default function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get('host') || '').toLowerCase();
  const isWww = host === 'www.game2048.vip' || host.startsWith('www.game2048.vip:');
  const needsSlash = TRAILING_SLASH_PATHS.has(url.pathname);

  if (!isWww && !needsSlash) {
    return;
  }

  url.protocol = 'https:';
  url.hostname = 'game2048.vip';
  url.port = '';
  if (needsSlash) {
    url.pathname += '/';
  }

  return Response.redirect(url.toString(), needsSlash ? 301 : 308);
}

export const config = {
  matcher: '/:path*',
};
