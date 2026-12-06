import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PrefixCacheInspector } from '../src/components/xray/PrefixCacheInspector';
import { StateDiffViewer } from '../src/components/xray/StateDiffViewer';
import { TraceWaterfall } from '../src/components/xray/TraceWaterfall';
import type { AgentTraceEvent } from '../src/lib/types/runner';
import { buildPrefixCacheReport } from '../src/lib/xray/prefix-cache';
import { buildStateDiffs } from '../src/lib/xray/state-diff';
import { buildWaterfallSpans } from '../src/lib/xray/waterfall';

describe('X-Ray Derivation Engines & Visualizers', () => {
  it('PrefixCacheInspector handles empty events, 0-token turns, and multi-turn cache savings without NaN', () => {
    const empty = buildPrefixCacheReport([]);
    expect(empty.turns).toEqual([]);
    expect(empty.overallHitRatio).toBe(0);
    expect(empty.estimatedSavingsPct).toBe(0);

    const events: AgentTraceEvent[] = [
      {
        eventId: '1',
        timestampMs: 10,
        kind: 'llm_request',
        payload: {
          turn: 1,
          cache: {
            totalTokens: 100,
            cachedTokens: 0,
            uncachedTokens: 100,
            cacheHitRatio: 0,
            segmentBreakdown: [{ role: 'system', totalTokens: 100, cachedTokens: 0, uncachedTokens: 100 }],
          },
        },
      },
      {
        eventId: '2',
        timestampMs: 50,
        kind: 'llm_request',
        payload: {
          turn: 2,
          cache: {
            totalTokens: 120,
            cachedTokens: 100,
            uncachedTokens: 20,
            cacheHitRatio: 0.8333,
            segmentBreakdown: [
              { role: 'system', totalTokens: 100, cachedTokens: 100, uncachedTokens: 0 },
              { role: 'user', totalTokens: 20, cachedTokens: 0, uncachedTokens: 20 },
            ],
          },
        },
      },
    ];
    const report = buildPrefixCacheReport(events);
    expect(report.turns).toHaveLength(2);
    expect(report.overallHitRatio).toBeGreaterThan(0.4);
    expect(report.estimatedSavingsPct).toBeGreaterThan(35);

    render(<PrefixCacheInspector events={events} />);
    expect(screen.getByText(/Turn 2/)).toBeInTheDocument();
    expect(screen.getByText(/83%/)).toBeInTheDocument();
  });

  it('TraceWaterfall pairs tool_start/tool_end and gracefully closes unclosed/aborted spans without NaN', () => {
    const events: AgentTraceEvent[] = [
      { eventId: '1', timestampMs: 100, kind: 'llm_request', payload: { turn: 1 } },
      { eventId: '2', timestampMs: 250, kind: 'llm_response', payload: { turn: 1, latency_ms: 150, prompt_tokens: 60, completion_tokens: 20 } },
      { eventId: '3', timestampMs: 260, kind: 'tool_start', payload: { name: 'get_order_status', args: { order_id: 'ORD-1001' } } },
      { eventId: '4', timestampMs: 295, kind: 'tool_end', payload: { name: 'get_order_status', result: '{"status":"Shipped"}' } },
      { eventId: '5', timestampMs: 300, kind: 'tool_start', payload: { name: 'hung_tool' } }, // unclosed!
    ];
    const spans = buildWaterfallSpans(events);
    expect(spans).toHaveLength(3);
    expect(spans[1].durationMs).toBe(35);
    expect(spans[2].status).toBe('interrupted');
    expect(Number.isNaN(spans[2].widthPct)).toBe(false);

    render(<TraceWaterfall events={events} />);
    expect(screen.getByText(/get_order_status/)).toBeInTheDocument();
    expect(screen.getByText(/hung_tool/)).toBeInTheDocument();
  });

  it('StateDiffViewer computes added, changed, and removed keys across snapshots including first turn', () => {
    const events: AgentTraceEvent[] = [
      {
        eventId: 's1',
        timestampMs: 100,
        kind: 'state_snapshot',
        payload: { label: 'Turn 1 状态栏', state: { attempts: 1, active_skill: 'none', msg_count: 2 } },
      },
      {
        eventId: 's2',
        timestampMs: 200,
        kind: 'state_snapshot',
        payload: { label: 'Turn 2 状态栏', state: { attempts: 2, active_skill: 'refund_policy', compressed: true } },
      },
    ];
    const diffs = buildStateDiffs(events);
    expect(diffs).toHaveLength(2);
    expect(diffs[0].entries.every((e) => e.change === 'added')).toBe(true);
    expect(diffs[1].entries.find((e) => e.key === 'attempts')?.change).toBe('changed');
    expect(diffs[1].entries.find((e) => e.key === 'compressed')?.change).toBe('added');
    expect(diffs[1].entries.find((e) => e.key === 'msg_count')?.change).toBe('removed');

    render(<StateDiffViewer events={events} />);
    expect(screen.getByText(/Turn 2 状态栏/)).toBeInTheDocument();
    expect(screen.getByText(/refund_policy/)).toBeInTheDocument();
  });

  it('handles 0-token turns, orphan tool_end without stealing open tools, overlapping open LLM, and 3 vs "3" state diffs', () => {
    // 1. PrefixCache 0-token turn & clamped overflow
    const zeroEvents: AgentTraceEvent[] = [
      {
        eventId: 'z1',
        timestampMs: 1,
        kind: 'llm_request',
        payload: {
          turn: 1,
          cache: {
            totalTokens: 0,
            cachedTokens: 0,
            uncachedTokens: 0,
            segmentBreakdown: [{ role: 'system', totalTokens: 0, cachedTokens: 0, uncachedTokens: 0 }],
          },
        },
      },
    ];
    const { container } = render(<PrefixCacheInspector events={zeroEvents} />);
    const uncachedBar = container.querySelector('[title="未命中 / 需重新 Prefill"]') as HTMLElement;
    expect(uncachedBar.style.width).toBe('0%');

    // 2. Waterfall: orphan tool_end must NOT steal open tool_a; second llm_request must flush first as interrupted
    const wfEvents: AgentTraceEvent[] = [
      { eventId: 'l1', timestampMs: 10, kind: 'llm_request', payload: { turn: 1 } },
      { eventId: 'l2', timestampMs: 20, kind: 'llm_request', payload: { turn: 2 } },
      { eventId: 'l2r', timestampMs: 50, kind: 'llm_response', payload: { turn: 2, latency_ms: 30 } },
      { eventId: 'ta', timestampMs: 60, kind: 'tool_start', payload: { name: 'tool_a' } },
      { eventId: 'tb_end', timestampMs: 70, kind: 'tool_end', payload: { name: 'orphan_tool_b' } },
    ];
    const spans = buildWaterfallSpans(wfEvents);
    expect(spans.find((s) => s.label.includes('Turn 1'))?.status).toBe('interrupted');
    expect(spans.find((s) => s.label.includes('tool_a'))?.status).toBe('interrupted');

    // 3. StateDiff: 3 vs "3" is 'changed', not 'unchanged'
    const typeDiffs = buildStateDiffs([
      { eventId: 'd1', timestampMs: 1, kind: 'state_snapshot', payload: { label: 'S1', state: { attempts: 3 } } },
      { eventId: 'd2', timestampMs: 2, kind: 'state_snapshot', payload: { label: 'S2', state: { attempts: '3' } } },
    ]);
    expect(typeDiffs[1].entries.find((e) => e.key === 'attempts')?.change).toBe('changed');
  });
});
