import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GlobalSearchModal } from '../src/components/nav/GlobalSearchModal';
import { ExpertCertificateCard } from '../src/components/progress/ExpertCertificateCard';
import { ShopPilotEvolutionMap } from '../src/components/shoppilot/ShopPilotEvolutionMap';
import { InlineCodeText } from '../src/components/ui/InlineCodeText';
import { SocraticAiTutorDrawer } from '../src/components/workbench/SocraticAiTutorDrawer';
import { listAllBilingualPatternChapterIds } from '../src/lib/content/bilingual-patterns';
import { chapters, glossary } from '../.velite';
import { annotateGlossaryHtml } from '../src/lib/syntax/glossary-annotate';
import { PyodideWorkerRunner } from '../src/runners/pyodide-runner';

describe('AgentCraft 3.0 Perfection Upgrade', () => {
  it('renders InlineCodeText with styled code spans and zero literal backticks', () => {
    const { container } = render(
      <InlineCodeText text="请检查 `tool_call_id` 是否与 `role='tool'` 成对匹配。" />
    );
    expect(container.textContent).not.toContain('`');
    const codes = container.querySelectorAll('code');
    expect(codes).toHaveLength(2);
    expect(codes[0]?.textContent).toBe('tool_call_id');
    expect(codes[1]?.textContent).toBe("role='tool'");
  });

  it('annotates inline glossary terms across all 31/31 chapters without touching pre code blocks', () => {
    const terms = glossary[0]?.terms ?? [];
    expect(terms.length).toBeGreaterThanOrEqual(50);

    const zeroMatchChapters: string[] = [];
    for (const ch of chapters) {
      const { html, matchedIds } = annotateGlossaryHtml(ch.body, terms);
      if (matchedIds.length === 0) {
        zeroMatchChapters.push(ch.id);
      }
      // Verify pre blocks never receive glossary-term buttons inside them
      const preBlocks = html.match(/<pre\b[\s\S]*?<\/pre>/gi) ?? [];
      for (const block of preBlocks) {
        expect(block).not.toContain('glossary-term');
      }
    }
    expect(zeroMatchChapters).toEqual([]);
  });

  it('covers all 31/31 chapters with bilingual Python and C# (.NET 9) pattern cards', () => {
    const covered = new Set(listAllBilingualPatternChapterIds());
    const missing = chapters.map((c) => c.id).filter((id) => !covered.has(id));
    expect(missing).toEqual([]);
  });

  it('supports keyboard ArrowDown/ArrowUp/Enter navigation in GlobalSearchModal', () => {
    render(
      <GlobalSearchModal
        items={[
          {
            id: 'ch-00-01',
            kind: 'chapter',
            title: 'Ch 0.1 · Token 直觉',
            subtitle: '概率采样',
            href: '/learn/stage-00/ch-00-01',
            badge: 'L1',
          },
          {
            id: 'ch-01-02',
            kind: 'chapter',
            title: 'Ch 1.2 · KV Cache 铁律',
            subtitle: '前缀缓存',
            href: '/learn/stage-01/ch-01-02',
            badge: 'L2',
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /打开全站搜索/ }));
    const input = screen.getByPlaceholderText(/输入关键词/);
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('preserves idle warm worker and ignores mismatched runId on abortIfRunning()', async () => {
    const terminate = vi.fn();
    let onmessageCb: ((ev: { data: unknown }) => void) | null = null;
    const fakeWorker = {
      postMessage: vi.fn(() => {
        setTimeout(() => {
          onmessageCb?.({
            data: {
              type: 'event',
              event: {
                eventId: 'done-1',
                timestampMs: Date.now(),
                kind: 'run_complete',
                payload: { ok: true },
              },
            },
          });
        }, 5);
      }),
      terminate,
      get onmessage() {
        return onmessageCb;
      },
      set onmessage(fn) {
        onmessageCb = fn;
      },
      onerror: null as ((ev: { message?: string }) => void) | null,
    };

    const runner = new PyodideWorkerRunner(() => fakeWorker);
    // Warm up the worker by completing one run
    await runner.run(
      { labId: 'lab-00-03', mode: 'pyodide', files: { 'main.py': 'print(1)' }, entryPoint: 'main.py', timeoutMs: 2000 },
      () => {}
    );
    // Worker is now warm and idle: abortIfRunning must NOT kill it!
    await runner.abortIfRunning('lab-00-03');
    expect(terminate).not.toHaveBeenCalled();

    // Start a run for lab-01-02; stale unmount abort from lab-00-03 must NOT kill lab-01-02
    const inFlight = runner.run(
      { labId: 'lab-01-02', mode: 'pyodide', files: { 'main.py': 'print(2)' }, entryPoint: 'main.py', timeoutMs: 2000 },
      () => {}
    );
    await runner.abortIfRunning('lab-00-03');
    expect(terminate).not.toHaveBeenCalled();
    await inFlight;
  });

  it('renders SocraticAiTutorDrawer for zero-key guidance and BYOK non-spoiler Q&A', async () => {
    const onOpenByok = vi.fn();
    const { rerender } = render(
      <SocraticAiTutorDrawer
        open={true}
        onClose={vi.fn()}
        labId="lab-01-02"
        code="print('hello')"
        failedSummary="Assertion failed: prefix_cache_hit"
        byok={null}
        onOpenByok={onOpenByok}
      />
    );

    expect(screen.getByText(/零 Key 也能通关/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /去配置自带密钥/ }));
    expect(onOpenByok).toHaveBeenCalled();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '检查一下你是否把 `timestamp` 放在了第 1 行？' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    rerender(
      <SocraticAiTutorDrawer
        open={true}
        onClose={vi.fn()}
        labId="lab-01-02"
        code="print('hello')"
        failedSummary="Assertion failed: prefix_cache_hit"
        byok={{ provider: 'openai', model: 'gpt-4o-mini', apiKey: 'sk-test-123456' }}
        onOpenByok={onOpenByok}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /用 C# \/ \.NET 工程师的视角解释/ }));
    await waitFor(() => {
      expect(screen.getByText(/检查一下你是否把/)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/llm-proxy',
      expect.objectContaining({ method: 'POST' })
    );
    fetchSpy.mockRestore();
  });

  it('renders printable ExpertCertificateCard with SHA-256 receipts and invokes window.print', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(
      <ExpertCertificateCard
        rankTitle="L3 生产架构师"
        overallAvg={78}
        completedChaptersCount={24}
        totalChaptersCount={31}
        passedLabs={[
          {
            labId: 'lab-04-03',
            codeFiles: {},
            passedAssertions: 3,
            totalAssertions: 3,
            verifiedVia: 'cli_receipt',
            receiptHash: 'abcdef1234567890fedcba',
            updatedAt: '2026-12-15T00:00:00Z',
          },
        ]}
        independentSolvedCount={12}
        drillAttempts={[
          { drillId: 'inc-1', kind: 'incident', stage: 1, passed: true, selectedOption: 'A', score: 100, completedAt: '2026-12-15T00:00:00Z' },
        ]}
        radar={[{ dimension: 'foundations', stage: 0, label: '底层直觉', score: 85 }]}
      />
    );

    expect(screen.getByText('AI Agent 工程化能力成长证书')).toBeInTheDocument();
    expect(screen.getByText(/lab-04-03 · abcdef123456/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('证书署名'), { target: { value: 'Yusho Architect' } });
    expect(screen.getByText('Yusho Architect')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /打印 \/ 导出 PDF 证书/ }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('renders interactive SVG system architecture topology in ShopPilotEvolutionMap', () => {
    render(<ShopPilotEvolutionMap />);
    expect(screen.getByRole('img', { name: /ShopPilot v1\.0 系统架构数据流拓扑图/ })).toBeInTheDocument();
    expect(screen.getByText(/交互式系统架构数据流拓扑图/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'v0.1' }));
    expect(screen.getByRole('img', { name: /ShopPilot v0\.1 系统架构数据流拓扑图/ })).toBeInTheDocument();
  });
});
