import Dexie, { type Table } from 'dexie';

export interface ChapterProgressRecord {
  chapterId: string;
  status: 'not_started' | 'reading' | 'completed';
  lastVisitedAt: string;
}

export interface LabSubmissionRecord {
  labId: string;
  codeFiles: Record<string, string>;
  passedAssertions: number;
  totalAssertions: number;
  verifiedVia: 'replay' | 'pyodide_sim' | 'pyodide_live' | 'cli_receipt';
  receiptHash?: string;
  updatedAt: string;
}

export interface QuizAttemptRecord {
  quizId: string;
  score: number;
  answers: number[];
  completedAt: string;
}

export interface NoteBookmarkRecord {
  id: string;
  targetId: string;
  title: string;
  markdown: string;
  updatedAt: string;
}

export interface LearnerSnapshot {
  chapterProgress: ChapterProgressRecord[];
  labSubmissions: LabSubmissionRecord[];
  quizAttempts: QuizAttemptRecord[];
}

export interface SkillRadarPoint {
  dimension:
    | 'foundations'
    | 'context_cache'
    | 'memory_rag'
    | 'tools_async'
    | 'coding_harness'
    | 'eval_evolution'
    | 'multi_agent_frontier';
  label: string;
  stage: number;
  score: number;
}

const RADAR_DIMENSIONS: Array<{ dimension: SkillRadarPoint['dimension']; label: string; stage: number }> = [
  { dimension: 'foundations', label: 'Agent 地基与思维', stage: 0 },
  { dimension: 'context_cache', label: '上下文与缓存工程', stage: 1 },
  { dimension: 'memory_rag', label: '记忆与混合 RAG', stage: 2 },
  { dimension: 'tools_async', label: '工具、MCP 与异步', stage: 3 },
  { dimension: 'coding_harness', label: 'Coding 内核与 Harness', stage: 4 },
  { dimension: 'eval_evolution', label: '科学评估与进化', stage: 5 },
  { dimension: 'multi_agent_frontier', label: '多 Agent 与前沿', stage: 6 },
];

function extractStageFromId(id: string): number | null {
  const match = id.match(/(?:ch|lab|quiz|capstone)-0?(\d)/i);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isInteger(num) && num >= 0 && num <= 6 ? num : null;
}

export function computeSkillRadar(state: LearnerSnapshot): SkillRadarPoint[] {
  return RADAR_DIMENSIONS.map(({ dimension, label, stage }) => {
    const chDone = state.chapterProgress.filter(
      (c) => extractStageFromId(c.chapterId) === stage && c.status === 'completed'
    ).length;
    const labsPassed = state.labSubmissions.filter(
      (l) =>
        extractStageFromId(l.labId) === stage &&
        l.totalAssertions > 0 &&
        l.passedAssertions === l.totalAssertions
    ).length;
    const quizzesForStage = state.quizAttempts.filter((q) => extractStageFromId(q.quizId) === stage);
    const bestQuiz = quizzesForStage.reduce((acc, q) => Math.max(acc, q.score), 0);

    // Weighted progression per stage (capped 0..100)
    const rawScore = chDone * 25 + labsPassed * 45 + Math.round(bestQuiz * 0.3);
    const score = Math.max(0, Math.min(100, rawScore));
    return { dimension, label, stage, score };
  });
}

export class AgentCraftDB extends Dexie {
  chapterProgress!: Table<ChapterProgressRecord, string>;
  labSubmissions!: Table<LabSubmissionRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  notesAndBookmarks!: Table<NoteBookmarkRecord, string>;

  constructor(name = 'AgentCraftDB') {
    super(name);
    this.version(1).stores({
      chapterProgress: 'chapterId, status, lastVisitedAt',
      labSubmissions: 'labId, verifiedVia, updatedAt',
      quizAttempts: 'quizId, completedAt',
      notesAndBookmarks: 'id, targetId, updatedAt',
    });
  }
}

let singletonDb: AgentCraftDB | null = null;

export function getAgentCraftDb(): AgentCraftDB {
  if (!singletonDb) {
    singletonDb = new AgentCraftDB();
  }
  return singletonDb;
}
