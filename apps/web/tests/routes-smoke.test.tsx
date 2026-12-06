import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from '../src/app/page';
import { ProgressDashboard } from '../src/components/progress/ProgressDashboard';
import { TechRadarBoard } from '../src/components/radar/TechRadarBoard';

describe('Core routes smoke', () => {
  it('renders the 4 Mastery Levels and ShopPilot roadmap link on HomePage', () => {
    render(<HomePage />);
    expect(screen.getByText(/L1 小白破冰/)).toBeInTheDocument();
    expect(screen.getByText(/L2 工程入门/)).toBeInTheDocument();
    expect(screen.getByText(/L3 生产架构/)).toBeInTheDocument();
    expect(screen.getByText(/L4 专家前沿/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /开始 Stage 0 第一课/ });
    expect(link).toHaveAttribute('href', '/learn/stage-00/ch-00-01');
    expect(screen.getAllByText(/31 章/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/45 例原创案例/)).toBeInTheDocument();
    expect(screen.getByText(/21 篇 L1\/L2\/L3 三阶延伸/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Stage 6 · 多 Agent、多模态与后训练/ })).toHaveAttribute(
      'href',
      '/learn/stage-06/ch-06-01'
    );
  });

  it('renders all 4 Tech Radar rings and filters items when selecting a ring', () => {
    render(
      <TechRadarBoard
        quarter="2026 Q4"
        items={[
          {
            id: 'a1',
            title: 'MCP Streamable HTTP',
            category: 'protocol',
            ring: 'adopt',
            maturity: 'production',
            relatedStage: 3,
            lastReviewedAt: '2026-12-06',
            summary: 'Standard protocol',
            whenToUse: 'Always',
            whenToAvoid: 'Tiny scripts',
          },
          {
            id: 'h1',
            title: 'Raw text prompt concat',
            category: 'runtime',
            ring: 'hold',
            maturity: 'production',
            relatedStage: 1,
            lastReviewedAt: '2026-12-06',
            summary: 'Legacy',
            whenToUse: 'Rare',
            whenToAvoid: 'Production',
          },
        ]}
      />
    );
    expect(screen.getByText('MCP Streamable HTTP')).toBeInTheDocument();
    expect(screen.getByText('Raw text prompt concat')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Adopt/ }));
    expect(screen.getByText('MCP Streamable HTTP')).toBeInTheDocument();
    expect(screen.queryByText('Raw text prompt concat')).not.toBeInTheDocument();
  });

  it('renders 7-dimension skill radar summary and JSON backup controls on ProgressDashboard', () => {
    render(<ProgressDashboard />);
    expect(screen.getByText(/7 维专家能力雷达/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /导出 JSON 备份/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /导出 Markdown 笔记/ })).toBeInTheDocument();
  });
});
