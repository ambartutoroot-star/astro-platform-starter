import { useState, useEffect } from 'react';
import type { SEOCampaign, CampaignRequest, CompetitorAnalysis, KeywordData, LandingPageContent } from '../../../lib/seo-types';

type AppView = 'form' | 'running' | 'results' | 'history';

export default function SEODashboard() {
  const [view, setView] = useState<AppView>('form');
  const [campaigns, setCampaigns] = useState<SEOCampaign[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<SEOCampaign | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<CampaignRequest>({
    niche: '',
    businessName: '',
    businessDescription: '',
    targetAudience: '',
    competitors: [''],
    baseUrl: '',
    numberOfPages: 5,
  });

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function loadCampaigns() {
    try {
      const res = await fetch('/api/seo/campaigns');
      if (res.ok) setCampaigns(await res.json());
    } catch { /* ignore */ }
  }

  function updateField(field: keyof CampaignRequest, value: string | number | string[]) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function updateCompetitor(index: number, value: string) {
    const competitors = [...formData.competitors];
    competitors[index] = value;
    setFormData((prev) => ({ ...prev, competitors }));
  }

  function addCompetitor() {
    setFormData((prev) => ({ ...prev, competitors: [...prev.competitors, ''] }));
  }

  function removeCompetitor(index: number) {
    if (formData.competitors.length <= 1) return;
    const competitors = formData.competitors.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, competitors }));
  }

  async function startCampaign() {
    setError(null);
    const filtered = { ...formData, competitors: formData.competitors.filter(Boolean) };
    if (!filtered.niche || !filtered.businessName || !filtered.businessDescription || !filtered.targetAudience || !filtered.competitors.length) {
      setError('Please fill in all required fields and add at least one competitor.');
      return;
    }

    setView('running');
    setActiveCampaign({ id: '', createdAt: new Date().toISOString(), status: 'researching', ...filtered, baseUrl: filtered.baseUrl || window.location.origin });

    try {
      const res = await fetch('/api/seo/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...filtered, baseUrl: filtered.baseUrl || window.location.origin }),
      });
      const campaign: SEOCampaign = await res.json();
      setActiveCampaign(campaign);
      if (campaign.status === 'completed') {
        setView('results');
        loadCampaigns();
      } else if (campaign.status === 'failed') {
        setError(campaign.error || 'Campaign failed');
        setView('results');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setView('form');
    }
  }

  async function viewCampaign(id: string) {
    try {
      const res = await fetch(`/api/seo/campaign?id=${id}`);
      if (res.ok) {
        const campaign: SEOCampaign = await res.json();
        setActiveCampaign(campaign);
        setView('results');
      }
    } catch { /* ignore */ }
  }

  async function deleteCampaign(id: string) {
    if (!confirm('Delete this campaign and all its published pages?')) return;
    try {
      await fetch(`/api/seo/campaign?id=${id}`, { method: 'DELETE' });
      loadCampaigns();
      if (activeCampaign?.id === id) { setActiveCampaign(null); setView('form'); }
    } catch { /* ignore */ }
  }

  return (
    <div style={{ maxWidth: '100%' }}>
      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <button onClick={() => setView('form')} className="btn" style={{ opacity: view === 'form' ? 1 : 0.6, fontSize: '0.875rem', padding: '0.5rem 1rem' }}>
          New Campaign
        </button>
        <button onClick={() => { setView('history'); loadCampaigns(); }} className="btn" style={{ opacity: view === 'history' ? 1 : 0.6, fontSize: '0.875rem', padding: '0.5rem 1rem' }}>
          Campaign History ({campaigns.length})
        </button>
        {activeCampaign && view === 'results' && (
          <button className="btn" style={{ opacity: 1, fontSize: '0.875rem', padding: '0.5rem 1rem' }}>
            Results
          </button>
        )}
      </div>

      {error && (
        <div style={{ background: 'rgba(220, 38, 38, 0.15)', border: '1px solid rgba(220, 38, 38, 0.3)', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1.5rem', color: '#fca5a5' }}>
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem', opacity: 0.7, cursor: 'pointer', background: 'none', border: 'none', color: 'inherit' }}>Dismiss</button>
        </div>
      )}

      {view === 'form' && <CampaignForm formData={formData} updateField={updateField} updateCompetitor={updateCompetitor} addCompetitor={addCompetitor} removeCompetitor={removeCompetitor} onSubmit={startCampaign} />}
      {view === 'running' && <RunningView campaign={activeCampaign} />}
      {view === 'results' && activeCampaign && <ResultsView campaign={activeCampaign} onBack={() => setView('form')} />}
      {view === 'history' && <HistoryView campaigns={campaigns} onView={viewCampaign} onDelete={deleteCampaign} />}
    </div>
  );
}

function CampaignForm({ formData, updateField, updateCompetitor, addCompetitor, removeCompetitor, onSubmit }: {
  formData: CampaignRequest;
  updateField: (field: keyof CampaignRequest, value: string | number | string[]) => void;
  updateCompetitor: (index: number, value: string) => void;
  addCompetitor: () => void;
  removeCompetitor: (index: number) => void;
  onSubmit: () => void;
}) {
  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.75rem', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '0.5rem', color: '#fff', fontSize: '0.95rem', outline: 'none',
  };
  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '0.375rem', fontWeight: 600, fontSize: '0.9rem' };

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>Launch SEO Campaign</h2>
      <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>Fill in your business details and the AI agents will handle competitor research, keyword analysis, content creation, and page publishing automatically.</p>

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
          <div>
            <label style={labelStyle}>Business Name *</label>
            <input style={inputStyle} value={formData.businessName} onChange={(e) => updateField('businessName', e.target.value)} placeholder="e.g. Acme Corp" />
          </div>
          <div>
            <label style={labelStyle}>Niche / Industry *</label>
            <input style={inputStyle} value={formData.niche} onChange={(e) => updateField('niche', e.target.value)} placeholder="e.g. Online Education, SaaS, E-commerce" />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Business Description *</label>
          <textarea style={{ ...inputStyle, minHeight: '5rem', resize: 'vertical' }} value={formData.businessDescription} onChange={(e) => updateField('businessDescription', e.target.value)} placeholder="Describe what your business does, your products/services, and unique value proposition..." />
        </div>

        <div>
          <label style={labelStyle}>Target Audience *</label>
          <input style={inputStyle} value={formData.targetAudience} onChange={(e) => updateField('targetAudience', e.target.value)} placeholder="e.g. Small business owners looking for accounting software" />
        </div>

        <div>
          <label style={labelStyle}>Base URL (optional)</label>
          <input style={inputStyle} value={formData.baseUrl} onChange={(e) => updateField('baseUrl', e.target.value)} placeholder="https://yourdomain.com (auto-detected if blank)" />
        </div>

        <div>
          <label style={labelStyle}>Competitors *</label>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>Add competitor websites or business names for analysis.</p>
          {formData.competitors.map((comp, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input style={inputStyle} value={comp} onChange={(e) => updateCompetitor(i, e.target.value)} placeholder={`Competitor ${i + 1} (e.g. competitor.com)`} />
              {formData.competitors.length > 1 && (
                <button onClick={() => removeCompetitor(i)} style={{ background: 'rgba(220,38,38,0.2)', border: 'none', color: '#fca5a5', borderRadius: '0.5rem', padding: '0 0.75rem', cursor: 'pointer', fontSize: '1.2rem' }}>x</button>
              )}
            </div>
          ))}
          <button onClick={addCompetitor} style={{ background: 'rgba(255,255,255,0.08)', border: '1px dashed rgba(255,255,255,0.2)', color: '#94a3b8', borderRadius: '0.5rem', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            + Add Competitor
          </button>
        </div>

        <div>
          <label style={labelStyle}>Number of Landing Pages</label>
          <select style={{ ...inputStyle, cursor: 'pointer' }} value={formData.numberOfPages} onChange={(e) => updateField('numberOfPages', parseInt(e.target.value))}>
            {[3, 5, 7, 10, 15, 20].map((n) => (
              <option key={n} value={n} style={{ background: '#2a4a66' }}>{n} pages</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ marginTop: '2rem' }}>
        <button onClick={onSubmit} className="btn btn-lg" style={{ width: '100%' }}>
          Launch AI SEO Campaign
        </button>
        <p style={{ color: '#64748b', fontSize: '0.8rem', textAlign: 'center', marginTop: '0.75rem' }}>
          This will run competitor analysis, keyword research, content generation, and publish all pages.
        </p>
      </div>
    </div>
  );
}

function RunningView({ campaign }: { campaign: SEOCampaign | null }) {
  const steps = [
    { key: 'researching', label: 'Analyzing Competitors', desc: 'AI agents are researching your competitors, identifying their strengths, weaknesses, and keyword strategies.' },
    { key: 'keywords', label: 'Researching Keywords', desc: 'Identifying high-value keyword opportunities based on competitor gaps and search intent.' },
    { key: 'generating', label: 'Creating Content', desc: 'Writing optimized landing page content with proper headings, FAQs, CTAs, and schema markup.' },
    { key: 'publishing', label: 'Publishing Pages', desc: 'Generating HTML templates and publishing landing pages with full SEO metadata.' },
  ];

  const statusIndex = campaign?.status === 'researching' ? 0 : campaign?.status === 'generating' ? 2 : campaign?.status === 'publishing' ? 3 : 0;

  return (
    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
      <div style={{ display: 'inline-block', width: '3rem', height: '3rem', border: '3px solid rgba(255,255,255,0.2)', borderTopColor: '#f67280', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1.5rem' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>AI Agents Working...</h2>
      <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>This typically takes 2-5 minutes depending on the number of pages.</p>

      <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'left' }}>
        {steps.map((step, i) => (
          <div key={step.key} style={{ display: 'flex', gap: '1rem', padding: '1rem 0', borderBottom: i < steps.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
            <div style={{
              width: '2rem', height: '2rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '0.8rem', fontWeight: 700,
              background: i < statusIndex ? 'rgba(34,197,94,0.2)' : i === statusIndex ? 'rgba(246,114,128,0.3)' : 'rgba(255,255,255,0.05)',
              color: i < statusIndex ? '#4ade80' : i === statusIndex ? '#f67280' : '#64748b',
              border: i === statusIndex ? '2px solid #f67280' : '2px solid transparent',
            }}>
              {i < statusIndex ? '\u2713' : i + 1}
            </div>
            <div>
              <div style={{ fontWeight: 600, color: i <= statusIndex ? '#fff' : '#64748b' }}>{step.label}</div>
              {i === statusIndex && <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.25rem' }}>{step.desc}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultsView({ campaign, onBack }: { campaign: SEOCampaign; onBack: () => void }) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Campaign Results</h2>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            {campaign.status === 'completed' ? `${campaign.publishedPages?.length || 0} pages generated and published` : `Status: ${campaign.status}`}
            {campaign.error && ` - Error: ${campaign.error}`}
          </p>
        </div>
        <button onClick={onBack} className="btn" style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>New Campaign</button>
      </div>

      {/* Competitor Analysis */}
      {campaign.competitorAnalysis?.length ? (
        <CollapsibleSection title="Competitor Analysis" count={campaign.competitorAnalysis.length} expanded={expandedSection === 'competitors'} onToggle={() => setExpandedSection(expandedSection === 'competitors' ? null : 'competitors')}>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {campaign.competitorAnalysis.map((c, i) => (
              <CompetitorCard key={i} competitor={c} />
            ))}
          </div>
        </CollapsibleSection>
      ) : null}

      {/* Keywords */}
      {campaign.keywords?.length ? (
        <CollapsibleSection title="Keyword Research" count={campaign.keywords.length} expanded={expandedSection === 'keywords'} onToggle={() => setExpandedSection(expandedSection === 'keywords' ? null : 'keywords')}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ textAlign: 'left', padding: '0.75rem 0.5rem', color: '#94a3b8', fontWeight: 600 }}>Keyword</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem 0.5rem', color: '#94a3b8', fontWeight: 600 }}>Intent</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem 0.5rem', color: '#94a3b8', fontWeight: 600 }}>Difficulty</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem 0.5rem', color: '#94a3b8', fontWeight: 600 }}>Relevance</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem 0.5rem', color: '#94a3b8', fontWeight: 600 }}>Slug</th>
                </tr>
              </thead>
              <tbody>
                {campaign.keywords.map((kw, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 500 }}>{kw.keyword}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}><IntentBadge intent={kw.searchIntent} /></td>
                    <td style={{ padding: '0.75rem 0.5rem' }}><DifficultyBadge difficulty={kw.difficulty} /></td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{kw.relevanceScore}/100</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: '#94a3b8', fontFamily: 'monospace', fontSize: '0.8rem' }}>/{kw.suggestedSlug}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CollapsibleSection>
      ) : null}

      {/* Published Pages */}
      {campaign.pages?.length ? (
        <CollapsibleSection title="Published Landing Pages" count={campaign.pages.length} expanded={expandedSection === 'pages' || expandedSection === null} onToggle={() => setExpandedSection(expandedSection === 'pages' ? null : 'pages')}>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {campaign.pages.map((page, i) => (
              <PageCard key={i} page={page} isPublished={campaign.publishedPages?.includes(page.slug) ?? false} />
            ))}
          </div>
        </CollapsibleSection>
      ) : null}
    </div>
  );
}

function HistoryView({ campaigns, onView, onDelete }: {
  campaigns: SEOCampaign[];
  onView: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (!campaigns.length) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 0', color: '#94a3b8' }}>
        <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No campaigns yet</p>
        <p style={{ fontSize: '0.9rem' }}>Create your first SEO campaign to get started.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>Campaign History</h2>
      <div style={{ display: 'grid', gap: '1rem' }}>
        {campaigns.map((c) => (
          <div key={c.id} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '0.75rem', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{c.businessName} - {c.niche}</div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                {new Date(c.createdAt).toLocaleDateString()} | {c.publishedPages?.length || 0} pages | <StatusBadge status={c.status} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={() => onView(c.id)} className="btn" style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>View</button>
              <button onClick={() => onDelete(c.id)} style={{ background: 'rgba(220,38,38,0.2)', border: 'none', color: '#fca5a5', borderRadius: '0.25rem', padding: '0.4rem 0.75rem', cursor: 'pointer', fontSize: '0.8rem' }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CollapsibleSection({ title, count, expanded, onToggle, children }: {
  title: string; count: number; expanded: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '0.75rem', marginBottom: '1rem', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
      <button onClick={onToggle} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1rem', fontWeight: 600 }}>
        <span>{title} <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: '0.9rem' }}>({count})</span></span>
        <span style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', fontSize: '0.8rem' }}>{'\u25BC'}</span>
      </button>
      {expanded && <div style={{ padding: '0 1.25rem 1.25rem' }}>{children}</div>}
    </div>
  );
}

function CompetitorCard({ competitor }: { competitor: CompetitorAnalysis }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '1rem' }}>
      <h4 style={{ fontWeight: 600, marginBottom: '0.75rem', color: '#f67280' }}>{competitor.competitor}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', fontSize: '0.85rem' }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '0.375rem', color: '#4ade80' }}>Strengths</div>
          <ul style={{ paddingLeft: '1rem', color: '#94a3b8' }}>{competitor.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '0.375rem', color: '#fbbf24' }}>Weaknesses</div>
          <ul style={{ paddingLeft: '1rem', color: '#94a3b8' }}>{competitor.weaknesses.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '0.375rem', color: '#60a5fa' }}>Top Keywords</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
            {competitor.topKeywords.map((kw, i) => (
              <span key={i} style={{ background: 'rgba(96,165,250,0.15)', color: '#93c5fd', padding: '0.125rem 0.5rem', borderRadius: '1rem', fontSize: '0.8rem' }}>{kw}</span>
            ))}
          </div>
        </div>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '0.375rem', color: '#c084fc' }}>Content Gaps</div>
          <ul style={{ paddingLeft: '1rem', color: '#94a3b8' }}>{competitor.contentGaps.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

function PageCard({ page, isPublished }: { page: LandingPageContent; isPublished: boolean }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h4 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{page.h1}</h4>
          <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#94a3b8' }}>/landing/{page.slug}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {isPublished && <span style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80', padding: '0.25rem 0.5rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>Published</span>}
          <a href={`/landing/${page.slug}`} target="_blank" rel="noopener noreferrer" className="btn" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>View Page</a>
          <a href={`/api/seo/page?slug=${page.slug}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Raw HTML</a>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', fontSize: '0.85rem' }}>
        <div>
          <div style={{ color: '#64748b', fontWeight: 600, marginBottom: '0.25rem' }}>Meta Title</div>
          <div style={{ color: '#94a3b8' }}>{page.metaTitle}</div>
        </div>
        <div>
          <div style={{ color: '#64748b', fontWeight: 600, marginBottom: '0.25rem' }}>Meta Description</div>
          <div style={{ color: '#94a3b8' }}>{page.metaDescription}</div>
        </div>
      </div>

      <div style={{ marginTop: '0.75rem' }}>
        <div style={{ color: '#64748b', fontWeight: 600, marginBottom: '0.25rem', fontSize: '0.85rem' }}>Content Sections</div>
        <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
          {page.sections.map((s, i) => (
            <span key={i} style={{ background: 'rgba(246,114,128,0.1)', color: '#f67280', padding: '0.125rem 0.5rem', borderRadius: '1rem', fontSize: '0.75rem' }}>{s.heading}</span>
          ))}
        </div>
      </div>

      {page.faq?.length > 0 && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#64748b' }}>
          {page.faq.length} FAQ items | {page.sections.length} sections | Schema markup included
        </div>
      )}
    </div>
  );
}

function IntentBadge({ intent }: { intent: string }) {
  const colors: Record<string, string> = {
    transactional: '#4ade80', commercial: '#fbbf24', informational: '#60a5fa', navigational: '#c084fc',
  };
  return <span style={{ color: colors[intent] || '#94a3b8', fontSize: '0.8rem', fontWeight: 500 }}>{intent}</span>;
}

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const colors: Record<string, string> = { low: '#4ade80', medium: '#fbbf24', high: '#f87171' };
  return <span style={{ color: colors[difficulty] || '#94a3b8', fontSize: '0.8rem', fontWeight: 500 }}>{difficulty}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { completed: '#4ade80', failed: '#f87171', researching: '#fbbf24', generating: '#60a5fa', publishing: '#c084fc', pending: '#94a3b8' };
  return <span style={{ color: colors[status] || '#94a3b8', fontWeight: 500 }}>{status}</span>;
}
