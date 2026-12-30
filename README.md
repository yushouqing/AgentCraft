# AgentCraft — C# / .NET 工程师的 AI Agent 专家养成平台

从 0 基础小白到 AI Agent 架构师的渐进式交互学习平台：覆盖 **7 大阶段 31 章硬核课程**、**零 Key 浏览器 Python 3.12（Pyodide WASM）实时沙箱**、**ShopPilot v0.1 → v1.0 全程生产案例演化**、**5.0 工程 IDE 实验室**以及 **8 种 0 KB 流量 Web Audio 专注氛围音**。

---

## 核心特性

- **7 大阶段 31 章课程体系（Stage 0 → Stage 6）**：每一章均配备 C# / .NET 9 对照类比、交互式原理图解、60 个正文行内大白话术语浮窗、L1/L2/L3 三阶延伸扩展舱与架构师权衡自测。
- **零 Key 浏览器 Python 3.12 沙箱（Pyodide WASM）**：开箱即用，支持动手 TODO 挑战、逐行 Diff 对比、苏格拉底无剧透诊断、KV Cache 前缀命中 X 光、执行瀑布树与状态 Diff。
- **AgentCraft 5.0 工程实验室套件**：
  - `/studio` — 可视化 Agent 编排画布（10 大工程积木 + 实时因果仿真 + 一键编译为 Python / C# `.NET 9` 代码）
  - `/debugger` — OTel Trace 黑匣子排障器（6 场生产事故瀑布流抓真凶 & 补丁重放）
  - `/eval-arena` — 30 题 A/B 评测竞技场（McNemar 统计门禁 & 幻觉红线 Veto）
  - `/map` — 31 章知识星云与逐行删行代码解剖仪
  - `/playground` — 活体安全攻防沙盒 & 8 关红队 CTF（`/drills`）
  - `/finops` — FinOps 美元/人民币成本算账台 & `/interview` 模拟面试与 `.NET 9 × Python` 脚手架生成器
- **8 种零流量专注氛围音**：纯浏览器 Web Audio API 实时数学合成（窗外细雨、深夜雷雨、海岸浪声、林间微风、壁炉篝火、咖啡馆低语、10Hz Alpha 脑波、夏夜虫鸣），0 音频文件下载、离线可用、跨页不中断。
- **纯本地持久化与隐私安全**：学习进度、7 维能力雷达、SM-2 遗忘曲线复习队列与笔记均保存在浏览器 IndexedDB，支持 JSON / Markdown 一键导出与迁移。

---

## 本地运行

### 环境要求
- Node.js 22+ & pnpm 10+
- （可选，用于本地运行 Python T3 工程实验）Python 3.12+ & `uv`
- （可选，用于 `.NET 9` A2A 桥接示例）.NET 9 SDK

### 启动命令

```bash
# 1. 安装依赖
pnpm install

# 2. 开发模式（含完整 /api/llm-proxy 真实模型 BYOK 代理）
pnpm dev

# 3. 生产构建与启动
pnpm build
pnpm --filter @agentcraft/web exec next start -p 3005
```

### 验证测试

```bash
pnpm lint       # TypeScript 类型检查
pnpm test       # Vitest 单元测试与组件测试
pnpm test:py    # Python agent_lab_sdk 与离线实验单测
```

---

## 部署到 GitHub Pages（全自动免费静态托管）

本仓库已内置 [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)，支持任意仓库名自动适配 `basePath`：

1. 将代码推送到你的 GitHub 仓库 `main` 分支。
2. 打开 GitHub 仓库页面：**Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送后 Actions 会自动运行 `pnpm run build:pages` 并将 `apps/web/out` 发布到 `https://<你的用户名>.github.io/<仓库名>/`。

> **静态模式说明**：GitHub Pages 为纯静态托管，31 章课程、零Key模拟（Pyodide）、只读回放、全部 5.0 实验室、进度雷达与 8 种零流量氛围音 **100% 免费可用**；仅服务端代理 `/api/llm-proxy`（BYOK 真实模型直通）需要 Node.js 运行时（本地运行或一键导入 [Vercel](https://vercel.com) 即可启用全功能）。

---

## 项目结构

```text
apps/web/           # Next.js 15 + React 19 + Tailwind CSS v4 学习与实验平台
content/            # 31 章 MDX 课程、45 例生产案例、60 词术语库、测验与技术雷达
labs/               # Python 3.12 agent_lab_sdk、T2/T3 实验用例与 .NET 9 A2A 桥接示例
.github/workflows/  # CI 自动化测试（ci.yml）与 GitHub Pages 自动部署（deploy-pages.yml）
```
