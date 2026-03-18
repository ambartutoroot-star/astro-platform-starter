import Anthropic from '@anthropic-ai/sdk';
import type {
  CompetitorAnalysis,
  KeywordData,
  LandingPageContent,
  CampaignRequest,
} from './seo-types';

function getClient(): Anthropic {
  return new Anthropic();
}

export async function analyzeCompetitors(
  request: CampaignRequest,
): Promise<CompetitorAnalysis[]> {
  const client = getClient();

  const prompt = `You are an expert SEO analyst. Analyze the following competitors in the "${request.niche}" niche.

Business: ${request.businessName}
Description: ${request.businessDescription}
Target Audience: ${request.targetAudience}
Competitors: ${request.competitors.join(', ')}

For each competitor, provide a detailed analysis. Return ONLY valid JSON (no markdown, no code fences) in this exact format:
[
  {
    "competitor": "competitor name or domain",
    "strengths": ["strength 1", "strength 2", "strength 3"],
    "weaknesses": ["weakness 1", "weakness 2"],
    "topKeywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5"],
    "contentGaps": ["gap 1", "gap 2", "gap 3"],
    "estimatedTraffic": "estimated monthly traffic range"
  }
]

Be thorough and realistic in your analysis. Focus on actionable SEO insights.`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = message.content[0].type === 'text' ? message.content[0].text : '';
  return JSON.parse(text) as CompetitorAnalysis[];
}

export async function researchKeywords(
  request: CampaignRequest,
  competitorAnalysis: CompetitorAnalysis[],
  numberOfPages: number,
): Promise<KeywordData[]> {
  const client = getClient();

  const allCompetitorKeywords = competitorAnalysis.flatMap((c) => c.topKeywords);
  const contentGaps = competitorAnalysis.flatMap((c) => c.contentGaps);

  const prompt = `You are an expert SEO keyword researcher. Based on the following information, generate exactly ${numberOfPages} high-value keyword targets for landing pages.

Business: ${request.businessName}
Niche: ${request.niche}
Description: ${request.businessDescription}
Target Audience: ${request.targetAudience}
Competitor Keywords: ${allCompetitorKeywords.join(', ')}
Content Gaps Found: ${contentGaps.join(', ')}

Requirements:
- Each keyword should be a unique landing page opportunity
- Mix of search intents (transactional, commercial, informational)
- Focus on long-tail keywords with lower competition where possible
- Each keyword must have a suggested URL slug (lowercase, hyphens, no special chars)
- Relevance score from 1-100

Return ONLY valid JSON (no markdown, no code fences) in this exact format:
[
  {
    "keyword": "the target keyword phrase",
    "searchIntent": "transactional",
    "difficulty": "low",
    "relevanceScore": 85,
    "suggestedTitle": "Page Title for This Keyword",
    "suggestedSlug": "keyword-phrase-slug"
  }
]

Generate exactly ${numberOfPages} keywords. Make them diverse and strategically valuable.`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = message.content[0].type === 'text' ? message.content[0].text : '';
  return JSON.parse(text) as KeywordData[];
}

