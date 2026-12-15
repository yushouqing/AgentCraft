import type { Metadata } from 'next';
import { InterviewHubClient } from '@/components/interview/InterviewHubClient';

export const metadata: Metadata = {
  title: '架构师模拟面试 & .NET 9 企业脚手架',
  description: '15 道 AI Agent 资深架构师高频真题（零 Key 评分点自检 + BYOK 追问）与一键生成的 ASP.NET Core 9 × Python 企业融合架构脚手架。',
};

export default function InterviewPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <span className="rounded-full bg-violet-500/15 px-3 py-1 font-mono text-xs text-violet-300">
          CAREER & ENTERPRISE · 面试晋升答辩 + .NET 9 落地脚手架
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-50">
          AI Agent 架构师模拟面试考场 & .NET 9 企业融合脚手架
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          学完体系后的职场最后一公里：既能用 15 道真实大厂架构答辩题把知识讲透，也能一键生成可直接{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">dotnet run</code>{' '}
          的 .NET 9 × Python 企业融合模板带回公司落地。
        </p>
      </header>

      <InterviewHubClient />
    </main>
  );
}
