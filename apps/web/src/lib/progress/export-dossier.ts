import type {
  ChapterProgressRecord,
  DrillAttemptRecord,
  LabSubmissionRecord,
  QuizAttemptRecord,
  ReviewCardRecord,
  SkillRadarPoint,
} from '@/store/db';

export function determineMasteryRank(avgScore: number): string {
  if (avgScore >= 85) return 'L4 · AI Agent 专家架构师（ShopPilot v1.0 毕业级）';
  if (avgScore >= 60) return 'L3 · 生产级 Agent 架构工程师';
  if (avgScore >= 30) return 'L2 · Agent 工程入门开发者';
  return 'L1 · AI Agent 破冰启蒙学习者';
}

export function buildExpertDossierMarkdown(params: {
  radar: SkillRadarPoint[];
  completedChapters: ChapterProgressRecord[];
  passedLabs: LabSubmissionRecord[];
  quizAttempts: QuizAttemptRecord[];
  drillAttempts: DrillAttemptRecord[];
  reviewCards: ReviewCardRecord[];
}): string {
  const { radar, completedChapters, passedLabs, quizAttempts, drillAttempts, reviewCards } = params;
  const avgScore =
    radar.length > 0 ? Math.round(radar.reduce((acc, r) => acc + r.score, 0) / radar.length) : 0;
  const rank = determineMasteryRank(avgScore);
  const independentCount = passedLabs.filter((l) => l.solvedMode === 'challenge').length;
  const cliReceipts = passedLabs.filter((l) => l.verifiedVia === 'cli_receipt' && l.receiptHash);
  const passedIncidents = drillAttempts.filter((d) => d.kind === 'incident' && d.passed).length;
  const passedAdrs = drillAttempts.filter((d) => d.kind === 'adr' && d.passed).length;
  const avgQuiz =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.score, 0) / quizAttempts.length)
      : 0;

  const lines: string[] = [
    '# AgentCraft AI Agent 专家成长与工程能力档案',
    '',
    `> 生成时间：${new Date().toISOString()}`,
    `> 综合段位：**${rank}**（7 维综合均分：${avgScore} / 100）`,
    '',
    '## 一、核心工程量化战绩',
    '',
    `- 已掌握核心章节：**${completedChapters.length} / 31 章**`,
    `- 已通关实战实验室：**${passedLabs.length} 项**（其中独立 TODO 挑战通关：**${independentCount} 项**）`,
    `- 章节科学自测均分：**${avgQuiz} 分**（已完成 ${quizAttempts.length} / 31 套）`,
    `- On-Call 生产故障排障演练：**${passedIncidents} / 7 场通关**`,
    `- 高级架构决策沙盘（ADR）：**${passedAdrs} / 7 场最优权衡**`,
    `- SM-2 间隔复习追踪记忆卡片：**${reviewCards.length} 张**`,
    '',
    '## 二、7 维专家能力雷达明细',
    '',
    '| 阶段 | 能力维度 | 当前得分 |',
    '| :--- | :--- | :---: |',
    ...radar.map((r) => `| Stage ${r.stage} | ${r.label} | **${r.score} / 100** |`),
    '',
  ];

  if (cliReceipts.length > 0) {
    lines.push('## 三、离线 T3 工程验收收据核验摘要（SHA-256）', '');
    for (const r of cliReceipts) {
      lines.push(
        `- \`${r.labId}\`：通过 ${r.passedAssertions}/${r.totalAssertions} 断言 · Receipt Hash \`${r.receiptHash}\`（${r.updatedAt}）`
      );
    }
    lines.push('');
  }

  lines.push(
    '---',
    '_由 AgentCraft（0 基础小白 → AI Agent 专家交互训练营）本地 IndexedDB 实绩生成，可直接附于技术简历或内部晋升答辩材料。_'
  );

  return lines.join('\n');
}
