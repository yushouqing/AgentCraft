import type { MetadataRoute } from 'next';
import { withBasePath } from '@/lib/runtime/base-path';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AgentCraft — C# 工程师的 AI Agent 专家养成平台',
    short_name: 'AgentCraft',
    description: '从 0 基础小白到 AI Agent 专家的渐进式交互学习、零 Key 网页 Python 沙箱与工程实战平台',
    start_url: withBasePath('/'),
    display: 'standalone',
    background_color: '#0b0f17',
    theme_color: '#0ea5e9',
    icons: [
      {
        src: withBasePath('/icon.svg'),
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
