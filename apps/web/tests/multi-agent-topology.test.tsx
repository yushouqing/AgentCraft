import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MultiAgentTopologyVisualizer } from '../src/components/xray/MultiAgentTopologyVisualizer';
import {
  TOPOLOGY_MODES,
  VFS_FOUR_ZONES,
  simulateCascadeCancellation,
} from '../src/lib/xray/multi-agent-topology';

describe('multi-agent-topology engine', () => {
  it('defines OS-isomorphic modes and 4-zone VFS isolation model', () => {
    expect(TOPOLOGY_MODES.map((m) => m.id)).toEqual(['shared_thread', 'isolated_process', 'handoff_mesh']);
    expect(VFS_FOUR_ZONES.map((z) => z.mount)).toEqual(['/readonly', '/scratch', '/ipc', '/artifacts']);
  });

  it('simulates race lock winner and SIGTERM -> SIGKILL cascade cancellation with zero orphans', () => {
    const res = simulateCascadeCancellation('worker-policy', 'worker-fraud');
    expect(res.winnerId).toBe('worker-policy');
    expect(res.orphanCount).toBe(0);

    const winner = res.workers.find((w) => w.id === 'worker-policy');
    const killed = res.workers.find((w) => w.id === 'worker-fraud');
    const graceful = res.workers.find((w) => w.id === 'worker-price');

    expect(winner?.state).toBe('completed_winner');
    expect(killed?.state).toBe('killed_sigkill');
    expect(graceful?.state).toBe('cancelled_sigterm');
    expect(res.auditLog.some((e) => e.includes('SIGTERM'))).toBe(true);
    expect(res.auditLog.some((e) => e.includes('SIGKILL'))).toBe(true);

    // Even if winnerId equals default stubbornWorkerId, escalation falls back cleanly without breaking
    const sameWinner = simulateCascadeCancellation('worker-fraud', 'worker-fraud');
    expect(sameWinner.winnerId).toBe('worker-fraud');
    expect(sameWinner.orphanCount).toBe(0);
    expect(sameWinner.auditLog.some((e) => e.includes('SIGKILL'))).toBe(true);
  });
});

describe('MultiAgentTopologyVisualizer UI', () => {
  it('switches topology modes and triggers interactive SIGTERM -> SIGKILL cascade cancellation', () => {
    render(<MultiAgentTopologyVisualizer />);
    expect(screen.getByText(/多 Agent 操作系统同构与控制平面模拟器/)).toBeInTheDocument();
    expect(screen.getByText(/\/readonly/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /竞态锁 & 级联取消/ }));
    fireEvent.click(screen.getByRole('button', { name: /触发首胜锁 \+ 级联取消/ }));
    expect(screen.getByText(/孤儿任务数：0/)).toBeInTheDocument();
    expect(screen.getByText(/\[SIGKILL\] worker-fraud/)).toBeInTheDocument();
  });
});
