// Serves the CMS config. JSON is valid YAML, so Sveltia reads it as config.yml.
import type { APIRoute } from 'astro';
import { buildCmsConfig } from '../../cms/config';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildCmsConfig(), null, 2), {
    headers: { 'Content-Type': 'text/yaml; charset=utf-8' },
  });
