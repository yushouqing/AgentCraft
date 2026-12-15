'use client';

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from 'recharts';
import type { SkillRadarPoint } from '@/store/db';

export function SkillRadarChart({
  data,
  width,
  isCompact,
}: {
  data: SkillRadarPoint[];
  width: number;
  isCompact: boolean;
}) {
  return (
    <RadarChart
      id="skill-radar-chart"
      width={width}
      height={isCompact ? 260 : 300}
      outerRadius={isCompact ? '54%' : '62%'}
      data={data}
    >
      <PolarGrid stroke="#334155" />
      <PolarAngleAxis
        dataKey="label"
        tick={{ fill: '#cbd5e1', fontSize: isCompact ? 9 : 10 }}
      />
      <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
      <Radar
        name="能力值"
        dataKey="score"
        stroke="#38bdf8"
        fill="#0ea5e9"
        fillOpacity={0.35}
      />
    </RadarChart>
  );
}
