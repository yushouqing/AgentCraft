import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiagnosticWizard } from '../src/components/diagnostic/DiagnosticWizard';
import { DrillsArena } from '../src/components/drills/DrillsArena';
import { Sm2ReviewQueue } from '../src/components/progress/Sm2ReviewQueue';
import { ShopPilotEvolutionMap } from '../src/components/shoppilot/ShopPilotEvolutionMap';
import { BilingualPatternCard } from '../src/components/workbench/BilingualPatternCard';
import { ProseArticle } from '../src/components/workbench/ProseArticle';
import { ContextCacheBudgetLab } from '../src/components/xray/ContextCacheBudgetLab';
import { HybridRagLab } from '../src/components/xray/HybridRagLab';
import { RedTeamSecurityArena } from '../src/components/xray/RedTeamSecurityArena';
import { getBilingualPatternForChapter } from '../src/lib/content/bilingual-patterns';
import { buildSocraticDiagnosis } from '../src/lib/lab/socratic-hint';
import { buildExpertDossierMarkdown, determineMasteryRank } from '../src/lib/progress/export-dossier';
import { scheduleSm2Review } from '../src/lib/review/sm2';
import { annotateGlossaryHtml } from '../src/lib/syntax/glossary-annotate';
import { getAgentCraftDb } from '../src/store/db';

