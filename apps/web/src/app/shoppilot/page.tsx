import { Layers } from 'lucide-react';
import type { Metadata } from 'next';
import { ShopPilotEvolutionMap } from '@/components/shoppilot/ShopPilotEvolutionMap';

export const metadata: Metadata = {
  title: 'ShopPilot v0.1 → v1.0 活体架构演化沙盘',
  description: '通过交互式版本时间轴，亲眼见证 ShopPilot 从 30 行查单脚本一步步演进为 .NET 9 + Python 企业级多 Agent 生产架构。',
};

export default function ShopPilotPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
          <Layers className="h-3.5 w-3.5" />
          全局视角 · 告别“只见树木不见森林”
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-50">
          ShopPilot v0.1 → v1.0 活体架构演化全景图
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
          全站 7 大阶段 31 章全部围绕这一套真实电商售后智能体演进。拖动下方版本滑块，查看每一版新增了哪块工程拼图、用大白话搞懂它的作用，以及线上核心指标如何实现跨越式提升。
        </p>
      </header>

      <ShopPilotEvolutionMap />
    </main>
  );
}