export async function generateLandingPageContent(
  request: CampaignRequest,
  keyword: KeywordData,
  competitorAnalysis: CompetitorAnalysis[],
): Promise<LandingPageContent> {
  const client = getClient();

  const prompt = `You are an expert SEO content writer and conversion optimization specialist. Create a complete, high-quality landing page for the following keyword.

Business: ${request.businessName}
Description: ${request.businessDescription}
Target Audience: ${request.targetAudience}
Niche: ${request.niche}
Base URL: ${request.baseUrl}

Target Keyword: "${keyword.keyword}"
Search Intent: ${keyword.searchIntent}
Suggested Slug: ${keyword.suggestedSlug}

Competitor insights: ${JSON.stringify(competitorAnalysis.map((c) => ({ competitor: c.competitor, gaps: c.contentGaps })))}

Create a comprehensive landing page. Return ONLY valid JSON (no markdown, no code fences) in this exact format:
{
  "slug": "${keyword.suggestedSlug}",
  "title": "Browser tab title (50-60 chars)",
  "metaTitle": "SEO meta title (50-60 chars, include primary keyword)",
  "metaDescription": "Compelling meta description (150-160 chars, include keyword, call to action)",
  "ogTitle": "Open Graph title for social sharing",
  "ogDescription": "Open Graph description for social sharing",
  "canonicalUrl": "${request.baseUrl}/${keyword.suggestedSlug}",
  "h1": "Main heading (include primary keyword naturally)",
  "heroSubtitle": "Compelling subtitle that supports the H1 (1-2 sentences)",
  "sections": [
    {
      "heading": "Section H2 heading (use related keywords)",
      "body": "2-3 paragraphs of valuable, well-written content. Use natural language, avoid keyword stuffing. Include relevant information that serves the search intent.",
      "bulletPoints": ["Key point 1", "Key point 2", "Key point 3"]
    },
    {
      "heading": "Another section heading",
      "body": "More detailed content covering another angle of the topic.",
      "bulletPoints": ["Benefit 1", "Benefit 2", "Benefit 3"]
    },
    {
      "heading": "Why Choose ${request.businessName}",
      "body": "Content about the business's unique value proposition.",
      "bulletPoints": ["USP 1", "USP 2", "USP 3"]
    }
  ],
  "faq": [
    {
      "question": "Frequently asked question related to the keyword?",
      "answer": "Detailed, helpful answer (2-3 sentences)."
    },
    {
      "question": "Another relevant question?",
      "answer": "Another helpful answer."
    },
    {
      "question": "Third question targeting related search queries?",
      "answer": "Comprehensive answer."
    }
  ],
  "cta": {
    "headline": "Strong call to action headline",
    "description": "Supporting text that motivates action",
    "buttonText": "Action Button Text",
    "buttonUrl": "#contact"
  },
  "schema": {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Page name",
    "description": "Page description",
    "provider": {
      "@type": "Organization",
      "name": "${request.businessName}"
    }
  }
}

Requirements:
- Content must be original, valuable, and well-written
- Naturally integrate the target keyword and related terms
- Content should genuinely help the target audience
- Include at least 3 content sections with substantial text
- FAQ questions should target "People Also Ask" type queries
- Schema markup should be valid and complete
- All meta tags should be optimized for CTR`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 8192,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = message.content[0].type === 'text' ? message.content[0].text : '';
  return JSON.parse(text) as LandingPageContent;
}

