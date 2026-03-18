export interface CompetitorAnalysis {
  competitor: string;
  strengths: string[];
  weaknesses: string[];
  topKeywords: string[];
  contentGaps: string[];
  estimatedTraffic: string;
}

export interface KeywordData {
  keyword: string;
  searchIntent: 'informational' | 'navigational' | 'transactional' | 'commercial';
  difficulty: 'low' | 'medium' | 'high';
  relevanceScore: number;
  suggestedTitle: string;
  suggestedSlug: string;
}

export interface LandingPageContent {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  canonicalUrl: string;
  h1: string;
  heroSubtitle: string;
  sections: ContentSection[];
  faq: FAQItem[];
  cta: CTABlock;
  schema: Record<string, unknown>;
}

export interface ContentSection {
  heading: string;
  body: string;
  bulletPoints?: string[];
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface CTABlock {
  headline: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
}

export interface SEOCampaign {
  id: string;
  createdAt: string;
  status: 'pending' | 'researching' | 'generating' | 'publishing' | 'completed' | 'failed';
  niche: string;
  businessName: string;
  businessDescription: string;
  targetAudience: string;
  competitors: string[];
  baseUrl: string;
  competitorAnalysis?: CompetitorAnalysis[];
  keywords?: KeywordData[];
  pages?: LandingPageContent[];
  publishedPages?: string[];
  error?: string;
}

export interface CampaignRequest {
  niche: string;
  businessName: string;
  businessDescription: string;
  targetAudience: string;
  competitors: string[];
  baseUrl: string;
  numberOfPages: number;
}
