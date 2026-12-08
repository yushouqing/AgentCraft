import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CasesExplorer } from '../src/components/cases/CasesExplorer';
import { GlobalSearchModal } from '../src/components/nav/GlobalSearchModal';
import { ChapterNotesAndStatus } from '../src/components/workbench/ChapterNotesAndStatus';
import { ChapterT3LabClient } from '../src/components/workbench/ChapterT3LabClient';
import { notifyProgressUpdated } from '../src/components/workbench/InteractiveSidebar';
import { LabPanel } from '../src/components/workbench/LabPanel';
import { TechRadarBoard } from '../src/components/radar/TechRadarBoard';
import { highlightCode, highlightMarkdownHtml } from '../src/lib/syntax/highlight';
import { getAgentCraftDb } from '../src/store/db';

describe('Enhanced learning UX features', () => {
  it('opens GlobalSearchModal via portal to document.body, filters results, and does not hijack Ctrl+K inside inputs', () => {
    render(
      <header data-testid="sticky-header">
        <input aria-label="编辑器输入" />
        <GlobalSearchModal
          items={[
            {
              id: 'ch-01-02',
              kind: 'chapter',
              title: 'Ch 1.2 · KV Cache',
              subtitle: '前缀缓存铁律',
              href: '/learn/stage-01/ch-01-02',
              badge: 'L1 · v0.2a',
            },
            {
              id: 'case-06-07',
              kind: 'case',
              title: 'ShopPilot v1.0 .NET 9 企业融合',
              subtitle: 'A2A & MCP',
              href: '/cases#case-06-07',
              badge: 'ShopPilot v1.0',
            },
          ]}
        />
      </header>
    );

    // Ctrl+K inside an editable input must NOT hijack and open the modal
    const externalInput = screen.getByLabelText('编辑器输入');
    fireEvent.keyDown(externalInput, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /打开全站搜索/ }));
    const dialog = screen.getByRole('dialog');
    // Portal must mount directly under document.body, outside the sticky header
    expect(dialog.parentElement).toBe(document.body);

    const input = screen.getByPlaceholderText(/输入关键词/);
    fireEvent.change(input, { target: { value: 'NET 9' } });
    expect(screen.getByText(/ShopPilot v1.0 .NET 9 企业融合/)).toBeInTheDocument();
    expect(screen.queryByText(/KV Cache/)).not.toBeInTheDocument();
  });

  it('filters CasesExplorer by ShopPilot spine and stage', () => {
    render(
      <CasesExplorer
        items={[
          {
            id: 'case-00-01',
            stage: 0,
            difficulty: '1',
            isShopPilot: true,
            shopPilotVersion: 'v0.1a',
            title: 'ShopPilot v0.1a 幻觉案例',
            maturity: 'production',
            context: 'ctx',
            failurePattern: 'fail',
            rootCause: 'root',
            productionFix: 'fix',
            chapterHref: '/learn/stage-00/ch-00-01',
            chapterLabel: 'Ch 0.1',
          },
          {
            id: 'case-04-04',
            stage: 4,
            difficulty: '2',
            isShopPilot: false,
            title: 'Shell AST 绕过复盘',
            maturity: 'production',
            context: 'ctx',
            failurePattern: 'fail',
            rootCause: 'root',
            productionFix: 'fix',
            chapterHref: '/learn/stage-04/ch-04-03',
            chapterLabel: 'Ch 4.3',
          },
        ]}
      />
    );

    expect(screen.getByText(/ShopPilot v0.1a 幻觉案例/)).toBeInTheDocument();
    expect(screen.getByText(/Shell AST 绕过复盘/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /只看 ShopPilot/ }));
    expect(screen.getByText(/ShopPilot v0.1a 幻觉案例/)).toBeInTheDocument();
    expect(screen.queryByText(/Shell AST 绕过复盘/)).not.toBeInTheDocument();
  });

  it('persists completion, supports toggling pure bookmark across revisits, and syncs on external lab completion', async () => {
    const { unmount } = render(<ChapterNotesAndStatus chapterId="ch-00-02" chapterTitle="Ch 0.2 测试" />);

    // Bookmark without note -> revisit -> un-bookmark must cleanly delete record
    fireEvent.click(screen.getByRole('button', { name: /收藏书签/ }));
    await waitFor(async () => {
      const rec = await getAgentCraftDb().notesAndBookmarks.get('note:ch-00-02');
      expect(rec).toBeDefined();
      expect(rec?.markdown).toBe('');
    });

    unmount();
    render(<ChapterNotesAndStatus chapterId="ch-00-02" chapterTitle="Ch 0.2 测试" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /已收藏书签/ })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /已收藏书签/ }));
    await waitFor(async () => {
      const rec = await getAgentCraftDb().notesAndBookmarks.get('note:ch-00-02');
      expect(rec).toBeUndefined();
    });

    // External lab pass updates IndexedDB and dispatches PROGRESS_UPDATED_EVENT
    await getAgentCraftDb().chapterProgress.put({
      chapterId: 'ch-00-02',
      status: 'completed',
      lastVisitedAt: new Date().toISOString(),
    });
    notifyProgressUpdated();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /本章已掌握/ })).toBeInTheDocument();
    });

    // Save markdown note
    fireEvent.click(screen.getByRole('button', { name: /记学习笔记/ }));
    fireEvent.change(screen.getByLabelText(/本章学习笔记/), {
      target: { value: 'LLM 本质是无状态条件概率分布' },
    });
    fireEvent.click(screen.getByRole('button', { name: /保存笔记/ }));

    await waitFor(async () => {
      const note = await getAgentCraftDb().notesAndBookmarks.get('note:ch-00-02');
      expect(note?.markdown).toContain('无状态条件概率分布');
    });
  });

  it('renders built-in multi-file source code viewer and switches to CLI receipt verifier in ChapterT3LabClient', () => {
    render(
      <ChapterT3LabClient
        chapterId="ch-06-02"
        labId="lab-06-02"
        cliCommand="uv --directory labs run agent-lab verify lab-06-02"
        runtimeBadges={['T3 离线验收']}
        sourceFiles={[
          { label: 'a2a_interop.py', relPath: 'labs/stage_06/a2a_interop.py', language: 'python', content: 'class A2ATask: pass' },
          { label: 'Program.cs (.NET 9)', relPath: 'labs/dotnet/Program.cs', language: 'csharp', content: 'app.MapPost("/a2a/tasks")' },
        ]}
      />
    );

    expect(screen.getByText(/class A2ATask: pass/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Program\.cs/ }));
    expect(screen.getByText(/app\.MapPost/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /CLI 离线验收与收据同步/ }));
    expect(screen.getByText(/uv --directory labs run agent-lab verify lab-06-02/)).toBeInTheDocument();
  });

  it('highlights Python/C# code cleanly and strictly escapes raw HTML/XSS payloads', () => {
    const pyHtml = highlightCode('def check(x):\n    return "<script>alert(1)</script>"', 'python');
    expect(pyHtml).toContain('class="tok-kw">def</span>');
    expect(pyHtml).not.toContain('<script>');
    expect(pyHtml).toContain('&lt;script&gt;');

    const mdHtml = highlightMarkdownHtml(
      '<pre><code class="language-csharp">public record Order(List&#x3C;int> Ids); // a &#x26;&#x26; b</code></pre>'
    );
    expect(mdHtml).toContain('class="code-lang-badge">csharp</span>');
    expect(mdHtml).toContain('class="tok-kw">record</span>');
    expect(mdHtml).not.toContain('&amp;#x3C;');
    expect(mdHtml).toContain('&lt;');
    expect(mdHtml).toContain('&amp;&amp;');
  });

  it('supports dual-mode TODO challenge, progressive hints, and reference solution toggle in LabPanel', () => {
    render(
      <LabPanel
        labId="lab-00-02"
        starterCode="print('SOLUTION_CODE')"
        challengeCode="# TODO: fix\nprint('CHALLENGE_CODE')"
        challengeHints={['第一步：检查函数返回值', '第二步：追加历史消息']}
      />
    );

    expect(screen.getByRole('button', { name: /动手挑战（TODO）/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /查看分步提示（共 2 条）/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /查看分步提示/ }));
    expect(screen.getByText(/第一步：检查函数返回值/)).toBeInTheDocument();
    expect(screen.queryByText(/第二步：追加历史消息/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /下一条提示/ }));
    expect(screen.getByText(/第二步：追加历史消息/)).toBeInTheDocument();
  });

  it('renders interactive concentric TechRadarBoard SVG, filters by category/search, and links to stage', () => {
    render(
      <TechRadarBoard
        quarter="2026 Q4"
        items={[
          {
            id: 'r1',
            title: 'MCP Streamable HTTP',
            category: 'protocol',
            ring: 'adopt',
            maturity: 'production',
            relatedStage: 3,
            lastReviewedAt: '2026-12-08',
            summary: '统一单端点协议',
            whenToUse: '企业微服务',
            whenToAvoid: '旧版双端点',
          },
          {
            id: 'r2',
            title: 'On-Policy Distillation',
            category: 'post-training',
            ring: 'assess',
            maturity: 'frontier',
            relatedStage: 6,
            lastReviewedAt: '2026-12-08',
            summary: '在轨蒸馏前沿',
            whenToUse: '后训练提效',
            whenToAvoid: '无沙盒时',
          },
        ]}
      />
    );

    expect(screen.getByRole('img', { name: /四环技术雷达可视化图/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '协议与连接' }));
    expect(screen.getByRole('heading', { name: /MCP Streamable HTTP/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /On-Policy Distillation/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /前往关联阶段 Stage 3 学习/ })).toHaveAttribute(
      'href',
      '/learn/stage-03/ch-03-01'
    );
  });
});
