import { Compass } from 'lucide-react';
import type { Metadata } from 'next';
import { DiagnosticWizard } from '@/components/diagnostic/DiagnosticWizard';

export const metadata: Metadata = {
  title: '3 分钟能力摸底与专属学习路线',
  description: '用 6 道大白话工程场景题评估你的起点，自动生成 L1 小白破冰、L2 后端加速或 L3-L4 架构专家冲刺路线。',
};

export default function DiagnosticPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
          <Compass className="h-3.5 w-3.5" />
          3 分钟能力诊断 · 定制阶梯式成长路线
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-50">
          测测你的 AI Agent 起跑线，告别盲目刷课
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          无论你是 0 基础小白还是资深 C# 后端架构师，答完 6 道零晦涩大白话问题，系统会自动为你匹配最佳起始章节与重点补强阶段（完全在本地浏览器计算保存）。
        </p>
      </header>

      <DiagnosticWizard />
    </main>
  );
}
