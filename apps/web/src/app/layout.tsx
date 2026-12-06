import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AgentCraft — C# 工程师的 AI Agent 专家养成平台',
  description: '从 0 基础小白到 AI Agent 专家的渐进式交互学习与工程实战平台',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
