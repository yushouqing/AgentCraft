import { techRadar } from '#site/content';
import { TechRadarBoard } from '@/components/radar/TechRadarBoard';

export default function TechRadarPage() {
  const latest = techRadar[0];
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <TechRadarBoard quarter={latest?.quarter ?? '2026 Q4'} items={latest?.items ?? []} />
    </main>
  );
}
