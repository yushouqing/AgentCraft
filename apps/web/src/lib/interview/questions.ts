export interface InterviewQuestion {
  id: string;
  tier: 'L2' | 'L3' | 'L4';
  stage: number;
  title: string;
  scenario: string;
  rubricPoints: string[];
  expertAnswer: string;
  redFlags: string[];
  chapterHref: string;
  chapterLabel: string;
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'iv-01',
    tier: 'L2',
    stage: 0,
    title: '为什么说“能跑通 ReAct Demo”离生产上线还差十万八千里？请画出 Harness 外壳的 4 根支柱。',
    scenario: '面试官想考察你是否只会调 SDK，还是真正具备工程护栏意识。',
    rubricPoints: [
      '明确区分概率大脑（LLM）与确定性外壳（Harness）的职责边界',
      '提到循环上限 `max_steps` 与重复工具调用指纹熔断器（防无限死循环）',
      '提到输入/输出强类型 Schema 校验与错误纠偏提示',
      '提到可观测追踪（Trace/Token 预算）与离线评测回归门禁',
    ],
    expertAnswer:
      '核心在于把不确定性关在确定性笼子里：1）控制流护栏（`max_steps` + 调用去重熔断 + 流式超时）；2）协议与数据边界（强类型 Schema + 成对 `tool_call_id` 校验）；3）安全与资金边界（只读/写隔离 + Sidecar 校验）；4）可观测与评测（OTel 算账 + 留出集零回归门禁）。',
    redFlags: ['只谈换更强模型或写更长提示词', '完全没提死循环熔断、超时与成本上限'],
    chapterHref: '/learn/stage-00/ch-00-04',
    chapterLabel: 'Ch 0.4 Harness 外壳',
  },
  {
    id: 'iv-02',
    tier: 'L2',
    stage: 1,
    title: '线上客服 Agent 突然出现 API 账单暴涨 8 倍、首字延迟从 0.4s 飙到 3s，最先查什么？怎么根治？',
    scenario: '高频 FinOps 生产排障题，直击 KV Cache 前缀缓存架构铁律。',
    rubricPoints: [
      '第一时间怀疑 Prefix Cache 命中率归零（查看 `cached_tokens` 指标）',
      '指出根因通常是系统提示词首行或前部混入了秒级时间戳、请求 ID 或随机顺序的工具列表',
      '方案：冻结字节级静态前缀放在最前，把动态时间与会话变量挪到末尾 user 消息',
      '进阶：用物理缓存边界切分全局静态前缀与租户开关，防止 2^N 缓存键爆炸',
    ],
    expertAnswer:
      '先看 OTel Trace 中的 `cached_tokens / prompt_tokens` 比例。KV Cache 严格按最长公共前缀匹配，只要第 1 行多了一个动态时间戳或工具字典无序序列化，后面上万 Token 全量重算。根治方法是物理冻结全局静态前缀 + 固定工具排序 + 末行注入动态变量。',
    redFlags: ['第一反应说“可能是模型降智了”或“加机器扩容”', '不知道 Prefix Cache 依赖字节级前缀稳定'],
    chapterHref: '/learn/stage-01/ch-01-02',
    chapterLabel: 'Ch 1.2 KV Cache 铁律',
  },
  {
    id: 'iv-03',
    tier: 'L2',
    stage: 1,
    title: '大模型号称支持 128K 甚至 1M 上下文，为什么还是会出现“上下文腐化（Context Rot）”？生产怎么治？',
    scenario: '考察长会话工程架构，而不是盲信模型宣传参数。',
    rubricPoints: [
      '解释“装得下不等于找得到”（注意力稀释与“迷失在中间”效应）',
      '提出在窗口占满前（如 75%–80%）主动触发分层压缩管道',
      '强调连续 3 次压缩失败必须熔断并降级确定性截断，严禁在错误钩子中再调 LLM',
      '提到用子 Agent 隔离冗长探索过程、只向主上下文回传精炼结论',
    ],
    expertAnswer:
      '随着无关工具日志堆积，有效信息信噪比骤降，推理准确率断崖下滑。生产级采用五层压缩管道（早期日志折叠 → 关键状态卡片化 → 阈值触发摘要压缩 → 3 次失败跳闸熔断 → 子 Agent 上下文隔离），同时用代码维护 `<agent_status>` 状态栏弥补模型不会计数的短板。',
    redFlags: ['认为“直接换 1M 上下文模型就能全塞进去”', '没提压缩失败可能引发的递归重试死亡螺旋'],
    chapterHref: '/learn/stage-01/ch-01-05',
    chapterLabel: 'Ch 1.5 对抗上下文腐化',
  },
  {
    id: 'iv-04',
    tier: 'L2',
    stage: 2,
    title: '为什么电商/金融场景绝不能让 LLM 直接“心算”年度累计退款额度？应该怎么设计用户记忆？',
    scenario: '考察 User as Code 与 Event Sourcing / WAL 思想。',
    rubricPoints: [
      '指出 LLM 文本摘要和浮点心算存在幻觉与漏账风险，不可用于资金红线',
      '设计 ADD-Only 仅追加事实流 / WAL 日志（带时间戳与来源单号，绝不物理 DELETE）',
      '采用 CQRS 确定性代码投影按年汇总 `amount_cents` 并硬判是否超过阈值',
      '热层轻量状态卡片常驻上下文实现“主动服务”，冷层按需 RAG 查原件',
    ],
    expertAnswer:
      '金融账目必须“User as Code”：所有批准退款事件写入不可变 WAL 日志，额度校验完全由确定性 Python/C# 代码求和（单位用分 `int` 避浮点误差），LLM 只负责向用户自然语言解释核对结果，绝不参与核心算账。',
    redFlags: ['让 LLM 自己去维护一段“用户画像总结文本”并覆写旧内容', '直接用 float 做金额加减'],
    chapterHref: '/learn/stage-02/ch-02-02',
    chapterLabel: 'Ch 2.2 WAL 只增账本',
  },
  {
    id: 'iv-05',
    tier: 'L2',
    stage: 2,
    title: '纯向量检索（Dense RAG）在线上频繁搜不到精准订单规则码（如 PROMO-BF26），怎么升级到现代混合 RAG？',
    scenario: '高频 RAG 检索质量优化题。',
    rubricPoints: [
      '点出纯向量对精确字母数字编号、SKU、法规条款编号极度不敏感',
      '引入 BM25 关键词检索 + 向量语义检索双路召回',
      '使用倒数排名融合 `RRF: 1/(k+rank)` 消除两路打分量纲差异',
      '索引期做 Contextual Retrieval 上下文前缀补全，并把 `tenant_id` ACL 下推到检索层',
    ],
    expertAnswer:
      '三板斧解决：1）索引期给每个切片补上所属文档与适用条件前缀（Contextual Retrieval）；2）在线走 BM25 + Dense 双路召回并用 RRF 无量纲融合，必要时加 Reranker；3）所有租户与角色权限强制下推至索引元数据过滤，确保未授权片段零进入上下文。',
    redFlags: ['只会调 `top_k` 或盲目换 Embedding 模型', '在 Prompt 里嘱咐模型“不要泄露其他租户文档”'],
    chapterHref: '/learn/stage-02/ch-02-03',
    chapterLabel: 'Ch 2.3 现代混合 RAG',
  },
  {
    id: 'iv-06',
    tier: 'L3',
    stage: 3,
    title: '接入 80 个企业 MCP 工具后，每次对话光工具定义就吃掉 50K Token 且模型频繁选错工具，怎么破局？',
    scenario: 'MCP 规模化落地与安全治理高频题。',
    rubricPoints: [
      '采用按需工具发现（`tool_search` / 三层渐进式 Skill 披露），初始只暴露目录与搜索原语',
      '给工具按来源追加命名空间 `server__tool`，拒绝同名覆盖（防 Tool Shadowing）',
      '对第三方 MCP 工具描述和 Schema 做发布前审核 + SHA-256 签名锁定',
      '遵循 ACI 原则：明确参数格式、显式截断超长返回、报错给可执行纠偏提示',
    ],
    expertAnswer:
      '绝不能把 80 个完整 JSON Schema 全量塞进首轮系统提示！改为“轻量目录 + `tool_search` 按需加载 Schema”，将首轮固定开销从 50K 砍到 <2K；安全侧强制来源命名空间与描述哈希锁定，防止第三方插件同名遮蔽或描述投毒。',
    redFlags: ['试图通过压缩工具描述成缩写字母来硬塞 80 个工具', '忽略了第三方 MCP 工具描述本身就是提示注入面'],
    chapterHref: '/learn/stage-03/ch-03-02',
    chapterLabel: 'Ch 3.2 MCP 按需发现与安全',
  },
  {
    id: 'iv-07',
    tier: 'L3',
    stage: 3,
    title: '假设你的主大模型已经被恶意买家备注彻底注入攻陷，你如何保证一分钱都不会被错误打出去？',
    scenario: '考察纵深防御（Defense in Depth）与零信任架构设计。',
    rubricPoints: [
      '遵循“假设主模型已被攻陷”的零信任前提，不依赖 Prompt 自觉',
      '设计独立 Sidecar 权限网关：只接收结构化参数（如 `order_id`），完全隔离原始不可信文本',
      '实行两段式确认（Prepare 预检直查库签发令牌 → Commit 凭令牌执行）',
      '服务端真值校验实付金额与退货期 + 强制 `idempotency_key` 防重试重复扣款',
    ],
    expertAnswer:
      '核心是“主模型只有提案权，没有打款权”：主模型只能传订单号发起 Prepare，独立的确定性 Sidecar 不读任何买家小作文，直接查数据库实付金额与时间窗口，合规才签发带过期时间的确认令牌；Commit 阶段必须校验令牌与唯一幂等键，即便主模型被完全劫持也能守住零资损底线。',
    redFlags: ['只靠输入关键词过滤敏感词', '允许模型直接传 `refund_amount` 并落库打款'],
    chapterHref: '/learn/stage-03/ch-03-03',
    chapterLabel: 'Ch 3.3 Sidecar 独立门控',
  },
  {
    id: 'iv-08',
    tier: 'L3',
    stage: 3,
    title: '用户在工具执行到一半时突然发送新消息打断，如何处理才能不让下一轮 LLM API 报 400 崩溃？',
    scenario: '考察同步训练模型与异步现实世界的冲突治理。',
    rubricPoints: [
      '指出主流模型协议强制要求每个 `tool_call` 必须有配对的 `role="tool"` 返回，悬空即 400',
      '在异步事件循环的安全点捕获中断信号，为未完成调用合成 `[INTERRUPTED_BY_USER]` 占位结果',
      '区分三类并发事件路由策略（立即打断 / 排队编号注入 / 静默丢弃过期心跳）',
      '对排队消息做编号展示，防止模型出现“只看最后一条”的近因偏误',
    ],
    expertAnswer:
      '必须维护“协议配对不变量”：任务取消时先扫描历史消息里所有未闭合的 `tool_call_id`，自动补齐合成占位 `tool_result` 再追加用户新消息，同时用编号队列渲染并发事件，既支持丝滑打断又零协议崩溃。',
    redFlags: ['直接把正在执行的 tool_call 从内存丢弃不管', '暴力清空整段对话历史让用户重说'],
    chapterHref: '/learn/stage-03/ch-03-04',
    chapterLabel: 'Ch 3.4 异步中断修复',
  },
  {
    id: 'iv-09',
    tier: 'L3',
    stage: 4,
    title: '如果要给 Coding Agent 开放命令行和文件操作，为什么正则黑名单挡不住黑客？你如何设计生产安全沙盒？',
    scenario: 'Coding Agent 安全防线必考题。',
    rubricPoints: [
      '举出具体绕过例：`find . -exec rm {} ;`、`python -c`、`$(whoami)` 命令替换或 Base64 管道',
      '改用词法/AST 语义白名单解析，禁用 `shell=True`、链接符、管道与命令替换',
      '文件读写必须路径归一化 `resolve()` + `is_relative_to(workspace_root)` 防 `../../.env` 穿越',
      '叠加容器/微虚拟机隔离 + 默认拒绝出网（白名单出口代理），斩断致命四要素',
    ],
    expertAnswer:
      '安全边界绝不能靠正则黑名单打地鼠，必须“白名单 AST 解析 + 非 Shell 参数数组执行 + 路径逃逸归一化校验 + 无网隔离沙盒”四层叠加；同时把多租户数据权限下沉至不可绕过的 DB/Repository 层。',
    redFlags: ['认为把 `rm -rf`、`sudo` 加进正则黑名单就安全了', '直接在宿主机上开 `subprocess(..., shell=True)`'],
    chapterHref: '/learn/stage-04/ch-04-03',
    chapterLabel: 'Ch 4.3 Shell AST 沙盒防线',
  },
  {
    id: 'iv-10',
    tier: 'L3',
    stage: 4,
    title: '运营要 Agent 导出 10 万行对账报表并可视化展示，既不想撑爆上下文也不想引入前端 XSS，怎么架构？',
    scenario: '考察 SQL Artifact 旁路机制与 A2UI 声明式安全渲染。',
    rubricPoints: [
      '采用 SQL Artifact 旁路（Claim-Check 模式）：10 万行直写只读对象存储返回 `artifactId`',
      '仅向 LLM 暴露 `rowCount`、列统计摘要与前 5 行预览，省下 99% Token 且零截断',
      '前端渲染采用 A2UI 受白名单 Schema 校验的声明式组件 JSON，严禁 LLM 输出原始 HTML/JS',
      'SQL 查询强制只读连接 + 租户行级过滤，禁止 DDL/DML 写操作',
    ],
    expertAnswer:
      '数据走旁路、界面走声明：后端只读 SQL 执行完直接把大结果集落入 Artifact Store 返给模型一个句柄和 5 行样本；模型输出受 Schema 校验的 A2UI 组件描述（如 `{"component":"DataTable","artifactId":"..."}`），前端用受信组件渲染并支持分页导出，彻底根治爆窗与 XSS。',
    redFlags: ['让 LLM 把 10 万行拼成 Markdown 表格输出', '让 LLM 直接生成 `<script>` 或 `dangerouslySetInnerHTML` 渲染图表'],
    chapterHref: '/learn/stage-04/ch-04-04',
    chapterLabel: 'Ch 4.4 SQL Artifact 与 A2UI',
  },
  {
    id: 'iv-11',
    tier: 'L3',
    stage: 5,
    title: '团队改了 20 版提示词，在 50 题评测集上挑出得分提高 6% 的版本准备上线，你会批准发布吗？为什么？',
    scenario: '考察 Evals 统计学严谨性（Pass^k、McNemar、多重比较陷阱）。',
    rubricPoints: [
      '果断拦下！指出 50 题样本下 +6%（仅多对 3 题）大概率处于随机噪声区间',
      '用配对 McNemar 检验看“老错新对(b)”与“老对新错(c)”是否真正达到显著性',
      '点出“同时试 20 版挑最高分”踩中了多重比较假阳性陷阱（需 Bonferroni 校正 + 留出集盲测）',
      '强调生产客服要看 `Pass^k`（连续稳定率）而非 `Pass@k`，并加零容忍幻觉 Veto',
    ],
    expertAnswer:
      '不会批准！第一，50 题多对 3 题在 McNemar 检验下远未显著；第二，20 次反复调优挑冠军本质上是对验证集过拟合（假阳性概率高达 64%+）；必须做 Bonferroni 门槛收紧、在未见过的新鲜留出集上验证 `Pass^k` 零退化，并检查幻觉 Veto 项为 0 才能灰度放量。',
    redFlags: ['觉得“涨了 6% 已经很不错了，赶紧上线”', '把 `Pass@5` 当成生产客服 SLA 指标'],
    chapterHref: '/learn/stage-05/ch-05-01',
    chapterLabel: 'Ch 5.1 McNemar 与多重比较',
  },
  {
    id: 'iv-12',
    tier: 'L3',
    stage: 5,
    title: '用 LLM-as-a-Judge 自动化打分时，怎么防止 AI 评委偏爱“废话长文”或漏放“礼貌但编造政策”的回答？',
    scenario: '考察 Rubric 评分尺、双向位置交换与 Cohen κ 校准。',
    rubricPoints: [
      '把模糊好坏拆成可观察的分维 Rubric 评分尺，并加入零容忍幻觉 Veto（命中编造直接 0 分）',
      '对比 A/B 答案时强制做双向位置交换（A 在前评一次 + B 在前评一次）消除位置偏见',
      '使用异源模型家族做评委，避免“自己夸自己”的同源偏爱',
      '定期抽检与人类专家标注对齐，要求一致性系数 `Cohen κ > 0.7`',
    ],
    expertAnswer:
      '高分礼貌幻觉必须靠“零容忍 Veto 一票否决”直接归零，不能和流畅度加权平均；评委本身必须异源 + 双向换位去偏，并与人类金标准集持续校验 `Cohen κ > 0.7` 才能接入 CI 发布门禁。',
    redFlags: ['直接让同一个模型给自己打 1-10 分', '只看和人类的原始一致率不看 Cohen κ'],
    chapterHref: '/learn/stage-05/ch-05-02',
    chapterLabel: 'Ch 5.2 Rubric 与 Judge 校准',
  },
  {
    id: 'iv-13',
    tier: 'L4',
    stage: 6,
    title: '什么时候绝对不要拆成“多 Agent”？真正需要多 Agent 时，如何防止孤儿任务烧钱和级联错误放大？',
    scenario: '专家级多 Agent 架构判断力（OS 同构思想）。',
    rubricPoints: [
      '明确反模式：无新信息/无新验证器注入的同源纯文本辩论反而降准确率且成本 ×2.5',
      '仅在需要上下文隔离、并行探索或异源独立验证/权限隔离时才拆进程级多 Agent',
      '并行赛跑采用首胜锁 + 级联取消（`CancellationToken` / `SIGTERM → SIGKILL`）消灭孤儿任务',
      '独立评审节点进入前必须剥离上游 `reasoning_content / prior_cot`，只看只读原始证据与终稿',
    ],
    expertAnswer:
      '用操作系统原语看多 Agent：单 Agent 能搞定绝不硬拆；确实需要多 Agent 时，用 VFS 四区隔离读写与 WORM 审计日志，并发任务绑定父级取消令牌实现首胜级联取消，跨节点评审强制剥离前序 CoT 防止确认偏误级联放大。',
    redFlags: ['盲目堆砌“CEO/产品/开发/测试 8 个角色互相聊天”', '不知道并发子 Agent 超时取消不彻底会导致后台持续烧 Token'],
    chapterHref: '/learn/stage-06/ch-06-01',
    chapterLabel: 'Ch 6.1 多 Agent 操作系统同构',
  },
  {
    id: 'iv-14',
    tier: 'L4',
    stage: 6,
    title: '语音客服要求首包 ≤300ms 且支持用户随时插话，但后台查单退款审计需要 5 秒，怎么解耦架构？',
    scenario: '实时多模态与 Fast-Slow 双脑架构设计题。',
    rubricPoints: [
      '提出“快交互前台（轻模型/流式语音）+ 慢军师后台（深思/工具查库）”异步双轨解耦',
      '前台 180–300ms 内立刻给出自然安抚与状态反馈，避免沉默冷场',
      '用户插话（Barge-in）时立即取消前台当前 TTS 播报流，但保护后台慢军师正在进行的幂等审计不白跑',
      '慢军师产出结构化真值后通过事件通道推送给前台自然融合播报',
    ],
    expertAnswer:
      '把低延迟交互和重推理彻底拆成两条异步通道：Fast 轨专注 180ms 听觉响应与 Barge-in 即时打断，Slow 轨专注长程查库与 Sidecar 财务核验；插话只打断语音输出队列，不误杀后台审计事务，完成后通过事件总线无缝回流。',
    redFlags: ['试图用单个超大推理模型直接做端到端语音查单', '用户一插话就把后台查了一半的事务粗暴全部重启'],
    chapterHref: '/learn/stage-06/ch-06-03',
    chapterLabel: 'Ch 6.3 快慢解耦与 Barge-in',
  },
  {
    id: 'iv-15',
    tier: 'L4',
    stage: 6,
    title: '公司核心订单与财务中台是成熟的 C# .NET 9，而 AI 团队用 Python 做编排，如何在零重写前提下安全融合？',
    scenario: '面向 C#/.NET 工程师转型 AI 架构师的终极企业落地题。',
    rubricPoints: [
      '坚决反对用 Python 重写核心计价与风控逻辑（工期长且双份规则必然漂移）',
      '在现有 ASP.NET Core 9 中引入官方 `ModelContextProtocol` C# SDK 暴露标准 Streamable HTTP MCP 工具',
      '跨系统长任务通过标准 A2A 协议（`/.well-known/agent.json` + 异步任务状态机）互通',
      '统一传播 `X-Tenant-Id`、JWT 鉴权、`Idempotency-Key` 与 OpenTelemetry `traceparent` 全链路追踪',
    ],
    expertAnswer:
      '发挥双栈各自最强项：.NET 9 继续牢牢守住高并发订单事务、EF Core 租户隔离、Polly 熔断和财务审计，通过官方 MCP C# SDK 和 A2A Minimal API 零重写暴露受控能力；Python 专注多 Agent 编排与 Evals/后训练，两端用 OTel `traceparent` 和幂等键打通企业级可观测与资金安全。',
    redFlags: ['建议把整套 .NET 财务核心用 Python 重写一遍', '手写无鉴权、无幂等键的裸 HTTP 胶水接口直连数据库'],
    chapterHref: '/learn/stage-06/ch-06-05',
    chapterLabel: 'Ch 6.5 .NET 9 企业融合架构',
  },
];
