import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  GitBranch,
  Lock,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Sun,
  Unlock,
} from 'lucide-react';
import { DEFAULT_ARCHIVE, syncFromGitHubAndDevTo } from './data/defaultArchive';
import type { AiSynthesis, ArchiveData, MilestoneCategory } from './types/archive';
import './App.css';

type TabKey = 'overview' | 'timeline' | 'capsule' | 'ai';
type ThemePref = 'light dark' | 'light' | 'dark';

function renderInlineMarkdown(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return <em key={idx}>{token.slice(1, -1)}</em>;
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'var(--bg-subtle, rgba(128,128,128,0.14))',
            fontSize: '0.85em',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  // Normalize inline bullet markers like ": * **Item**" onto new lines
  const normalized = text.replace(/([:.?!])\s+\*\s+/g, '$1\n- ').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  const blocks: Array<{ type: 'p'; text: string } | { type: 'ul'; items: string[] }> = [];
  for (const line of lines) {
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'ul') last.items.push(bulletMatch[1]);
      else blocks.push({ type: 'ul', items: [bulletMatch[1]] });
    } else {
      blocks.push({ type: 'p', text: line });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, lineHeight: 1.6 }}>
      {blocks.map((block, i) =>
        block.type === 'ul' ? (
          <ul
            key={i}
            style={{
              margin: 0,
              paddingLeft: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {block.items.map((item, j) => (
              <li key={j}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={i} style={{ margin: 0 }}>
            {renderInlineMarkdown(block.text)}
          </p>
        ),
      )}
    </div>
  );
}

const STORAGE_KEY = 'dev_2026_archive_v1';

export function App() {
  const [archive, setArchive] = useState<ArchiveData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ArchiveData;
    } catch {
      // ignore
    }
    return DEFAULT_ARCHIVE;
  });

  const [tab, setTab] = useState<TabKey>('overview');
  const [theme, setTheme] = useState<ThemePref>(() => {
    const val = localStorage.getItem('archive-color-scheme');
    return val === 'light' || val === 'dark' ? val : 'light dark';
  });

  const [ghInput, setGhInput] = useState(archive.githubUsername);
  const [devInput, setDevInput] = useState(archive.devtoUsername);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // Timeline add form
  const [filterCat, setFilterCat] = useState<'All' | MilestoneCategory>('All');
  const [mMonth, setMMonth] = useState('Dec 2026');
  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState<MilestoneCategory>('Shipped');
  const [mSummary, setMSummary] = useState('');

  // Gemini AI Studio
  const [synthesis, setSynthesis] = useState<AiSynthesis | null>(null);
  const [synthesizing, setSynthesizing] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));
    } catch {
      // ignore
    }
  }, [archive]);

  const cycleTheme = () => {
    const next: ThemePref =
      theme === 'light dark' ? 'dark' : theme === 'dark' ? 'light' : 'light dark';
    setTheme(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', next);
    if (next === 'light dark') localStorage.removeItem('archive-color-scheme');
    else localStorage.setItem('archive-color-scheme', next);
  };

  const topLanguages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of archive.repos) {
      counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [archive.repos]);

  const totalStars = useMemo(
    () => archive.repos.reduce((acc, r) => acc + r.stars, 0),
    [archive.repos],
  );

  const maxActivity = useMemo(
    () => Math.max(1, ...archive.monthlyActivity.map((m) => m.contributions)),
    [archive.monthlyActivity],
  );

  const handleSync = async (e: FormEvent) => {
    e.preventDefault();
    if (!ghInput.trim() && !devInput.trim()) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      const synced = await syncFromGitHubAndDevTo(ghInput, devInput);
      setArchive((prev) => ({
        ...prev,
        ownerName: synced.ownerName ?? prev.ownerName,
        githubUsername: ghInput.trim(),
        devtoUsername: devInput.trim(),
        repos: synced.repos && synced.repos.length > 0 ? synced.repos : prev.repos,
        articles:
          synced.articles && synced.articles.length > 0 ? synced.articles : prev.articles,
      }));
      setSyncMsg('Synced public GitHub & DEV.to data.');
    } catch {
      setSyncMsg('Could not fetch one or more public profiles.');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mSummary.trim()) return;
    setArchive((prev) => ({
      ...prev,
      milestones: [
        {
          id: `m-${Date.now()}`,
          month: mMonth.trim() || 'Dec 2026',
          title: mTitle.trim(),
          category: mCat,
          summary: mSummary.trim(),
        },
        ...prev.milestones,
      ],
    }));
    setMTitle('');
    setMSummary('');
  };

  const handleSynthesize = async () => {
    setSynthesizing(true);
    try {
      const res = await fetch('/api/ai/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName: archive.ownerName,
          githubUsername: archive.githubUsername,
          devtoUsername: archive.devtoUsername,
          stats: {
            projectsShipped: archive.repos.length,
            articlesPublished: archive.articles.length,
            totalStars,
            topLanguages,
          },
          milestones: archive.milestones,
          capsuleLetter: archive.capsuleLetter,
        }),
      });
      const json = (await res.json()) as AiSynthesis;
      setSynthesis(json);
    } finally {
      setSynthesizing(false);
    }
  };

  const handleAskArchive = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAsking(true);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: aiQuestion.trim(),
          archive: {
            ownerName: archive.ownerName,
            stats: {
              projectsShipped: archive.repos.length,
              articlesPublished: archive.articles.length,
              totalStars,
              topLanguages,
            },
            milestones: archive.milestones,
            capsuleLetter: archive.capsuleLetter,
          },
        }),
      });
      const json = (await res.json()) as { answer: string };
      setAiAnswer(json.answer);
    } finally {
      setAsking(false);
    }
  };

  const exportMarkdown = () => {
    const md = `# ${archive.ownerName} — 2026 Archive\n\n> ${archive.roleTitle}\n\n## Stats\n- Projects Shipped: ${archive.repos.length}\n- DEV.to Articles: ${archive.articles.length}\n- Total Stars: ${totalStars}\n\n## 2026 Timeline\n${archive.milestones.map((m) => `- **${m.month} [${m.category}] — ${m.title}**: ${m.summary}`).join('\n')}\n\n## 2027 Time Capsule Letter\n${archive.capsuleLetter}\n`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '2026-archive.md';
    a.click();
  };

  const visibleMilestones =
    filterCat === 'All'
      ? archive.milestones
      : archive.milestones.filter((m) => m.category === filterCat);

  return (
    <div className="archive-shell">
      <header className="archive-header">
        <div className="archive-brand">
          <div className="archive-brand-badge">
            <Archive size={18} aria-hidden="true" />
          </div>
          <span>2026 Archive</span>
        </div>

        <nav className="archive-nav" aria-label="Archive sections">
          <button
            type="button"
            className={`nav-pill ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <BarChart3 size={15} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${tab === 'timeline' ? 'active' : ''}`}
            onClick={() => setTab('timeline')}
          >
            <Calendar size={15} />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${tab === 'capsule' ? 'active' : ''}`}
            onClick={() => setTab('capsule')}
          >
            <Lock size={15} />
            <span>Time Capsule</span>
          </button>
          <button
            type="button"
            className={`nav-pill ${tab === 'ai' ? 'active' : ''}`}
            onClick={() => setTab('ai')}
          >
            <Sparkles size={15} />
            <span>Google AI Studio</span>
          </button>
        </nav>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportMarkdown}>
            <Download size={14} />
            <span>Export .md</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={cycleTheme}>
            {theme === 'light dark' && <Monitor size={14} />}
            {theme === 'dark' && <Moon size={14} />}
            {theme === 'light' && <Sun size={14} />}
            <span>{theme === 'light dark' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </header>

      <main className="archive-main">
        <section className="card hero-banner">
          <div>
            <span className="badge badge-brand">DEV New Year Challenge · 2026</span>
            <h1 style={{ margin: '8px 0 4px', fontSize: '1.65rem', letterSpacing: '-0.02em' }}>
              {archive.ownerName}&rsquo;s 2026 Year in Review
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              {archive.roleTitle}
            </p>
          </div>

          <form className="sync-bar" onSubmit={handleSync}>
            <input
              className="input"
              style={{ width: 160 }}
              placeholder="GitHub username"
              value={ghInput}
              onChange={(e) => setGhInput(e.target.value)}
            />
            <input
              className="input"
              style={{ width: 160 }}
              placeholder="DEV.to username"
              value={devInput}
              onChange={(e) => setDevInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={syncing}>
              <RefreshCw size={14} />
              <span>{syncing ? 'Syncing...' : 'Sync Profiles'}</span>
            </button>
            {syncMsg && (
              <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)' }}>{syncMsg}</span>
            )}
          </form>
        </section>

        {tab === 'overview' && (
          <>
            <section className="stats-grid">
              <div className="card stat-card">
                <span className="stat-label">Projects Shipped</span>
                <span className="stat-value">{archive.repos.length}</span>
              </div>
              <div className="card stat-card">
                <span className="stat-label">DEV.to Articles</span>
                <span className="stat-value">{archive.articles.length}</span>
              </div>
              <div className="card stat-card">
                <span className="stat-label">GitHub Stars</span>
                <span className="stat-value">{totalStars}</span>
              </div>
              <div className="card stat-card">
                <span className="stat-label">2026 Milestones</span>
                <span className="stat-value">{archive.milestones.length}</span>
              </div>
            </section>

            <section className="two-col">
              <div className="card" style={{ padding: 20 }}>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.05rem' }}>2026 Monthly Momentum</h2>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Commits, shipped releases, and learning logs across the year
                </p>
                <div className="activity-bars">
                  {archive.monthlyActivity.map((m) => (
                    <div key={m.month} className="activity-col" title={`${m.month}: ${m.contributions}`}>
                      <div
                        className="activity-bar"
                        style={{ height: `${Math.round((m.contributions / maxActivity) * 100)}%` }}
                      />
                      <span className="activity-month">{m.month}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 20 }}>
                <h2 style={{ margin: '0 0 14px', fontSize: '1.05rem' }}>Top Languages</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {topLanguages.map((lang) => (
                    <div key={lang.name}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.86rem',
                          fontWeight: 600,
                          marginBottom: 4,
                        }}
                      >
                        <span>{lang.name}</span>
                        <span>{lang.count} repo(s)</span>
                      </div>
                      <div
                        style={{
                          height: 8,
                          borderRadius: 99,
                          background: 'var(--bg-elevated)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.round((lang.count / Math.max(1, archive.repos.length)) * 100)}%`,
                            background: 'var(--accent-emerald)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>Shipped Repositories</h2>
              <div className="repo-grid">
                {archive.repos.map((r) => (
                  <article key={r.id} className="card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <GitBranch size={15} color="var(--brand-primary)" />
                        {r.name}
                      </strong>
                      <span className="badge badge-amber">
                        <Star size={12} /> {r.stars}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '8px 0 12px' }}>
                      {r.description}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge-brand">{r.language}</span>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '0.8rem', color: 'var(--brand-primary)', textDecoration: 'none' }}
                      >
                        View <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>DEV.to Writing</h2>
              <div className="repo-grid">
                {archive.articles.map((a) => (
                  <article key={a.id} className="card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                      <BookOpen size={13} />
                      <span>{a.publishedAt}</span>
                      <span>· ❤️ {a.reactions}</span>
                    </div>
                    <h3 style={{ margin: '8px 0', fontSize: '0.96rem' }}>{a.title}</h3>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {a.tags.map((t) => (
                        <span key={t} className="badge badge-emerald">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'timeline' && (
          <div className="two-col">
            <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['All', 'Shipped', 'Learning', 'Milestone', 'Article'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`nav-pill ${filterCat === cat ? 'active' : ''}`}
                    onClick={() => setFilterCat(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="timeline-list">
                {visibleMilestones.map((m) => (
                  <article key={m.id} className="card timeline-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {m.month}
                      </span>
                      <span className="badge badge-brand">{m.category}</span>
                    </div>
                    <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>{m.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      {m.summary}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <form
              className="card"
              onSubmit={handleAddMilestone}
              style={{ padding: 20, height: 'fit-content', display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Add 2026 Memory</h2>
              <input
                className="input"
                placeholder="Month (e.g. Oct 2026)"
                value={mMonth}
                onChange={(e) => setMMonth(e.target.value)}
              />
              <select
                className="select"
                value={mCat}
                onChange={(e) => setMCat(e.target.value as MilestoneCategory)}
              >
                <option value="Shipped">Shipped</option>
                <option value="Learning">Learning</option>
                <option value="Milestone">Milestone</option>
                <option value="Article">Article</option>
              </select>
              <input
                className="input"
                required
                placeholder="Milestone title"
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
              />
              <textarea
                className="textarea"
                rows={4}
                required
                placeholder="What did you build or learn?"
                value={mSummary}
                onChange={(e) => setMSummary(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={15} />
                <span>Add to Timeline</span>
              </button>
            </form>
          </div>
        )}

        {tab === 'capsule' && (
          <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>
                  2026 → 2027 Digital Time Capsule
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Write a note to your future self and seal it alongside your 2026 milestones.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setArchive((prev) => ({ ...prev, capsuleLocked: !prev.capsuleLocked }))
                }
              >
                {archive.capsuleLocked ? <Unlock size={15} /> : <Lock size={15} />}
                <span>{archive.capsuleLocked ? 'Unlock Capsule' : 'Seal Capsule'}</span>
              </button>
            </div>

            {archive.capsuleLocked ? (
              <div
                style={{
                  padding: 28,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  textAlign: 'center',
                  border: '1px dashed var(--border-strong)',
                }}
              >
                <Lock size={28} color="var(--brand-primary)" />
                <h3 style={{ margin: '10px 0 4px' }}>Time Capsule Sealed</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Your 2026 letter and goals for 2027 are preserved locally. Click Unlock Capsule to read or edit.
                </p>
              </div>
            ) : (
              <textarea
                className="textarea"
                rows={8}
                value={archive.capsuleLetter}
                onChange={(e) =>
                  setArchive((prev) => ({ ...prev, capsuleLetter: e.target.value }))
                }
              />
            )}
          </section>
        )}

        {tab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <section className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span className="badge badge-emerald">Google AI · Gemini 3.5 Flash-Lite</span>
                  <h2 style={{ margin: '8px 0 4px', fontSize: '1.15rem' }}>
                    AI Year-in-Review Synthesizer
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Uses <code className="mono">@google/genai</code> to distill your 2026 repos, articles, and milestones into themes and a 2027 roadmap.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSynthesize}
                  disabled={synthesizing}
                >
                  <Sparkles size={15} />
                  <span>{synthesizing ? 'Synthesizing...' : 'Synthesize My 2026 Archive'}</span>
                </button>
              </div>

              {synthesis && (
                <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-elevated)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                      Source: {synthesis.source}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.95rem' }}>{synthesis.narrative}</p>
                  </div>

                  <div className="two-col">
                    <div className="card" style={{ padding: 16 }}>
                      <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>Top 2026 Growth Themes</h3>
                      <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
                        {synthesis.themes.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="card" style={{ padding: 16 }}>
                      <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>2027 Actionable Roadmap</h3>
                      <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
                        {synthesis.roadmap2027.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="card" style={{ padding: 24 }}>
              <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>Ask Your 2026 Archive</h2>
              <form className="sync-bar" onSubmit={handleAskArchive}>
                <input
                  className="input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="e.g. What was my biggest technical breakthrough in 2026?"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={asking}>
                  <Send size={14} />
                  <span>{asking ? 'Thinking...' : 'Ask Gemini'}</span>
                </button>
              </form>
              {aiAnswer && (
                <div style={{ marginTop: 14, padding: 16, borderRadius: 10, background: 'var(--bg-elevated)', fontSize: '0.9rem' }}>
                  <FormattedAnswer text={aiAnswer} />
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
