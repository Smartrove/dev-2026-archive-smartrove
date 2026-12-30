export type MilestoneCategory = 'Shipped' | 'Learning' | 'Milestone' | 'Article';

export interface Milestone {
  id: string;
  month: string;
  title: string;
  category: MilestoneCategory;
  summary: string;
  link?: string;
}

export interface RepoItem {
  id: string;
  name: string;
  description: string;
  language: string;
  stars: number;
  url: string;
  updatedAt: string;
}

export interface DevArticle {
  id: number;
  title: string;
  publishedAt: string;
  reactions: number;
  url: string;
  tags: string[];
}

export interface MonthlyActivity {
  month: string;
  contributions: number;
}

export interface ArchiveData {
  ownerName: string;
  roleTitle: string;
  githubUsername: string;
  devtoUsername: string;
  repos: RepoItem[];
  articles: DevArticle[];
  milestones: Milestone[];
  monthlyActivity: MonthlyActivity[];
  capsuleLetter: string;
  capsuleLocked: boolean;
}

export interface AiSynthesis {
  source: string;
  narrative: string;
  themes: string[];
  roadmap2027: string[];
}
