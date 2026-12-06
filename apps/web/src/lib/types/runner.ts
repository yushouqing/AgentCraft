export type LabExecutionMode = 'replay' | 'pyodide' | 'local-companion' | 'remote-sandbox';
export type PyodideLlmBackend = 'simulator' | 'live';

export interface LabRunRequest {
  labId: string;
  files: Record<string, string>;
  entryPoint: string;
  mode: LabExecutionMode;
  pyodideBackend?: PyodideLlmBackend;
  llmConfig?: {
    provider: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter' | 'ollama' | 'custom';
    baseUrl?: string;
    model: string;
    apiKey?: string;
  };
  timeoutMs: number;
}

export type AgentTraceEventKind =
  | 'stdout'
  | 'stderr'
  | 'llm_request'
  | 'llm_delta'
  | 'llm_response'
  | 'tool_start'
  | 'tool_end'
  | 'sidecar_verdict'
  | 'state_snapshot'
  | 'assertion_result'
  | 'run_complete';

export interface AgentTraceEvent {
  eventId: string;
  timestampMs: number;
  kind: AgentTraceEventKind;
  payload: Record<string, unknown>;
}

export interface LabExecutionRunner {
  readonly mode: LabExecutionMode;
  isAvailable(): Promise<boolean>;
  run(req: LabRunRequest, onEvent: (e: AgentTraceEvent) => void): Promise<void>;
  abort(runId: string): Promise<void>;
}
