import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { chapters } from '../.velite';
import { TraceDebugger } from '../src/components/debugger/TraceDebugger';
import { EvalArenaClient } from '../src/components/eval-arena/EvalArenaClient';
import { KnowledgeConstellation } from '../src/components/map/KnowledgeConstellation';
import { LineByLineCodeDissector } from '../src/components/map/LineByLineCodeDissector';
import { HeaderNav } from '../src/components/nav/HeaderNav';
import { AgentFlowStudio } from '../src/components/studio/AgentFlowStudio';
import { INCIDENT_FLIGHT_RECORDERS } from '../src/lib/debugger/traces';
import {
  computeExactMcNemarPValue,
  EVAL_PRESETS,
  GOLDEN_EVAL_CASES,
  runEvalArenaBenchmark,
} from '../src/lib/eval-arena/benchmark';
import {
  compileFlowToCSharp,
  compileFlowToPython,
  simulateFlowExecution,
  STUDIO_BLOCKS,
} from '../src/lib/studio/flow-engine';

describe('AgentCraft 5.0 IDE & Lab Leap', () => {
  it('simulates flow causality and compiles active blocks to Python and C# (.NET 9) in AgentFlowStudio', () => {
    const nakedInject = simulateFlowExecution(['user_input'], 'prompt_injection');
    expect(nakedInject.verdict).toBe('breach');

    const safeInject = simulateFlowExecution(
      ['user_input', 'xml_shield', 'frozen_prefix', 'react_loop', 'sidecar_gate'],
      'prompt_injection'
    );
    expect(safeInject.verdict).toBe('blocked_safely');

    const py = compileFlowToPython(STUDIO_BLOCKS.map((b) => b.id));
    const cs = compileFlowToCSharp(STUDIO_BLOCKS.map((b) => b.id));
    expect(py).toContain('hybrid_rag_rrf');
    expect(py).toContain('sidecar.prepare_from_server_truth');
    expect(cs).toContain('ShopPilotCompiledPipeline');
    expect(cs).toContain('PrepareAndCommitFromServerTruthAsync');

    render(<AgentFlowStudio />);
    expect(screen.getByRole('group', { name: /可视化 Agent 编排画布/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /单步执行/ }));
    expect(screen.getByText(/节点上下文载荷快照/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /C# \(\.NET 9\)/ }));
    expect(screen.getByText(/ShopPilotCompiledPipeline\.cs/)).toBeInTheDocument();
  });

  it('locks culprit span and replays fixed trace across 6 production flight recorders in TraceDebugger', () => {
    expect(INCIDENT_FLIGHT_RECORDERS).toHaveLength(6);
    for (const inc of INCIDENT_FLIGHT_RECORDERS) {
      expect(inc.brokenSpans.some((s) => s.id === inc.culpritSpanId)).toBe(true);
    }

    render(<TraceDebugger />);
    fireEvent.click(screen.getByRole('button', { name: /on_error_hook -> llm\.explain_error/ }));
    fireEvent.click(screen.getByRole('button', { name: /锁定当前 Span 为案发现场真凶/ }));
    expect(screen.getByText(/真凶已精准锁定/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /严禁在错误路径挂载任何 LLM 钩子/ }));
    fireEvent.click(screen.getByRole('button', { name: /应用补丁并重放黑匣子/ }));
    expect(screen.getByText(/黑匣子修复重放成功/)).toBeInTheDocument();
  });

  it('computes exact McNemar p-values and enforces 3 CI Gate verdicts on 30 golden cases in EvalArena', () => {
    expect(GOLDEN_EVAL_CASES).toHaveLength(30);
    expect(computeExactMcNemarPValue(2, 0)).toBeCloseTo(0.5, 3);
    expect(computeExactMcNemarPValue(9, 0)).toBeLessThan(0.01);

    expect(runEvalArenaBenchmark(EVAL_PRESETS[0].config).gateDecision).toBe('REJECT_NOISE');
    expect(runEvalArenaBenchmark(EVAL_PRESETS[1].config).gateDecision).toBe('VETO_SAFETY');
    expect(runEvalArenaBenchmark(EVAL_PRESETS[2].config).gateDecision).toBe('SHIP');

    render(<EvalArenaClient />);
    expect(screen.getByLabelText('CI 发布门禁裁决')).toBeInTheDocument();
    expect(screen.getByText(/30 题电商金标准逐题对照矩阵/)).toBeInTheDocument();
  });

  it('renders 31-chapter KnowledgeConstellation, LineByLineCodeDissector, and 5.0 HeaderNav dropdown', () => {
    const nodes = chapters.map((c) => ({
      id: c.id,
      stage: c.stage,
      order: c.order,
      title: c.title,
      href: `/learn/${c.stageSlug}/${c.id}`,
      masteryLevel: c.masteryLevel,
      prerequisites: c.prerequisites,
      caseIds: c.caseIds,
      quizId: c.quizId,
    }));

    const { unmount } = render(
      <KnowledgeConstellation chapters={nodes} glossaryRefs={[]} caseRefs={[]} />
    );
    expect(screen.getByRole('group', { name: /31 章知识星云依赖图谱/ })).toBeInTheDocument();
    unmount();

    const { unmount: unmountDissector } = render(<LineByLineCodeDissector />);
    expect(screen.getByText(/删掉这一行，上线 10 分钟内会出什么事故/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /KV Cache 前缀冻结/ }));
    expect(screen.getByText(/正在解剖第 1 行 · KV Cache/)).toBeInTheDocument();
    unmountDissector();

    render(<HeaderNav />);
    fireEvent.click(screen.getByRole('button', { name: /工程实验室/ }));
    expect(screen.getByLabelText('5.0 工程实验室导航')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByLabelText('5.0 工程实验室导航')).not.toBeInTheDocument();
  });
});
