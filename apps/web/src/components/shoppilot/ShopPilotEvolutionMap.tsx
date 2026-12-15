'use client';

import { ArrowRight, CheckCircle2, Cpu, Layers, Lock, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

interface MilestoneVersion {
  version: string;
  stage: number;
  title: string;
  plainSummary: string;
  chapterHref: string;
  caseAnchor: string;
  kpis: {
    hallucination: string;
    cacheHit: string;
    costPerSession: string;
    redTeamBlock: string;
    p95Latency: string;
  };
  unlockedModules: Array<{
    id: string;
    name: string;
    plainRole: string;
    layer: 'interface' | 'orchestration' | 'memory_tools' | 'safety_eval';
  }>;
}

const MILESTONES: MilestoneVersion[] = [
  {
    version: 'v0.1',
    stage: 0,
    title: '首个可信 ReAct 查单助手',
    plainSummary: '大白话：给原本“靠嘴瞎编物流”的聊天机器人装上只读查单工具和循环骨架，第一次实现查真库回复。',
    chapterHref: '/learn/stage-00/ch-00-03',
    caseAnchor: '/cases#case-00-01',
    kpis: {
      hallucination: '38% → 0%',
      cacheHit: '0%',
      costPerSession: '$0.048',
      redTeamBlock: '0%',
      p95Latency: '4.2s',
    },
    unlockedModules: [
      { id: 'react', name: 'ReAct 思考-行动循环', plainRole: '先查真库再回复，消灭胡编订单号', layer: 'orchestration' },
      { id: 'readonly-tool', name: '只读查单工具 (JSON Schema)', plainRole: '给模型一张规范的查单点菜单', layer: 'memory_tools' },
    ],
  },
  {
    version: 'v0.2',
    stage: 1,
    title: '前缀缓存诊所 + 三层技能 + 压缩隔离',
    plainSummary: '大白话：把系统提示词固定不动吃满 88% 缓存省钱，30 套 SOP 按需翻页，长日志交给小助手单独提炼。',
    chapterHref: '/learn/stage-01/ch-01-02',
    caseAnchor: '/cases#case-01-02',
    kpis: {
      hallucination: '0%',
      cacheHit: '88%',
      costPerSession: '$0.012',
      redTeamBlock: '45%',
      p95Latency: '1.1s',
    },
    unlockedModules: [
      { id: 'kv-cache', name: '静态前缀 KV Cache 冻结', plainRole: '开头一字不改，输入费用直降 75%', layer: 'orchestration' },
      { id: 'skills', name: '三层渐进式 Agent Skills', plainRole: '先看薄目录，命中再加载具体 SOP', layer: 'orchestration' },
      { id: 'status-bar', name: '<agent_status> 代码状态栏', plainRole: '用代码数清催单次数，不靠模型心算', layer: 'interface' },
      { id: 'untrusted', name: '<untrusted_data> 标签转义', plainRole: '给外部买家备注套上防注入隔离罩', layer: 'safety_eval' },
    ],
  },
  {
    version: 'v0.3',
    stage: 2,
    title: 'WAL 账本记忆 + Contextual 混合 RAG + PII 脱敏',
    plainSummary: '大白话：记住老客户每台设备的保修状态、用只增流水账本精准算年度退款，还能从海量活动条款里秒找精确活动码。',
    chapterHref: '/learn/stage-02/ch-02-02',
    caseAnchor: '/cases#case-02-03',
    kpis: {
      hallucination: '0%',
      cacheHit: '86%',
      costPerSession: '$0.011',
      redTeamBlock: '65%',
      p95Latency: '1.0s',
    },
    unlockedModules: [
      { id: 'wal', name: 'User as Code (WAL + CQRS)', plainRole: '只增事件账本精确算累计退款，零算错', layer: 'memory_tools' },
      { id: 'hybrid-rag', name: 'Contextual BM25+向量 RRF 检索', plainRole: '精准活动码与语义同义词双路召回', layer: 'memory_tools' },
      { id: 'pii', name: '本地混合 PII 隐私脱敏 + 租户下推', plainRole: '手机号姓名先脱敏再发模型，租户零越权', layer: 'safety_eval' },
    ],
  },
  {
    version: 'v0.4',
    stage: 3,
    title: 'MCP 按需网关 + Sidecar 冷面审计 + 异步中断修复',
    plainSummary: '大白话：接入 118 个企业工具不爆 Token，高危退款由绝不读聊天的冷面财务审计员复核，用户中途喊停绝不 400 崩溃。',
    chapterHref: '/learn/stage-03/ch-03-02',
    caseAnchor: '/cases#case-03-04',
    kpis: {
      hallucination: '0%',
      cacheHit: '87%',
      costPerSession: '$0.009',
      redTeamBlock: '92%',
      p95Latency: '0.9s',
    },
    unlockedModules: [
      { id: 'mcp-gw', name: 'MCP 网关 + tool_search 按需发现', plainRole: '118 个工具省 93% Token，防同名遮蔽', layer: 'memory_tools' },
      { id: 'sidecar', name: 'Sidecar 两段式确认 + 幂等键', plainRole: '冷面审计员不听忽悠，重试绝不重复打款', layer: 'safety_eval' },
      { id: 'async-loop', name: '异步事件路由 + 悬空 tool_call 修复', plainRole: '用户随时打断，自动补占位符零 400 报错', layer: 'orchestration' },
    ],
  },
  {
    version: 'v0.5',
    stage: 4,
    title: '7 工具 Coding 内核 + Shell AST 沙盒 + SQL Artifact / A2UI',
    plainSummary: '大白话：赋予 Agent 7 把通用排查工具自主分析日志，用语法树沙盒拦住黑客绕过，10 万行报表走旁路直出前端零 XSS。',
    chapterHref: '/learn/stage-04/ch-04-01',
    caseAnchor: '/cases#case-04-05',
    kpis: {
      hallucination: '0%',
      cacheHit: '87%',
      costPerSession: '$0.007',
      redTeamBlock: '100%',
      p95Latency: '0.8s',
    },
    unlockedModules: [
      { id: 'kernel-7', name: '7 工具通用 Coding 内核', plainRole: '读/写/改/搜/跑脚本自主排查非标问题', layer: 'orchestration' },
      { id: 'ast-truth', name: 'Shell AST 沙盒 + 服务端真值校验', plainRole: '绝不信模型自报金额，语法树拦黑客绕过', layer: 'safety_eval' },
      { id: 'a2ui', name: 'SQL Artifact 旁路 + A2UI 安全卡片', plainRole: '10 万行数据不进上下文，零 XSS 渲染', layer: 'interface' },
    ],
  },
  {
    version: 'v0.6',
    stage: 5,
    title: 'OTel 全链路 X 光 + McNemar 科学评测 + 不可自改 TCB 进化',
    plainSummary: '大白话：告别拍脑袋上线！用统计学戳破假提升、看清每笔钱花在哪，让系统在绝对红线保护下安全自我迭代。',
    chapterHref: '/learn/stage-05/ch-05-02',
    caseAnchor: '/cases#case-05-06',
    kpis: {
      hallucination: '0%',
      cacheHit: '88%',
      costPerSession: '$0.006',
      redTeamBlock: '100%',
      p95Latency: '0.7s',
    },
    unlockedModules: [
      { id: 'otel-eval', name: 'OTel 追踪 + McNemar / Pass^k 门禁', plainRole: '全链路算账，用显著性检验拦截假提升', layer: 'safety_eval' },
      { id: 'tcb-evolve', name: '双循环受控进化 + ImmutableTcbGuard', plainRole: '锁死裁判脚本防作弊，留出集退化秒回滚', layer: 'safety_eval' },
    ],
  },
  {
    version: 'v1.0',
    stage: 6,
    title: 'OS 同构多 Agent + 180ms 快慢语音 + .NET 9 企业中台终局融合',
    plainSummary: '大白话：多 Agent 像操作系统一样隔离协作零孤儿任务，语音 180ms 秒回不冷场，并与公司既有 .NET 9 财务中台无缝握手。',
    chapterHref: '/learn/stage-06/ch-06-05',
    caseAnchor: '/cases#case-06-07',
    kpis: {
      hallucination: '0%',
      cacheHit: '88%',
      costPerSession: '$0.006',
      redTeamBlock: '100%',
      p95Latency: '180ms (前台)',
    },
    unlockedModules: [
      { id: 'os-multi', name: 'OS 同构 VFS 四区 + 首胜级联取消', plainRole: '多路并发赛跑，首胜封板立刻叫停其余任务', layer: 'orchestration' },
      { id: 'fast-slow', name: 'Fast-Slow 180ms 实时语音 + Barge-in', plainRole: '前台秒回可插话，后台慢军师稳稳查复杂政策', layer: 'interface' },
      { id: 'dotnet-a2a', name: 'ASP.NET Core 9 A2A & MCP 企业桥接', plainRole: '100% 复用 .NET 领域财务审计，Python 专攻编排', layer: 'memory_tools' },
    ],
  },
];

const LAYER_META: Array<{
  key: 'interface' | 'orchestration' | 'memory_tools' | 'safety_eval';
  title: string;
  plainDesc: string;
}> = [
  { key: 'interface', title: '1. 交互与呈现层', plainDesc: '用户怎么看、怎么说、怎么随时插话' },
  { key: 'orchestration', title: '2. 编排与大脑层', plainDesc: '怎么思考、怎么省 Token、怎么多 Agent 协作' },
  { key: 'memory_tools', title: '3. 记忆、检索与企业中台层', plainDesc: '怎么记账、怎么查政策、怎么安全连 .NET 9' },
  { key: 'safety_eval', title: '4. 安全护栏与科学评测层', plainDesc: '怎么防注入防资损、怎么用统计学把关上线' },
];

export function ShopPilotEvolutionMap() {
  const [selectedIdx, setSelectedIdx] = useState(MILESTONES.length - 1);
  const current = MILESTONES[selectedIdx];

  const allModulesWithStatus = MILESTONES.flatMap((m, idx) =>
    m.unlockedModules.map((mod) => ({
      ...mod,
      introducedIn: m.version,
      stage: m.stage,
      chapterHref: m.chapterHref,
      caseAnchor: m.caseAnchor,
      unlocked: idx <= selectedIdx,
      isNewHere: idx === selectedIdx,
    }))
  );

  return (
    <div className="space-y-6">
      {/* Interactive Version Slider & Selector */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 font-mono text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              当前视角：ShopPilot {current.version}（Stage {current.stage}）
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-50">{current.title}</h2>
            <p className="mt-1 text-sm text-slate-300">{current.plainSummary}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href={current.chapterHref}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-3.5 py-2 font-semibold text-slate-950 hover:bg-sky-400"
            >
              进入本阶段精讲
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={current.caseAnchor}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-slate-200 hover:bg-slate-800"
            >
              查看代码对比案例
            </Link>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>拖动或点击版本号，亲眼见证从 30 行小脚本演化为企业级多 Agent 架构：</span>
            <span className="font-mono text-sky-300">
              已解锁 {allModulesWithStatus.filter((m) => m.unlocked).length} / {allModulesWithStatus.length} 项核心工程模块
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={MILESTONES.length - 1}
            value={selectedIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            aria-label="ShopPilot 演化版本滑块"
            className="mt-2 w-full accent-sky-400"
          />
          <div className="mt-2 grid grid-cols-7 gap-1.5 text-center text-xs">
            {MILESTONES.map((m, idx) => (
              <button
                key={m.version}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-lg border py-1.5 font-mono transition ${
                  idx === selectedIdx
                    ? 'border-sky-400 bg-sky-500 font-bold text-slate-950'
                    : idx < selectedIdx
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400'
                      : 'border-slate-800 bg-slate-950/70 text-slate-500 hover:text-slate-300'
                }`}
              >
                {m.version}
              </button>
            ))}
          </div>
        </div>

        {/* Live KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {[
            { label: '订单幻觉率', value: current.kpis.hallucination, icon: CheckCircle2, color: 'text-emerald-400' },
            { label: '前缀缓存命中', value: current.kpis.cacheHit, icon: Zap, color: 'text-sky-300' },
            { label: '单会话成本', value: current.kpis.costPerSession, icon: Cpu, color: 'text-amber-300' },
            { label: '红队拦截率', value: current.kpis.redTeamBlock, icon: ShieldCheck, color: 'text-emerald-300' },
            { label: 'P95 响应延迟', value: current.kpis.p95Latency, icon: Layers, color: 'text-violet-300' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <div className="text-[10px] text-slate-400">{k.label}</div>
              <div className={`mt-1 font-mono text-base font-bold ${k.color}`}>{k.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive SVG System Architecture Dataflow Topology */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-sky-300">
            交互式系统架构数据流拓扑图（随 {current.version} 实时点亮链路）
          </span>
          <span className="text-[11px] text-slate-400">
            蓝色高亮 = 本版本激活主干/旁路 · 虚线 = 未来版本待解锁能力
          </span>
        </div>
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 880 270"
            role="img"
            aria-label={`ShopPilot ${current.version} 系统架构数据流拓扑图`}
            className="mx-auto h-auto w-full min-w-[640px]"
          >
            <defs>
              <marker id="arrowActive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="arrowDim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
              </marker>
            </defs>

            {/* Connecting Edges */}
            {[
              { x1: 155, y1: 72, x2: 230, y2: 72, minIdx: 0, label: '用户请求' },
              { x1: 380, y1: 72, x2: 455, y2: 72, minIdx: 0, label: 'ReAct/缓存' },
              { x1: 605, y1: 72, x2: 680, y2: 72, minIdx: 2, label: 'RAG/MCP' },
              { x1: 305, y1: 108, x2: 305, y2: 170, minIdx: 3, label: 'Sidecar/AST' },
              { x1: 530, y1: 108, x2: 530, y2: 170, minIdx: 5, label: 'OTel/McNemar' },
              { x1: 755, y1: 108, x2: 755, y2: 170, minIdx: 6, label: 'A2A/MCP' },
              { x1: 85, y1: 108, x2: 85, y2: 170, minIdx: 4, label: 'A2UI 旁路' },
            ].map((edge) => {
              const active = selectedIdx >= edge.minIdx;
              return (
                <g key={edge.label}>
                  <line
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    stroke={active ? '#38bdf8' : '#334155'}
                    strokeWidth={active ? 2.2 : 1.4}
                    strokeDasharray={active ? undefined : '5 4'}
                    markerEnd={active ? 'url(#arrowActive)' : 'url(#arrowDim)'}
                  />
                  <text
                    x={(edge.x1 + edge.x2) / 2}
                    y={(edge.y1 + edge.y2) / 2 - 6}
                    textAnchor="middle"
                    fill={active ? '#7dd3fc' : '#475569'}
                    fontSize="9.5"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {/* Architecture Nodes */}
            {[
              { x: 15, y: 36, w: 140, h: 72, title: '买家交互 / 语音前台', sub: selectedIdx >= 6 ? '180ms 快慢解耦' : 'Web / 客服入口', minIdx: 0 },
              { x: 230, y: 36, w: 150, h: 72, title: '上下文与编排内核', sub: selectedIdx >= 1 ? '88% KV Cache + Skills' : '基础 ReAct 循环', minIdx: 0 },
              { x: 455, y: 36, w: 150, h: 72, title: '记忆与 7 工具内核', sub: selectedIdx >= 4 ? '7工具 + WAL 账本' : selectedIdx >= 2 ? 'WAL + 记忆卡片' : '只读查单函数', minIdx: 0 },
              { x: 680, y: 36, w: 175, h: 72, title: '混合 RAG & MCP 网关', sub: selectedIdx >= 3 ? 'tool_search + 防遮蔽' : 'Contextual BM25+RRF', minIdx: 2 },
              { x: 15, y: 170, w: 140, h: 72, title: 'SQL Artifact / A2UI', sub: '10万行旁路 · 零 XSS', minIdx: 4 },
              { x: 230, y: 170, w: 150, h: 72, title: 'Sidecar + AST 沙盒', sub: '输入隔离 + 服务端真值', minIdx: 3 },
              { x: 455, y: 170, w: 150, h: 72, title: 'OTel + TCB 科学评测', sub: 'McNemar + 留出集门禁', minIdx: 5 },
              { x: 680, y: 170, w: 175, h: 72, title: 'ASP.NET Core 9 中台', sub: 'A2A/MCP + 财务审计', minIdx: 6 },
            ].map((node) => {
              const active = selectedIdx >= node.minIdx;
              const isNew = selectedIdx === node.minIdx && node.minIdx > 0;
              return (
                <g key={node.title}>
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={12}
                    fill={isNew ? '#0c4a6e' : active ? '#0f172a' : '#090d16'}
                    stroke={isNew ? '#38bdf8' : active ? '#10b981' : '#1e293b'}
                    strokeWidth={isNew ? 2.2 : 1.4}
                  />
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 30}
                    textAnchor="middle"
                    fill={active ? '#f8fafc' : '#64748b'}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {node.title}
                  </text>
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 50}
                    textAnchor="middle"
                    fill={active ? '#93c5fd' : '#475569'}
                    fontSize="10"
                  >
                    {node.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 4-Layer Live Architecture Blueprint */}
      <section className="space-y-3">
        {LAYER_META.map((layer) => {
          const mods = allModulesWithStatus.filter((m) => m.layer === layer.key);
          return (
            <div key={layer.key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-100">{layer.title}</h3>
                <span className="text-[11px] text-slate-400">{layer.plainDesc}</span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {mods.map((mod) => (
                  <Link
                    key={mod.id}
                    href={mod.chapterHref}
                    className={`rounded-xl border p-3 text-xs transition ${
                      mod.isNewHere
                        ? 'border-sky-400 bg-sky-950/40 ring-1 ring-sky-400/50'
                        : mod.unlocked
                          ? 'border-emerald-500/35 bg-emerald-950/15 hover:border-emerald-400'
                          : 'border-slate-800/80 bg-slate-950/50 opacity-50 hover:opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-amber-300">
                        {mod.introducedIn} · Stage {mod.stage}
                      </span>
                      {mod.isNewHere ? (
                        <span className="rounded bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                          本版新增
                        </span>
                      ) : mod.unlocked ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-600" />
                      )}
                    </div>
                    <div className="mt-1.5 font-semibold text-slate-100">{mod.name}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{mod.plainRole}</p>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
