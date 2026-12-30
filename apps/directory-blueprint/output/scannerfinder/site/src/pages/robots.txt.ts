import type { APIRoute } from 'astro';
import { loadSite } from '../lib/load.mjs';
// /claim/ sits behind a Cloudflare Managed Challenge: people pass, crawlers get a 403 on every claim link.
export const GET: APIRoute = () => {
  const site = loadSite();
  return new Response(`User-agent: *\nAllow: /\nDisallow: /claim/\n\nSitemap: https://${site.domain}/sitemap-index.xml\n`, { headers: { 'Content-Type': 'text/plain' } });
};