export function generateLandingPageHTML(
  page: LandingPageContent,
  businessName: string,
): string {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const sectionsHTML = page.sections
    .map(
      (section) => `
    <section class="page-section">
      <h2>${escapeHTML(section.heading)}</h2>
      <div class="section-body">${escapeHTML(section.body).replace(/\n/g, '<br>')}</div>
      ${
        section.bulletPoints?.length
          ? `<ul class="bullet-list">${section.bulletPoints.map((bp) => `<li>${escapeHTML(bp)}</li>`).join('')}</ul>`
          : ''
      }
    </section>`,
    )
    .join('');

  const faqHTML = page.faq
    .map(
      (item) => `
    <div class="faq-item">
      <h3 class="faq-question">${escapeHTML(item.question)}</h3>
      <p class="faq-answer">${escapeHTML(item.answer)}</p>
    </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHTML(page.metaTitle)}</title>
  <meta name="description" content="${escapeAttr(page.metaDescription)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${escapeAttr(page.canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeAttr(page.ogTitle)}">
  <meta property="og:description" content="${escapeAttr(page.ogDescription)}">
  <meta property="og:url" content="${escapeAttr(page.canonicalUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeAttr(page.ogTitle)}">
  <meta name="twitter:description" content="${escapeAttr(page.ogDescription)}">
  <script type="application/ld+json">${JSON.stringify(page.schema)}</script>
  <script type="application/ld+json">${JSON.stringify(faqSchema)}</script>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --primary: #f67280;
      --primary-dark: #e05a6a;
      --bg-dark: #355c7d;
      --bg-darker: #2a4a66;
      --text-light: #ffffff;
      --text-muted: #c0d0e0;
      --section-bg: rgba(255,255,255,0.05);
      --max-width: 800px;
    }
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; background: var(--bg-dark); color: var(--text-light); line-height: 1.7; }
    .hero { padding: 5rem 1.5rem 4rem; text-align: center; background: linear-gradient(135deg, var(--bg-darker) 0%, var(--bg-dark) 100%); }
    .hero h1 { font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 800; letter-spacing: -0.02em; margin-bottom: 1rem; }
    .hero .subtitle { font-size: 1.2rem; color: var(--text-muted); max-width: 600px; margin: 0 auto; }
    .container { max-width: var(--max-width); margin: 0 auto; padding: 0 1.5rem; }
    .page-section { padding: 3rem 0; }
    .page-section h2 { font-size: 1.75rem; font-weight: 700; margin-bottom: 1rem; color: var(--primary); }
    .section-body { color: var(--text-muted); margin-bottom: 1.5rem; }
    .bullet-list { list-style: none; padding: 0; }
    .bullet-list li { padding: 0.5rem 0 0.5rem 1.5rem; position: relative; color: var(--text-muted); }
    .bullet-list li::before { content: ''; position: absolute; left: 0; top: 50%; width: 8px; height: 8px; background: var(--primary); border-radius: 50%; transform: translateY(-50%); }
    .faq-section { padding: 3rem 0; }
    .faq-section h2 { font-size: 1.75rem; font-weight: 700; margin-bottom: 2rem; color: var(--primary); text-align: center; }
    .faq-item { background: var(--section-bg); border-radius: 0.75rem; padding: 1.5rem; margin-bottom: 1rem; }
    .faq-question { font-size: 1.1rem; font-weight: 600; margin-bottom: 0.5rem; }
    .faq-answer { color: var(--text-muted); }
    .cta-section { text-align: center; padding: 4rem 1.5rem; background: linear-gradient(135deg, var(--bg-darker) 0%, var(--bg-dark) 100%); margin-top: 2rem; }
    .cta-section h2 { font-size: 2rem; font-weight: 800; margin-bottom: 1rem; }
    .cta-section p { color: var(--text-muted); margin-bottom: 2rem; font-size: 1.1rem; }
    .cta-button { display: inline-block; padding: 1rem 2.5rem; background: var(--primary); color: #101828; font-weight: 700; font-size: 1.1rem; border-radius: 0.5rem; text-decoration: none; transition: background 0.2s; }
    .cta-button:hover { background: var(--primary-dark); }
    .site-footer { text-align: center; padding: 2rem 1.5rem; color: var(--text-muted); font-size: 0.9rem; border-top: 1px solid rgba(255,255,255,0.1); }
    .breadcrumb { padding: 1rem 1.5rem; font-size: 0.9rem; color: var(--text-muted); }
    .breadcrumb a { color: var(--primary); text-decoration: none; }
    @media (max-width: 640px) { .hero { padding: 3rem 1.5rem 2.5rem; } .page-section { padding: 2rem 0; } }
  </style>
</head>
<body>
  <nav class="breadcrumb">
    <div class="container">
      <a href="/">Home</a> &rsaquo; <span>${escapeHTML(page.title)}</span>
    </div>
  </nav>
  <header class="hero">
    <div class="container">
      <h1>${escapeHTML(page.h1)}</h1>
      <p class="subtitle">${escapeHTML(page.heroSubtitle)}</p>
    </div>
  </header>
  <main class="container">
    ${sectionsHTML}
    <section class="faq-section">
      <h2>Frequently Asked Questions</h2>
      ${faqHTML}
    </section>
  </main>
  <section class="cta-section">
    <div class="container">
      <h2>${escapeHTML(page.cta.headline)}</h2>
      <p>${escapeHTML(page.cta.description)}</p>
      <a href="${escapeAttr(page.cta.buttonUrl)}" class="cta-button">${escapeHTML(page.cta.buttonText)}</a>
    </div>
  </section>
  <footer class="site-footer">
    <div class="container">
      <p>&copy; ${new Date().getFullYear()} ${escapeHTML(businessName)}. All rights reserved.</p>
    </div>
  </footer>
</body>
</html>`;
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, '&quot;').replace(/&/g, '&amp;');
}
