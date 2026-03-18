import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const slug = url.searchParams.get('slug');
  if (!slug) {
    return Response.json({ error: 'Slug parameter required' }, { status: 400 });
  }

  const pagesStore = getStore({ name: 'seo-pages', consistency: 'strong' });
  const html = await pagesStore.get(slug, { type: 'text' });

  if (!html) {
    return Response.json({ error: 'Page not found' }, { status: 404 });
  }

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
};
