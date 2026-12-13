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
  verifiedVia: 'replay' | 'pyodide_sim' | 'pyodide_live' | 'cli_receipt' | 't1_interactive';
  solvedMode?: 'challenge' | 'solution_assisted';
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

export type LearnerTrack = 'beginner' | 'backend_csharp' | 'agent_pro';

export interface LearnerProfileRecord {
  id: string; // singleton 'default'
  track: LearnerTrack;
  recommendedChapterId: string;
  diagnosticScore: number;
  weakStages: number[];
  answers: number[];
  updatedAt: string;
}

export interface ReviewCardRecord {
  cardId: string;
  sourceKind: 'quiz' | 'glossary' | 'incident';
  stage: number;
  prompt: string;
  answer: string;
  explanation: string;
  chapterHref: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  updatedAt: string;
}

export interface DrillAttemptRecord {
  drillId: string;
  kind: 'incident' | 'adr';
  stage: number;
  passed: boolean;
  selectedOption: string;
  score: number;
  completedAt: string;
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

const RADAR_DIMENSIONS: Array<{
  dimension: SkillRadarPoint['dimension'];
  label: string;
  stage: number;
  totalChapters: number;
  totalLabs: number;
  totalQuizzes: number;
}> = [
  { dimension: 'foundations', label: 'Agent 地基与思维', stage: 0, totalChapters: 4, totalLabs: 4, totalQuizzes: 4 },
  { dimension: 'context_cache', label: '上下文与缓存工程', stage: 1, totalChapters: 5, totalLabs: 5, totalQuizzes: 5 },
  { dimension: 'memory_rag', label: '记忆与混合 RAG', stage: 2, totalChapters: 5, totalLabs: 5, totalQuizzes: 5 },
  { dimension: 'tools_async', label: '工具、MCP 与异步', stage: 3, totalChapters: 4, totalLabs: 4, totalQuizzes: 4 },
  { dimension: 'coding_harness', label: 'Coding 内核与 Harness', stage: 4, totalChapters: 4, totalLabs: 4, totalQuizzes: 4 },
  { dimension: 'eval_evolution', label: '科学评估与进化', stage: 5, totalChapters: 4, totalLabs: 4, totalQuizzes: 4 },
  { dimension: 'multi_agent_frontier', label: '多 Agent 与前沿', stage: 6, totalChapters: 5, totalLabs: 5, totalQuizzes: 5 },
];

function extractStageFromId(id: string): number | null {
  const match = id.match(/(?:ch|lab|quiz|capstone)-0?(\d)/i);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isInteger(num) && num >= 0 && num <= 6 ? num : null;
}

export function computeSkillRadar(state: LearnerSnapshot): SkillRadarPoint[] {
  return RADAR_DIMENSIONS.map(({ dimension, label, stage, totalChapters, totalLabs, totalQuizzes }) => {
    const uniqueCompletedChapters = new Set(
      state.chapterProgress
        .filter((c) => extractStageFromId(c.chapterId) === stage && c.status === 'completed')
        .map((c) => c.chapterId)
    ).size;

    const uniquePassedLabs = new Set(
      state.labSubmissions
        .filter(
          (l) =>
            extractStageFromId(l.labId) === stage &&
            l.totalAssertions > 0 &&
            l.passedAssertions === l.totalAssertions
        )
        .map((l) => l.labId)
    ).size;

    const bestScoreByQuiz = new Map<string, number>();
    for (const q of state.quizAttempts) {
      if (extractStageFromId(q.quizId) !== stage) continue;
      const clamped = Math.max(0, Math.min(100, q.score));
      bestScoreByQuiz.set(q.quizId, Math.max(bestScoreByQuiz.get(q.quizId) ?? 0, clamped));
    }
    const quizScoreSum = Array.from(bestScoreByQuiz.values()).reduce((acc, v) => acc + v, 0);

    // Strictly normalized per-stage mastery: 30% chapter mastery + 45% verified labs + 25% stage quiz average
    const chapterRatio = Math.min(1, uniqueCompletedChapters / totalChapters);
    const labRatio = Math.min(1, uniquePassedLabs / totalLabs);
    const quizRatio = Math.min(1, quizScoreSum / (totalQuizzes * 100));

    const score = Math.max(0, Math.min(100, Math.round(chapterRatio * 30 + labRatio * 45 + quizRatio * 25)));
    return { dimension, label, stage, score };
  });
}

export class AgentCraftDB extends Dexie {
  chapterProgress!: Table<ChapterProgressRecord, string>;
  labSubmissions!: Table<LabSubmissionRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  notesAndBookmarks!: Table<NoteBookmarkRecord, string>;
  learnerProfile!: Table<LearnerProfileRecord, string>;
  reviewCards!: Table<ReviewCardRecord, string>;
  drillAttempts!: Table<DrillAttemptRecord, string>;

  constructor(name = 'AgentCraftDB') {
    super(name);
    this.version(1).stores({
      chapterProgress: 'chapterId, status, lastVisitedAt',
      labSubmissions: 'labId, verifiedVia, updatedAt',
      quizAttempts: 'quizId, completedAt',
      notesAndBookmarks: 'id, targetId, updatedAt',
    });
    this.version(2).stores({
      chapterProgress: 'chapterId, status, lastVisitedAt',
      labSubmissions: 'labId, verifiedVia, updatedAt',
      quizAttempts: 'quizId, completedAt',
      notesAndBookmarks: 'id, targetId, updatedAt',
      learnerProfile: 'id, track, updatedAt',
      reviewCards: 'cardId, sourceKind, stage, nextReviewAt',
      drillAttempts: 'drillId, kind, stage, completedAt',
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
