import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';
import type { SEOCampaign } from '../../../lib/seo-types';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const campaignId = url.searchParams.get('id');
  if (!campaignId) {
    return Response.json({ error: 'Campaign ID required' }, { status: 400 });
  }

  const store = getStore({ name: 'seo-campaigns', consistency: 'strong' });
  const campaign = await store.get(campaignId, { type: 'json' });

  if (!campaign) {
    return Response.json({ error: 'Campaign not found' }, { status: 404 });
  }

  return Response.json(campaign as SEOCampaign);
};

export const DELETE: APIRoute = async ({ url }) => {
  const campaignId = url.searchParams.get('id');
  if (!campaignId) {
    return Response.json({ error: 'Campaign ID required' }, { status: 400 });
  }

  const store = getStore({ name: 'seo-campaigns', consistency: 'strong' });
  const campaign = (await store.get(campaignId, { type: 'json' })) as SEOCampaign | null;

  if (campaign?.publishedPages?.length) {
    const pagesStore = getStore({ name: 'seo-pages', consistency: 'strong' });
    for (const slug of campaign.publishedPages) {
      await pagesStore.delete(slug);
    }
  }

  await store.delete(campaignId);
  return Response.json({ success: true });
};
