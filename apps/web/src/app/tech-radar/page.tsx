import { techRadar } from '#site/content';
import type { Metadata } from 'next';
import { TechRadarBoard } from '@/components/radar/TechRadarBoard';

export const metadata: Metadata = {
  title: 'Agent 工程技术雷达',
  description: '交互式四环（Adopt / Trial / Assess / Hold）AI Agent 工程技术雷达与 C#/.NET 9 选型建议。',
};

export default function TechRadarPage() {
  const latest = techRadar[0];
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <TechRadarBoard quarter={latest?.quarter ?? '2026 Q4'} items={latest?.items ?? []} />
    </main>
  );
}