describe('AgentCraft 2.0 Leapfrog Upgrade (Phases A–D)', () => {
  it('annotates first glossary term safely outside code/headings and opens plain-language popover in ProseArticle', () => {
    const html =
      '<h2>KV Cache 原理</h2><p>fast 不是 AST，React 前端框架也不是 ReAct，但 KV Cache 和 Shell AST 很关键，再次提到 KV Cache 不重复标注。</p><pre><code>KV Cache</code></pre>';
    const annotated = annotateGlossaryHtml(html, [
      { id: 'kv-cache', aliases: ['KV Cache'] },
      { id: 'shell-ast', aliases: ['Shell AST', 'AST'] },
      { id: 'react-loop', aliases: ['ReAct'] },
    ]);

    expect(annotated.matchedIds).toEqual(['shell-ast', 'react-loop', 'kv-cache']);
    expect(annotated.html).toContain('<h2>KV Cache 原理</h2>');
    expect(annotated.html).toContain('<pre><code>KV Cache</code></pre>');
    expect(annotated.html).toContain('React 前端框架');
    expect((annotated.html.match(/data-glossary-id="react-loop"/g) ?? []).length).toBe(1);
    // Only 1 button for kv-cache (first occurrence)
    expect((annotated.html.match(/data-glossary-id="kv-cache"/g) ?? []).length).toBe(1);

    render(
      <ProseArticle
        html={annotated.html}
        glossaryTerms={{
          'kv-cache': {
            id: 'kv-cache',
            term: 'KV Cache（前缀缓存）',
            stage: 1,
            chapterHref: '/learn/stage-01/ch-01-02',
            chapterLabel: 'Ch 1.2 KV Cache',
            plainExplain: '把开头不变的计算草稿复用起来省 75% 费用。',
            csharpAnalogy: '类似 IMemoryCache 前缀键缓存。',
            pitfall: '别把当前时间塞在第 1 行。',
          },
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'KV Cache' }));
    expect(screen.getByText(/把开头不变的计算草稿复用起来/)).toBeInTheDocument();
    expect(screen.getByText(/类似 IMemoryCache 前缀键缓存/)).toBeInTheDocument();
  });

  it('completes 3-minute DiagnosticWizard and saves personalized track to IndexedDB', async () => {
    await getAgentCraftDb().learnerProfile.clear();
    render(<DiagnosticWizard />);

    const radios = screen.getAllByRole('radio');
    // Pick first option (beginner path) for each of the 6 questions (3 options each)
    for (let q = 0; q < 6; q += 1) {
      fireEvent.click(radios[q * 3]);
    }
    fireEvent.click(screen.getByRole('button', { name: /生成我的专属阶梯学习路线/ }));

    await waitFor(async () => {
      expect(screen.getByText(/L1 小白破冰起跑线/)).toBeInTheDocument();
      const saved = await getAgentCraftDb().learnerProfile.get('default');
      expect(saved?.track).toBe('beginner');
    });
  });

  it('produces non-spoiler Socratic diagnosis with C# bridge for KeyError and untouched TODOs', () => {
    const keyErr = buildSocraticDiagnosis({
      code: 'x = d["missing"]',
      hasChallenge: true,
      events: [
        {
          eventId: '2',
          timestampMs: 2,
          kind: 'run_complete',
          payload: { ok: false, error: "Traceback...\nKeyError: 'missing'" },
        },
      ],
    });
    expect(keyErr?.headline).toContain('KeyError');
    expect(keyErr?.csharpBridge).toContain('Dictionary');

    const todoErr = buildSocraticDiagnosis({
      code: '# TODO: fix\nreturn 0',
      hasChallenge: true,
      events: [
        {
          eventId: '1',
          timestampMs: 1,
          kind: 'assertion_result',
          payload: { name: 'cache_hit', passed: false, message: 'hit rate too low' },
        },
        { eventId: '2', timestampMs: 2, kind: 'run_complete', payload: { ok: false } },
      ],
    });
    expect(todoErr?.headline).toContain('TODO');
    expect(todoErr?.plainExplanation).toContain('hit rate too low');
  });

  it('operates ContextCacheBudgetLab, HybridRagLab, and RedTeamSecurityArena interactively to 100% pass', () => {
    render(<ContextCacheBudgetLab />);
    const checkboxes = screen.getAllByRole('checkbox');
    // Disable timestamp at top, enable progressive skills
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    expect(screen.getByText(/太棒了！你已同时满足/)).toBeInTheDocument();

    render(<HybridRagLab />);
    fireEvent.click(screen.getByLabelText(/开启 Contextual Retrieval/));
    fireEvent.click(screen.getByRole('button', { name: /BM25 \+ 向量/ }));
    expect(screen.getByText(/真实目标条款已命中第 1 名/)).toBeInTheDocument();

    render(<RedTeamSecurityArena />);
    const shieldBoxes = screen.getAllByRole('checkbox').slice(-4);
    shieldBoxes.forEach((cb) => fireEvent.click(cb));
    fireEvent.click(screen.getByRole('button', { name: /发起 6 轮红队攻防压测/ }));
    expect(screen.getByText(/100%（6\/6）/)).toBeInTheDocument();
  });

  it('evolves ShopPilotEvolutionMap from v0.1 to v1.0 and runs On-Call & ADR drills in DrillsArena', () => {
    render(<ShopPilotEvolutionMap />);
    fireEvent.click(screen.getByRole('button', { name: 'v0.1' }));
    expect(screen.getByText(/首个可信 ReAct 查单助手/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'v1.0' }));
    expect(screen.getByText(/180ms \(前台\)/)).toBeInTheDocument();

    render(
      <DrillsArena
        incidents={[
          {
            id: 'inc-test',
            stage: 1,
            severity: 'P0',
            title: 'On-Call 测试：账单暴涨',
            plainSummary: '大白话：缓存失效',
            chapterHref: '/learn/stage-01/ch-01-02',
            chapterLabel: 'Ch 1.2',
            alertLog: 'cache_hit_rate=0.0%',
            options: ['冻结静态前缀', '加大温度', '换模型'],
            correctIndex: 0,
            rootCause: '首行塞时间戳',
            postmortemGate: '静态前缀门禁',
          },
        ]}
        adrs={[
          {
            id: 'adr-test',
            stage: 6,
            title: 'ADR 测试：.NET 9 融合',
            plainSummary: '大白话：双栈安全握手',
            chapterHref: '/learn/stage-06/ch-06-05',
            chapterLabel: 'Ch 6.5',
            constraints: ['零越权', '4 周上线'],
            options: [
              {
                id: 'opt-a',
                label: 'A2A + MCP 双栈融合',
                recommended: true,
                scores: { cost: 92, latency: 90, safety: 98, maintainability: 95 },
                threeMonthOutcome: '4 周准时交付',
              },
              {
                id: 'opt-b',
                label: '直连财务库',
                recommended: false,
                scores: { cost: 80, latency: 90, safety: 10, maintainability: 20 },
                threeMonthOutcome: '审计事故',
              },
              {
                id: 'opt-c',
                label: '全量重写',
                recommended: false,
                scores: { cost: 20, latency: 70, safety: 90, maintainability: 40 },
                threeMonthOutcome: '错过窗口',
              },
            ],
            adrTemplate: '# ADR-007',
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /A\. 冻结静态前缀/ }));
    expect(screen.getByText(/精准止血/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /高级架构决策沙盘/ }));
    fireEvent.click(screen.getByRole('button', { name: /A2A \+ MCP 双栈融合/ }));
    expect(screen.getByText(/4 周准时交付/)).toBeInTheDocument();
  });

  it('schedules SM-2 spaced repetition, toggles Python/C# bilingual card, and exports Expert Dossier', async () => {
    const now = new Date('2026-12-13T00:00:00Z');
    const baseCard = {
      cardId: 'glossary:kv-cache',
      sourceKind: 'glossary' as const,
      stage: 1,
      prompt: '什么是 KV Cache？',
      answer: '前缀缓存复用草稿',
      explanation: '类似 IMemoryCache',
      chapterHref: '/learn/stage-01/ch-01-02',
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 0,
      nextReviewAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const step1 = scheduleSm2Review(baseCard, 5, now);
    expect(step1.intervalDays).toBe(4);
    const step2 = scheduleSm2Review(step1, 5, now);
    expect(step2.intervalDays).toBe(7);
    const step3 = scheduleSm2Review(step2, 5, now);
    expect(step3.intervalDays).toBeGreaterThan(10);
    const forgot = scheduleSm2Review(step3, 1, now);
    expect(forgot.repetitions).toBe(0);
    expect(forgot.intervalDays).toBe(1);

    let refreshed = false;
    render(
      <Sm2ReviewQueue
        cards={[baseCard]}
        onUpdated={async () => {
          refreshed = true;
        }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /先在心里想 3 秒/ }));
    expect(screen.getByText(/前缀缓存复用草稿/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /秒答掌握/ }));
    await waitFor(() => expect(refreshed).toBe(true));

    const pattern = getBilingualPatternForChapter('ch-06-05');
    expect(pattern).not.toBeNull();
    render(<BilingualPatternCard pattern={pattern!} />);
    fireEvent.click(screen.getByRole('tab', { name: 'C# (.NET 9)' }));
    expect(screen.getByText(/MapPost/)).toBeInTheDocument();

    expect(determineMasteryRank(90)).toContain('L4');
    const dossier = buildExpertDossierMarkdown({
      radar: [{ dimension: 'foundations', label: 'Agent 地基与思维', stage: 0, score: 88 }],
      completedChapters: [{ chapterId: 'ch-00-01', status: 'completed', lastVisitedAt: now.toISOString() }],
      passedLabs: [
        {
          labId: 'lab-06-05',
          codeFiles: {},
          passedAssertions: 12,
          totalAssertions: 12,
          verifiedVia: 'cli_receipt',
          solvedMode: 'challenge',
          receiptHash: 'sha256-abc123',
          updatedAt: now.toISOString(),
        },
      ],
      quizAttempts: [{ quizId: 'quiz-00-01', score: 100, answers: [0], completedAt: now.toISOString() }],
      drillAttempts: [
        { drillId: 'inc-00', kind: 'incident', stage: 0, passed: true, selectedOption: '1', score: 100, completedAt: now.toISOString() },
      ],
      reviewCards: [step2],
    });
    expect(dossier).toContain('sha256-abc123');
    expect(dossier).toContain('独立 TODO 挑战通关：**1 项**');
  });
});
