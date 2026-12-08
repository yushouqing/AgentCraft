import fs from 'node:fs';
import path from 'node:path';
import { highlightCode } from '@/lib/syntax/highlight';

export interface T3SourceFile {
  label: string;
  relPath: string;
  language: 'python' | 'csharp' | 'xml';
  content: string;
  highlightedHtml?: string;
}

const T3_LAB_FILES: Record<string, Array<{ label: string; relPath: string; language: 'python' | 'csharp' | 'xml' }>> = {
  'lab-02-04': [
    { label: 'wiki_git_governance.py', relPath: 'stage_02_memory_rag/wiki_git_governance.py', language: 'python' },
    { label: 'test_lab_02_04_wiki_git.py', relPath: 'stage_02_memory_rag/tests/test_lab_02_04_wiki_git.py', language: 'python' },
  ],
  'lab-02-05': [
    { label: 'dual_memory_pii.py', relPath: 'stage_02_memory_rag/dual_memory_pii.py', language: 'python' },
    { label: 'test_lab_02_05_dual_memory_pii.py', relPath: 'stage_02_memory_rag/tests/test_lab_02_05_dual_memory_pii.py', language: 'python' },
  ],
  'lab-03-02': [
    { label: 'mcp_server_harness.py', relPath: 'stage_03_tools_mcp_async/mcp_server_harness.py', language: 'python' },
    { label: 'test_lab_03_02_mcp.py', relPath: 'stage_03_tools_mcp_async/tests/test_lab_03_02_mcp.py', language: 'python' },
  ],
  'lab-03-04': [
    { label: 'async_event_agent.py', relPath: 'stage_03_tools_mcp_async/async_event_agent.py', language: 'python' },
    { label: 'test_lab_03_04_async_events.py', relPath: 'stage_03_tools_mcp_async/tests/test_lab_03_04_async_events.py', language: 'python' },
  ],
  'lab-04-01': [
    { label: 'seven_tool_kernel.py', relPath: 'stage_04_coding_harness/seven_tool_kernel.py', language: 'python' },
    { label: 'test_lab_04_01_kernel.py', relPath: 'stage_04_coding_harness/tests/test_lab_04_01_kernel.py', language: 'python' },
  ],
  'lab-04-03': [
    { label: 'shell_ast_sandbox.py', relPath: 'stage_04_coding_harness/shell_ast_sandbox.py', language: 'python' },
    { label: 'test_lab_04_03_shell_ast.py', relPath: 'stage_04_coding_harness/tests/test_lab_04_03_shell_ast.py', language: 'python' },
  ],
  'lab-04-04': [
    { label: 'meta_code_artifacts.py', relPath: 'stage_04_coding_harness/meta_code_artifacts.py', language: 'python' },
    { label: 'test_lab_04_04_meta_code.py', relPath: 'stage_04_coding_harness/tests/test_lab_04_04_meta_code.py', language: 'python' },
  ],
  'lab-05-03': [
    { label: 'otel_eval_runner.py', relPath: 'stage_05_eval_evolution/otel_eval_runner.py', language: 'python' },
    { label: 'test_lab_05_03_otel_eval.py', relPath: 'stage_05_eval_evolution/tests/test_lab_05_03_otel_eval.py', language: 'python' },
  ],
  'lab-05-04': [
    { label: 'dual_loop_evolution.py', relPath: 'stage_05_eval_evolution/dual_loop_evolution.py', language: 'python' },
    { label: 'test_lab_05_04_evolution.py', relPath: 'stage_05_eval_evolution/tests/test_lab_05_04_evolution.py', language: 'python' },
  ],
  'lab-06-01': [
    { label: 'os_multi_agent.py', relPath: 'stage_06_multi_agent_frontier/os_multi_agent.py', language: 'python' },
    { label: 'test_lab_06_01_os_multi_agent.py', relPath: 'stage_06_multi_agent_frontier/tests/test_lab_06_01_os_multi_agent.py', language: 'python' },
  ],
  'lab-06-02': [
    { label: 'a2a_interop.py', relPath: 'stage_06_multi_agent_frontier/a2a_interop.py', language: 'python' },
    { label: 'Program.cs (.NET 9)', relPath: 'dotnet_bridge_samples/ShopPilotA2ABridge/Program.cs', language: 'csharp' },
    { label: 'test_lab_06_02_a2a_dotnet.py', relPath: 'stage_06_multi_agent_frontier/tests/test_lab_06_02_a2a_dotnet.py', language: 'python' },
  ],
  'lab-06-03': [
    { label: 'fast_slow_multimodal.py', relPath: 'stage_06_multi_agent_frontier/fast_slow_multimodal.py', language: 'python' },
    { label: 'test_lab_06_03_fast_slow.py', relPath: 'stage_06_multi_agent_frontier/tests/test_lab_06_03_fast_slow.py', language: 'python' },
  ],
  'lab-06-04': [
    { label: 'post_training_pipeline.py', relPath: 'stage_06_multi_agent_frontier/post_training_pipeline.py', language: 'python' },
    { label: 'test_lab_06_04_post_training.py', relPath: 'stage_06_multi_agent_frontier/tests/test_lab_06_04_post_training.py', language: 'python' },
  ],
  'lab-06-05': [
    { label: 'capstone_shoppilot_v1.py', relPath: 'stage_06_multi_agent_frontier/capstone_shoppilot_v1.py', language: 'python' },
    { label: 'test_lab_06_05_capstone_v1.py', relPath: 'stage_06_multi_agent_frontier/tests/test_lab_06_05_capstone_v1.py', language: 'python' },
  ],
};

export function loadT3LabSources(labId: string): T3SourceFile[] {
  const specs = T3_LAB_FILES[labId];
  if (!specs) return [];

  const labsRoot = path.resolve(process.cwd(), '../../labs');
  const loaded: T3SourceFile[] = [];
  for (const spec of specs) {
    const abs = path.join(labsRoot, spec.relPath);
    if (!fs.existsSync(abs)) continue;
    const content = fs.readFileSync(abs, 'utf-8');
    loaded.push({
      label: spec.label,
      relPath: `labs/${spec.relPath}`,
      language: spec.language,
      content,
      highlightedHtml: highlightCode(content, spec.language),
    });
  }
  return loaded;
}
