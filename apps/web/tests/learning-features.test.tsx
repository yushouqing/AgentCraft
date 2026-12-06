import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CasesExplorer } from '../src/components/cases/CasesExplorer';
import { GlobalSearchModal } from '../src/components/nav/GlobalSearchModal';
import { ChapterNotesAndStatus } from '../src/components/workbench/ChapterNotesAndStatus';
import { ChapterT3LabClient } from '../src/components/workbench/ChapterT3LabClient';
import { getAgentCraftDb } from '../src/store/db';

describe('Enhanced learning UX features', () => {
  it('opens GlobalSearchModal and filters across chapters and cases', () => {
    render(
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
    );

    fireEvent.click(screen.getByRole('button', { name: /打开全站搜索/ }));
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

  it('persists chapter completion and markdown notes in IndexedDB via ChapterNotesAndStatus', async () => {
    render(<ChapterNotesAndStatus chapterId="ch-00-01" chapterTitle="Ch 0.1 启蒙" />);

    fireEvent.click(screen.getByRole('button', { name: /标记本章已掌握/ }));
    await waitFor(async () => {
      const rec = await getAgentCraftDb().chapterProgress.get('ch-00-01');
      expect(rec?.status).toBe('completed');
    });

    fireEvent.click(screen.getByRole('button', { name: /记学习笔记/ }));
    fireEvent.change(screen.getByLabelText(/本章学习笔记/), {
      target: { value: 'LLM 本质是无状态条件概率分布' },
    });
    fireEvent.click(screen.getByRole('button', { name: /保存笔记/ }));

    await waitFor(async () => {
      const note = await getAgentCraftDb().notesAndBookmarks.get('note:ch-00-01');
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
});
