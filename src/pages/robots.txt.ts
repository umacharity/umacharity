import type { APIRoute } from 'astro';
import project from '../../project.config.mjs';

export const GET: APIRoute = ({ site }) => {
  // Preview builds block every crawler.
  const body = project.preview
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${new URL(`${import.meta.env.BASE_URL}sitemap-index.xml`, site).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
