import { chapters } from '#site/content';
import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://agentcraft.dev').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${BASE_URL}/studio`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/debugger`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/eval-arena`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/map`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/playground`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/diagnostic`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${BASE_URL}/glossary`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/shoppilot`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/drills`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/finops`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/interview`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/cases`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${BASE_URL}/tech-radar`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/progress`, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const chapterRoutes: MetadataRoute.Sitemap = [...chapters]
    .sort((a, b) => a.stage - b.stage || a.order - b.order)
    .map((ch) => ({
      url: `${BASE_URL}/learn/${ch.stageSlug}/${ch.id}`,
      changeFrequency: 'weekly',
      priority: ch.stage === 0 ? 0.9 : 0.8,
    }));

  return [...staticRoutes, ...chapterRoutes];
}
