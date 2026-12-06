export type TopologyModeId = 'shared_thread' | 'isolated_process' | 'handoff_mesh';

export interface TopologyModeSpec {
  id: TopologyModeId;
  title: string;
  osAnalogy: string;
  cacheReuse: string;
  isolationLevel: string;
  bestFor: string;
  pitfall: string;
}

export interface VfsZoneSpec {
  mount: '/readonly' | '/scratch' | '/ipc' | '/artifacts';
  permission: string;
  purpose: string;
}

export type WorkerState = 'running' | 'completed_winner' | 'cancelled_sigterm' | 'killed_sigkill';

export interface RaceWorkerStatus {
  id: string;
  role: string;
  worktreeBranch: string;
  state: WorkerState;
  signalNote: string;
}

export interface CascadeCancelResult {
  winnerId: string;
  orphanCount: number;
  workers: RaceWorkerStatus[];
  auditLog: string[];
}

export const TOPOLOGY_MODES: TopologyModeSpec[] = [
  {
    id: 'shared_thread',
    title: '共享上下文（线程模型）',
    osAnalogy: '同进程多线程共享内存',
    cacheReuse: '高（可复用父前缀 KV Cache）',
    isolationLevel: '弱（易发生确认偏误与上下文污染）',
    bestFor: '紧密耦合、需要共享完整前序推理背景的短程子任务',
    pitfall: '若让同源评审 Agent 直接读主模型思考链，极易被“看似自洽的错误”带偏。',
  },
  {
    id: 'isolated_process',
    title: '上下文隔离（进程 + VFS 模型）',
    osAnalogy: '独立进程地址空间 + 管道/VFS 通信',
    cacheReuse: '中（独立前缀，靠 VFS 句柄传大文件）',
    isolationLevel: '强（彻底阻断上下文腐化与 CoT 锚定偏误）',
    bestFor: '海量日志检索、独立视角安全评审、Git Worktree 并行编码',
    pitfall: '切忌把 50KB 原始文档反复复制塞进信封正文，应只传 VFS 路径引用。',
  },
  {
    id: 'handoff_mesh',
    title: '去中心化移交（Handoff / A2A）',
    osAnalogy: '跨节点微服务 RPC / Actor 邮箱',
    cacheReuse: '按服务独立核算',
    isolationLevel: '最高（跨语言/跨组织不透明边界）',
    bestFor: 'C# .NET 9 中台通过 A2A 协议异步委派 Python 专家集群',
    pitfall: '缺乏审批不变量与最大跳数限制时，多 Agent 互相踢皮球引发活锁。',
  },
];

export const VFS_FOUR_ZONES: VfsZoneSpec[] = [
  { mount: '/readonly', permission: 'RO (全局只读)', purpose: '存放客户订单快照、权威政策手册与只读源码基线' },
  { mount: '/scratch', permission: 'RW (进程私有)', purpose: '各 Worker 独立临时工作区（对应 Git Worktree 写时复制）' },
  { mount: '/ipc', permission: 'APPEND (信封队列)', purpose: '结构化消息信封与 WAL 控制平面状态交换' },
  { mount: '/artifacts', permission: 'WORM (写一次可读)', purpose: '最终验签产物、SQL 报表与评审报告归档' },
];

const DEFAULT_WORKERS: Array<{ id: string; role: string; branch: string }> = [
  { id: 'worker-price', role: '全渠道比价核验', branch: 'wt/price-check' },
  { id: 'worker-policy', role: '大促政策合规核查', branch: 'wt/policy-audit' },
  { id: 'worker-stock', role: '仓储库存实时锁定', branch: 'wt/stock-probe' },
  { id: 'worker-fraud', role: '长耗时风控回溯', branch: 'wt/fraud-deep' },
];

export function simulateCascadeCancellation(
  winnerId: string = 'worker-policy',
  stubbornWorkerId: string = 'worker-fraud'
): CascadeCancelResult {
  const validWinner = DEFAULT_WORKERS.some((w) => w.id === winnerId) ? winnerId : DEFAULT_WORKERS[0].id;
  // Ensure stubborn worker never collides with the winning worker so SIGKILL escalation stays demonstrable
  const effectiveStubborn =
    stubbornWorkerId !== validWinner && DEFAULT_WORKERS.some((w) => w.id === stubbornWorkerId)
      ? stubbornWorkerId
      : DEFAULT_WORKERS.find((w) => w.id !== validWinner)?.id ?? '';
  const auditLog: string[] = [
    `[LOCK] 竞态原子锁已被 ${validWinner} 抢占，拒绝后续重复提交。`,
  ];

  const workers: RaceWorkerStatus[] = DEFAULT_WORKERS.map((w) => {
    if (w.id === validWinner) {
      return {
        id: w.id,
        role: w.role,
        worktreeBranch: w.branch,
        state: 'completed_winner',
        signalNote: '获胜提交 /artifacts/winner.json',
      };
    }
    if (w.id === effectiveStubborn) {
      auditLog.push(`[SIGTERM] 向 ${w.id} 发送协作取消信号（等待宽限期 2000ms）...`);
      auditLog.push(`[SIGKILL] ${w.id} 宽限期超时未退出，控制平面强制 SIGKILL 回收工作树 ${w.branch}！`);
      return {
        id: w.id,
        role: w.role,
        worktreeBranch: w.branch,
        state: 'killed_sigkill',
        signalNote: 'SIGTERM 超时 → SIGKILL 强制回收',
      };
    }
    auditLog.push(`[SIGTERM] 向 ${w.id} 发送协作取消信号，已安全清理 ${w.branch} 并退出。`);
    return {
      id: w.id,
      role: w.role,
      worktreeBranch: w.branch,
      state: 'cancelled_sigterm',
      signalNote: '响应 SIGTERM 优雅退出',
    };
  });

  const orphanCount = workers.filter((w) => w.state === 'running').length;
  return {
    winnerId: validWinner,
    orphanCount,
    workers,
    auditLog,
  };
}
