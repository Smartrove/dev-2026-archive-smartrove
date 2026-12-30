import type { ArchiveData, DevArticle, RepoItem } from '../types/archive';

export const DEFAULT_ARCHIVE: ArchiveData = {
  ownerName: 'Lateef Wasiu',
  roleTitle: 'Full-Stack Software Engineer · TypeScript, React, NestJS & PostgreSQL',
  githubUsername: '',
  devtoUsername: '',
  repos: [
    {
      id: 'syncora',
      name: 'Syncora',
      description:
        'Real-time collaborative meeting platform with WebRTC audio/video, live translation, AI action tracker, whiteboard, and isolated coding interview sandbox.',
      language: 'TypeScript',
      stars: 18,
      url: 'https://github.com',
      updatedAt: '2026-12-22',
    },
    {
      id: 'techyteams-hr',
      name: 'TechyTeams HR Platform',
      description:
        'End-to-end team operations & HR workflow portal with role-based permissions and automated reporting.',
      language: 'TypeScript',
      stars: 12,
      url: 'https://github.com',
      updatedAt: '2026-09-14',
    },
    {
      id: 'shop-swift',
      name: 'Shop Swift',
      description:
        'High-performance e-commerce storefront with Next.js SSR, payment gateway webhooks, and cart state sync.',
      language: 'JavaScript',
      stars: 9,
      url: 'https://github.com',
      updatedAt: '2026-06-03',
    },
  ],
  articles: [
    {
      id: 1,
      title: 'Fixing WebRTC Audio Mute/Unmute Renegotiation Without Dropping Peers',
      publishedAt: '2026-12-21',
      reactions: 42,
      url: 'https://dev.to',
      tags: ['webrtc', 'typescript', 'react'],
    },
    {
      id: 2,
      title: 'Building Live Socket.IO Room Presence to Replace Stale DB Participants',
      publishedAt: '2026-12-22',
      reactions: 31,
      url: 'https://dev.to',
      tags: ['nestjs', 'socketio', 'postgresql'],
    },
  ],
  milestones: [
    {
      id: 'm1',
      month: 'Feb 2026',
      title: 'Adopted TypeScript + Redux Toolkit Query End-to-End',
      category: 'Learning',
      summary:
        'Standardized frontend API caching, automatic JWT refresh-token rotation, and Yup validation schemas across production apps.',
    },
    {
      id: 'm2',
      month: 'Jun 2026',
      title: 'Shipped Shop Swift Checkout & Webhook Pipeline',
      category: 'Shipped',
      summary:
        'Built idempotent payment verification and responsive storefront layouts with Next.js and Tailwind CSS.',
    },
    {
      id: 'm3',
      month: 'Sep 2026',
      title: 'Launched TechyTeams HR Operations Portal',
      category: 'Milestone',
      summary:
        'Delivered multi-role dashboards, audit logs, and RESTful APIs backed by PostgreSQL.',
    },
    {
      id: 'm4',
      month: 'Dec 2026',
      title: 'Engineered Syncora: Real-Time Video, Sandbox & AI Tracker',
      category: 'Shipped',
      summary:
        'Built WebRTC peer audio/video/screen sharing, live Socket.IO whiteboarding, and an isolated Node VM coding interview sandbox.',
    },
  ],
  monthlyActivity: [
    { month: 'Jan', contributions: 28 },
    { month: 'Feb', contributions: 42 },
    { month: 'Mar', contributions: 36 },
    { month: 'Apr', contributions: 51 },
    { month: 'May', contributions: 44 },
    { month: 'Jun', contributions: 63 },
    { month: 'Jul', contributions: 49 },
    { month: 'Aug', contributions: 58 },
    { month: 'Sep', contributions: 71 },
    { month: 'Oct', contributions: 64 },
    { month: 'Nov', contributions: 76 },
    { month: 'Dec', contributions: 94 },
  ],
  capsuleLetter:
    'Dear 2027 Me,\n\nIn 2026, I stopped just writing CRUD apps and started engineering real-time, AI-assisted systems like Syncora. In 2027, my focus is shipping products with real users, writing deeper technical posts on DEV.to, and mastering distributed systems & observability.\n\nKeep building.',
  capsuleLocked: false,
};

export async function syncFromGitHubAndDevTo(
  githubUsername: string,
  devtoUsername: string,
): Promise<{ repos?: RepoItem[]; articles?: DevArticle[]; ownerName?: string }> {
  const result: { repos?: RepoItem[]; articles?: DevArticle[]; ownerName?: string } = {};

  if (githubUsername.trim()) {
    const userRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(githubUsername.trim())}`,
    );
    if (userRes.ok) {
      const userJson = (await userRes.json()) as { name?: string; login?: string };
      if (userJson.name || userJson.login) {
        result.ownerName = userJson.name || userJson.login;
      }
    }

    const reposRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(githubUsername.trim())}/repos?sort=updated&per_page=12`,
    );
    if (reposRes.ok) {
      const rawRepos = (await reposRes.json()) as Array<{
        id: number;
        name: string;
        description: string | null;
        language: string | null;
        stargazers_count: number;
        html_url: string;
        updated_at: string;
      }>;
      result.repos = rawRepos.map((r) => ({
        id: String(r.id),
        name: r.name,
        description: r.description ?? 'Shipped repository',
        language: r.language ?? 'TypeScript',
        stars: r.stargazers_count,
        url: r.html_url,
        updatedAt: r.updated_at.slice(0, 10),
      }));
    }
  }

  if (devtoUsername.trim()) {
    const devRes = await fetch(
      `https://dev.to/api/articles?username=${encodeURIComponent(devtoUsername.trim())}&per_page=12`,
    );
    if (devRes.ok) {
      const rawArticles = (await devRes.json()) as Array<{
        id: number;
        title: string;
        published_at: string;
        positive_reactions_count: number;
        url: string;
        tag_list: string[];
      }>;
      result.articles = rawArticles.map((a) => ({
        id: a.id,
        title: a.title,
        publishedAt: a.published_at.slice(0, 10),
        reactions: a.positive_reactions_count,
        url: a.url,
        tags: a.tag_list ?? [],
      }));
    }
  }

  return result;
}
