import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';
import type { SEOCampaign, CampaignRequest } from '../../../lib/seo-types';
import {
  analyzeCompetitors,
  researchKeywords,
  generateLandingPageContent,
  generateLandingPageHTML,
} from '../../../lib/seo-agents';

export const prerender = false;

export const GET: APIRoute = async () => {
  const store = getStore({ name: 'seo-campaigns', consistency: 'strong' });
  const { blobs } = await store.list();
  const campaigns: SEOCampaign[] = [];

  for (const blob of blobs) {
    const data = await store.get(blob.key, { type: 'json' });
    if (data) campaigns.push(data as SEOCampaign);
  }

  campaigns.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return Response.json(campaigns);
};

export const POST: APIRoute = async ({ request }) => {
  const body = (await request.json()) as CampaignRequest;

  if (
    !body.niche ||
    !body.businessName ||
    !body.businessDescription ||
    !body.targetAudience ||
    !body.competitors?.length
  ) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const numberOfPages = Math.min(body.numberOfPages || 5, 20);
  const campaignId = `campaign-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const store = getStore({ name: 'seo-campaigns', consistency: 'strong' });
  const pagesStore = getStore({ name: 'seo-pages', consistency: 'strong' });

  const campaign: SEOCampaign = {
    id: campaignId,
    createdAt: new Date().toISOString(),
    status: 'researching',
    niche: body.niche,
    businessName: body.businessName,
    businessDescription: body.businessDescription,
    targetAudience: body.targetAudience,
    competitors: body.competitors,
    baseUrl: body.baseUrl || '',
  };

  await store.setJSON(campaignId, campaign);

  try {
    // Step 1: Competitor Analysis
    campaign.status = 'researching';
    await store.setJSON(campaignId, campaign);

    const competitorAnalysis = await analyzeCompetitors(body);
    campaign.competitorAnalysis = competitorAnalysis;
    await store.setJSON(campaignId, campaign);

    // Step 2: Keyword Research
    const keywords = await researchKeywords(body, competitorAnalysis, numberOfPages);
    campaign.keywords = keywords;
    await store.setJSON(campaignId, campaign);

    // Step 3: Content Generation
    campaign.status = 'generating';
    await store.setJSON(campaignId, campaign);

    const pages: typeof campaign.pages = [];
    for (const keyword of keywords) {
      const pageContent = await generateLandingPageContent(
        body,
        keyword,
        competitorAnalysis,
      );
      pages.push(pageContent);
    }
    campaign.pages = pages;
    await store.setJSON(campaignId, campaign);

    // Step 4: Generate HTML and publish
    campaign.status = 'publishing';
    await store.setJSON(campaignId, campaign);

    const publishedPages: string[] = [];
    for (const page of pages) {
      const html = generateLandingPageHTML(page, body.businessName);
      await pagesStore.set(page.slug, html, { metadata: { campaignId, title: page.title } });
      publishedPages.push(page.slug);
    }

    campaign.publishedPages = publishedPages;
    campaign.status = 'completed';
    await store.setJSON(campaignId, campaign);

    return Response.json(campaign);
  } catch (error) {
    campaign.status = 'failed';
    campaign.error = error instanceof Error ? error.message : 'Unknown error';
    await store.setJSON(campaignId, campaign);
    return Response.json(campaign, { status: 500 });
  }
};
