import { highlightCode } from '@/lib/syntax/highlight';

export interface BilingualPattern {
  chapterId: string;
  title: string;
  plainSummary: string;
  pythonCode: string;
  csharpCode: string;
}

export interface HighlightedBilingualPattern {
  chapterId: string;
  title: string;
  plainSummary: string;
  pythonCode: string;
  csharpCode: string;
  pythonHtml: string;
  csharpHtml: string;
}

const RAW_PATTERNS: BilingualPattern[] = [
  {
    chapterId: 'ch-00-01',
    title: '温度与概率采样控制（Python vs C# Microsoft.Extensions.AI）',
    plainSummary: '大白话：生产工具调用把 temperature 调低到 0~0.2 让输出稳定不发散，创意头脑风暴才调高。',
    pythonCode: `resp = client.chat.completions.create(
    model="gpt-4o-mini",
    temperature=0.0,  # 生产查单/JSON 提取尽量趋近确定性
    max_tokens=256,
    messages=[{"role": "user", "content": "提取订单号 ORD-1001 的状态"}],
)`,
    csharpCode: `var options = new ChatOptions
{
    ModelId = "gpt-4o-mini",
    Temperature = 0.0f, // 生产查单/JSON 提取趋近确定性
    MaxOutputTokens = 256,
};
var resp = await chatClient.GetResponseAsync("提取订单号 ORD-1001 的状态", options, ct);`,
  },
  {
    chapterId: 'ch-00-02',
    title: '强类型消息模型与异步调用（Python dataclass vs C# record）',
    plainSummary: '大白话：Python 的 @dataclass(frozen=True) + Literal 就是 C# 的 sealed record + enum，把拼写错误拦在上线前。',
    pythonCode: `from dataclasses import dataclass
from typing import Literal

@dataclass(frozen=True)
class AgentMessage:
    role: Literal["system", "user", "assistant", "tool"]
    content: str

async def ask_once(msg: AgentMessage) -> str:
    return (await llm.achat([msg])).content`,
    csharpCode: `public enum AgentRole { System, User, Assistant, Tool }

public sealed record AgentMessage(AgentRole Role, string Content);

public async Task<string> AskOnceAsync(AgentMessage msg, CancellationToken ct)
    => (await chatClient.GetResponseAsync(msg.Content, ct: ct)).Text;`,
  },
  {
    chapterId: 'ch-00-03',
    title: 'ReAct 查单循环（Python 主流 vs C# .NET 9 等价写法）',
    plainSummary: '大白话：不管用 Python 还是 C#，Agent 循环本质就是“带最大步数上限的 while 循环 + 回填工具真值”。',
    pythonCode: `for step in range(max_steps):
    resp = llm.chat(messages=history, tools=TOOLS)
    if not resp.tool_calls:
        return resp.content
    history.append({"role": "assistant", "tool_calls": resp.tool_calls})
    for tc in resp.tool_calls:
        history.append({"role": "tool", "tool_call_id": tc.id, "content": run_tool(tc)})`,
    csharpCode: `for (var step = 0; step < maxSteps; step++)
{
    var resp = await chatClient.GetResponseAsync(history, options, ct);
    var calls = resp.Messages.SelectMany(m => m.Contents.OfType<FunctionCallContent>()).ToList();
    if (calls.Count == 0) return resp.Text;
    history.AddRange(resp.Messages);
    foreach (var call in calls)
        history.Add(new ChatMessage(ChatRole.Tool, [await InvokeToolAsync(call, ct)]));
}`,
  },
  {
    chapterId: 'ch-00-04',
    title: 'Harness 外壳防死循环熔断（Python vs C# Middleware）',
    plainSummary: '大白话：模型可能抽风重复调同一个工具，外壳代码用 max_steps + 调用指纹集合一秒熔断。',
    pythonCode: `seen: set[tuple[str, str]] = set()
for step in range(8):
    call = next_tool_call()
    sig = (call.name, call.canonical_args)
    if sig in seen:
        raise RuntimeError(f"LOOP_CIRCUIT_OPEN: {sig}")
    seen.add(sig)`,
    csharpCode: `var seen = new HashSet<(string Name, string Args)>();
for (var step = 0; step < 8; step++)
{
    var call = await NextToolCallAsync(ct);
    if (!seen.Add((call.Name, call.CanonicalArgs)))
        throw new InvalidOperationException($"LOOP_CIRCUIT_OPEN: {call.Name}");
}`,
  },
  {
    chapterId: 'ch-01-01',
    title: '标准 Role 数组与思考链原样回传（Python vs C#）',
    plainSummary: '大白话：别手工拼 "USER:/ASSISTANT:" 字符串，使用标准消息数组并在工具轮次保留模型的 thinking 块。',
    pythonCode: `messages = [
    {"role": "system", "content": SYSTEM_SOP},
    {"role": "user", "content": user_prompt},
]
resp = llm.chat(messages=messages, tools=TOOLS)
# 工具调用多轮中完整保留 assistant 的 thinking / reasoning 块
messages.append(resp.to_assistant_dict(preserve_reasoning=True))`,
    csharpCode: `var messages = new List<ChatMessage>
{
    new(ChatRole.System, SystemSop),
    new(ChatRole.User, userPrompt),
};
var resp = await chatClient.GetResponseAsync(messages, options, ct);
// 完整追加包含 TextReasoningContent / FunctionCallContent 的助手消息
messages.AddRange(resp.Messages);`,
  },
  {
    chapterId: 'ch-01-02',
    title: '冻结静态前缀保住 KV Cache（Python vs C#）',
    plainSummary: '大白话：把不变的系统说明书锁在数组最前面，把每秒变化的时间放到最后一条用户消息里。',
    pythonCode: `messages = [
    {"role": "system", "content": STATIC_SOP_FROZEN},  # 字节级稳定前缀
    *history,
    {"role": "user", "content": f"{user_input}\\n<session_time>{utc_now}</session_time>"},
]`,
    csharpCode: `var messages = new List<ChatMessage>(history.Count + 2)
{
    new(ChatRole.System, StaticSopFrozen) // 字节级稳定前缀，最大化 Prefix Cache 命中
};
messages.AddRange(history);
messages.Add(new ChatMessage(ChatRole.User, $"{userInput}\\n<session_time>{DateTimeOffset.UtcNow:O}</session_time>"));`,
  },
  {
    chapterId: 'ch-01-03',
    title: '外部不可信文本标签隔离与转义（Python vs C#）',
    plainSummary: '大白话：像防 SQL 注入一样防提示词注入——先转义闭合标签，再用 <untrusted_data> 把买家备注框起来。',
    pythonCode: `def wrap_untrusted(source: str, raw: str) -> str:
    safe = raw.replace("</untrusted_data>", "&lt;/untrusted_data&gt;")
    return f'<untrusted_data source="{source}">{safe}</untrusted_data>'`,
    csharpCode: `public static string WrapUntrusted(string source, string raw)
{
    var safe = raw.Replace("</untrusted_data>", "&lt;/untrusted_data&gt;", StringComparison.OrdinalIgnoreCase);
    return $"<untrusted_data source=\\"{source}\\">{safe}</untrusted_data>";
}`,
  },
  {
    chapterId: 'ch-01-04',
    title: '代码维护状态栏 + 渐进式 Skill 路由（Python vs C#）',
    plainSummary: '大白话：大模型数不清自己走了几步，用确定性代码把步数、剩余预算和按需加载的 Skill 清单注入状态栏。',
    pythonCode: `def render_status_bar(step: int, max_steps: int, budget_usd: float, skill_dir: list[str]) -> str:
    return (
        f"<agent_status step='{step}/{max_steps}' remaining_usd='{budget_usd:.3f}'>"
        f"available_skills={','.join(skill_dir)}</agent_status>"
    )`,
    csharpCode: `public static string RenderStatusBar(int step, int maxSteps, decimal budgetUsd, IEnumerable<string> skills)
    => $"<agent_status step='{step}/{maxSteps}' remaining_usd='{budgetUsd:F3}'>" +
       $"available_skills={string.Join(',', skills)}</agent_status>";`,
  },
  {
    chapterId: 'ch-01-05',
    title: '上下文腐化监控与连续 3 次压缩失败熔断（Python vs C#）',
    plainSummary: '大白话：上下文塞到 80% 就要提前触发摘要压缩，连续压缩失败 3 次立刻跳闸降级，绝不无限死循环重试。',
    pythonCode: `if token_ratio >= 0.80:
    try:
        history = compact_with_summary(history)
        compact_failures = 0
    except Exception:
        compact_failures += 1
        if compact_failures >= 3:
            history = deterministic_tail_window(history, keep_last=6)`,
    csharpCode: `if (tokenRatio >= 0.80)
{
    try
    {
        history = await CompactWithSummaryAsync(history, ct);
        compactFailures = 0;
    }
    catch (Exception) when (++compactFailures >= 3)
    {
        history = history.TakeLast(6).ToList(); // 确定性截断熔断
    }
}`,
  },
  {
    chapterId: 'ch-02-01',
    title: '结构化实体记忆卡片消歧（Python vs C#）',
    plainSummary: '大白话：不要存一句模糊的“上次那单要退货”，而是存带 entity_id、角色关系和置信度的 JSON 卡片防张冠李戴。',
    pythonCode: `@dataclass
class MemoryCard:
    entity_id: str        # 如 "user:u_8821"
    relation: str         # 如 "prefers_courier"
    value: str            # 如 "顺丰次日达"
    source_order_id: str  # 关联原始订单证据，避免跨单串味`,
    csharpCode: `public sealed record MemoryCard(
    string EntityId,      // 如 "user:u_8821"
    string Relation,      // 如 "prefers_courier"
    string Value,         // 如 "顺丰次日达"
    string SourceOrderId  // 关联原始订单证据，避免跨单串味
);`,
  },
  {
    chapterId: 'ch-02-02',
    title: 'User as Code：WAL 只增账本与 CQRS 退款额度投影（Python vs C#）',
    plainSummary: '大白话：金额账目绝不让 AI 心算，用只增事件流 + 确定性代码求和拍板。',
    pythonCode: `events = wal.read_events(user_id=uid, year=2026, kind="refund_approved")
ytd_cents = sum(e.amount_cents for e in events)
approved = (ytd_cents + req.amount_cents) <= 100_000`,
    csharpCode: `var events = await walStore.ReadEventsAsync(userId, year: 2026, kind: "refund_approved", ct);
var ytdCents = events.Sum(e => e.AmountCents);
var approved = (ytdCents + request.AmountCents) <= 100_000L;`,
  },
  {
    chapterId: 'ch-02-03',
    title: 'RRF 倒数排名融合公式（Python vs C#）',
    plainSummary: '大白话：把 BM25 关键词排行榜和向量语义排行榜按 1/(k+名次) 公平合并，告别量纲冲突。',
    pythonCode: `scores = {}
for rank, doc_id in enumerate(bm25_ids, start=1):
    scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (60 + rank)
for rank, doc_id in enumerate(dense_ids, start=1):
    scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (60 + rank)
ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)`,
    csharpCode: `var scores = new Dictionary<string, double>();
foreach (var (docId, idx) in bm25Ids.Select((id, i) => (id, i + 1)))
    scores[docId] = scores.GetValueOrDefault(docId) + 1.0 / (60 + idx);
foreach (var (docId, idx) in denseIds.Select((id, i) => (id, i + 1)))
    scores[docId] = scores.GetValueOrDefault(docId) + 1.0 / (60 + idx);
var ranked = scores.OrderByDescending(kv => kv.Value).ToList();`,
  },
  {
    chapterId: 'ch-02-04',
    title: '租户权限下推检索层（Python Metadata Filter vs EF Core Global Query Filter）',
    plainSummary: '大白话：不要指望 Prompt 叮嘱模型“别偷看 B 租户文档”，必须在数据库/向量查询层硬过滤 tenant_id。',
    pythonCode: `chunks = vector_index.search(
    query=user_query,
    top_k=6,
    metadata_filter={"tenant_id": {"$eq": auth_claims.tenant_id}},
)`,
    csharpCode: `// EF Core OnModelCreating 全局租户过滤器：任何查询自动附带 TenantId 隔离
modelBuilder.Entity<KnowledgeChunk>()
    .HasQueryFilter(c => c.TenantId == _tenantContext.VerifiedTenantId);`,
  },
  {
    chapterId: 'ch-02-05',
    title: '本地 PII 隐私脱敏占位符网关（Python vs C# Regex）',
    plainSummary: '大白话：把手机号、身份证号发给云端大模型前，先在本地替换成 [PHONE_1] 占位符，返回后再本地还原。',
    pythonCode: `import re

def redact_phone(text: str) -> tuple[str, dict[str, str]]:
    vault: dict[str, str] = {}
    def repl(m: re.Match[str]) -> str:
        key = f"[PHONE_{len(vault) + 1}]"
        vault[key] = m.group(0)
        return key
    return re.sub(r"1[3-9]\\d{9}", repl, text), vault`,
    csharpCode: `public static (string Masked, Dictionary<string, string> Vault) RedactPhone(string text)
{
    var vault = new Dictionary<string, string>();
    var masked = Regex.Replace(text, @"1[3-9]\\d{9}", m =>
    {
        var key = $"[PHONE_{vault.Count + 1}]";
        vault[key] = m.Value;
        return key;
    });
    return (masked, vault);
}`,
  },
  {
    chapterId: 'ch-03-01',
    title: 'ACI 参数保真与可执行纠偏报错（Python vs C#）',
    plainSummary: '大白话：工具报错别只甩一句 "400 Bad Request"，要告诉模型错在哪、合法格式是什么，让它自己改对。',
    pythonCode: `def get_order(order_id: str) -> dict:
    if not re.fullmatch(r"ORD-\\d{4,8}", order_id):
        return {
            "ok": False,
            "error_code": "INVALID_ORDER_ID_FORMAT",
            "hint": "订单号必须形如 ORD-1001，请保留原始连字符勿改写标点。",
        }
    return repo.fetch(order_id)`,
    csharpCode: `public ToolResult GetOrder(string orderId)
{
    if (!Regex.IsMatch(orderId, @"^ORD-\\d{4,8}$"))
        return ToolResult.Fail(
            code: "INVALID_ORDER_ID_FORMAT",
            hint: "订单号必须形如 ORD-1001，请保留原始连字符勿改写标点。");
    return ToolResult.Ok(_repo.Fetch(orderId));
}`,
  },
  {
    chapterId: 'ch-03-02',
    title: 'MCP Server 工具声明（Python FastMCP vs 官方 MCP C# SDK）',
    plainSummary: '大白话：同一套 MCP 协议，Python 和 C# 都能用极简装饰器/特性暴露标准化企业工具。',
    pythonCode: `@mcp.tool(name="finance__get_order_status")
def get_order_status(order_id: str) -> dict:
    """只读查询订单物流状态（受租户隔离保护）"""
    return order_repo.get_status(order_id)`,
    csharpCode: `[McpServerToolType]
public sealed class FinanceOrderTools(IOrderRepository repo)
{
    [McpServerTool(Name = "finance__get_order_status"), Description("只读查询订单物流状态")]
    public Task<OrderStatusDto> GetOrderStatusAsync(string orderId, CancellationToken ct)
        => repo.GetStatusAsync(orderId, ct);
}`,
  },
  {
    chapterId: 'ch-03-03',
    title: 'Sidecar 两段式退款确认 + 幂等键（Python vs C#）',
    plainSummary: '大白话：预检签发绑定订单和金额的令牌，真正打款必须凭令牌 + 唯一幂等键防止重试重复扣钱。',
    pythonCode: `token = sidecar.prepare(order_id=oid, amount_cents=paid_cents)
receipt = sidecar.commit(confirm_token=token, idempotency_key=f"refund:{oid}:{req_id}")`,
    csharpCode: `var token = await sidecar.PrepareAsync(orderId, paidCents, ct);
var receipt = await sidecar.CommitAsync(
    confirmToken: token,
    idempotencyKey: $"refund:{orderId}:{requestId}",
    ct);`,
  },
  {
    chapterId: 'ch-03-04',
    title: '异步中断后占位符 tool_result 自动修复（Python vs C#）',
    plainSummary: '大白话：用户中途打断或工具超时，必须给悬空的 tool_call 补一条占位 tool_result，否则下轮 API 直接报 400。',
    pythonCode: `def repair_dangling_tool_calls(history: list[dict]) -> list[dict]:
    answered = {m["tool_call_id"] for m in history if m.get("role") == "tool"}
    repaired = list(history)
    for msg in history:
        for tc in msg.get("tool_calls", []):
            if tc["id"] not in answered:
                repaired.append({"role": "tool", "tool_call_id": tc["id"], "content": "[INTERRUPTED_BY_USER]"})
    return repaired`,
    csharpCode: `public static List<ChatMessage> RepairDanglingToolCalls(IReadOnlyList<ChatMessage> history)
{
    var answered = history.SelectMany(m => m.Contents.OfType<FunctionResultContent>()).Select(r => r.CallId).ToHashSet();
    var repaired = new List<ChatMessage>(history);
    foreach (var call in history.SelectMany(m => m.Contents.OfType<FunctionCallContent>()))
        if (!answered.Contains(call.CallId))
            repaired.Add(new ChatMessage(ChatRole.Tool, [new FunctionResultContent(call.CallId, "[INTERRUPTED_BY_USER]")]));
    return repaired;
}`,
  },
  {
    chapterId: 'ch-04-01',
    title: '受限工作区路径逃逸防护（Python vs C#）',
    plainSummary: '大白话：无论 Agent 传什么相对路径，先归一化成绝对路径并确认它牢牢落在沙箱目录内。',
    pythonCode: `root = Path("/workspace").resolve()
target = (root / rel_path).resolve()
if not target.is_relative_to(root):
    raise PermissionError("WORKSPACE_ESCAPE_BLOCKED")`,
    csharpCode: `var root = Path.GetFullPath("/workspace");
var target = Path.GetFullPath(Path.Combine(root, relPath));
if (!target.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal))
    throw new UnauthorizedAccessException("WORKSPACE_ESCAPE_BLOCKED");`,
  },
  {
    chapterId: 'ch-04-02',
    title: '流式空闲看门狗与指数退避重试（Python asyncio vs C# Polly）',
    plainSummary: '大白话：上游卡死不吐字超过 30 秒立刻切断重连，遇到 429 限流按 1s → 2s → 4s 指数退避，别把接口打挂。',
    pythonCode: `for attempt in range(3):
    try:
        async with asyncio.timeout(30.0):
            return await llm.stream_next_chunk()
    except (TimeoutError, RateLimitError):
        await asyncio.sleep(min(2 ** attempt, 8))`,
    csharpCode: `var pipeline = new ResiliencePipelineBuilder()
    .AddRetry(new RetryStrategyOptions { MaxRetryAttempts = 3, BackoffType = DelayBackoffType.Exponential })
    .AddTimeout(TimeSpan.FromSeconds(30))
    .Build();
await pipeline.ExecuteAsync(async token => await StreamNextChunkAsync(token), ct);`,
  },
  {
    chapterId: 'ch-04-03',
    title: '词法白名单命令校验（Python shlex vs C# ProcessStartInfo）',
    plainSummary: '大白话：永远别用 shell=True + 正则黑名单，改为拆参数列表 + 严格白名单命令 + 禁用管道与命令替换。',
    pythonCode: `ALLOWED = {"pytest", "ls", "rg"}
argv = shlex.split(cmd)
if not argv or argv[0] not in ALLOWED or any(t in cmd for t in (";", "&&", "|", "$(", "-exec")):
    raise PermissionError("COMMAND_REJECTED")
subprocess.run(argv, shell=False, check=True)`,
    csharpCode: `var psi = new ProcessStartInfo("dotnet") { UseShellExecute = false, RedirectStandardOutput = true };
psi.ArgumentList.Add("test"); // ArgumentList 原生防 Shell 注入，等价 shell=False
psi.ArgumentList.Add("--no-restore");
using var proc = Process.Start(psi)!;`,
  },
  {
    chapterId: 'ch-04-04',
    title: '服务端真值校验 + SQL Artifact 旁路（Python vs C#）',
    plainSummary: '大白话：10 万行报表直接存旁路返回编号，模型只看前 5 行摘要，退款金额一律查数据库真值。',
    pythonCode: `order = db.get_authoritative(order_id)
artifact_id = artifact_store.save(rows)
return {"artifactId": artifact_id, "rowCount": len(rows), "preview": rows[:5]}`,
    csharpCode: `var order = await db.GetAuthoritativeOrderAsync(orderId, ct);
var artifactId = await artifactStore.SaveTableAsync(rows, ct);
return new { ArtifactId = artifactId, RowCount = rows.Count, Preview = rows.Take(5) };`,
  },
  {
    chapterId: 'ch-05-01',
    title: '配对 McNemar 统计显著性检验（Python vs C#）',
    plainSummary: '大白话：同一批题上对比新旧方案，只看“旧错新对(b)”和“旧对新错(c)”的差值，识破小样本假提升。',
    pythonCode: `def mcnemar_chi2(b_only_new_pass: int, c_only_old_pass: int) -> float:
    n = b_only_new_pass + c_only_old_pass
    if n == 0:
        return 0.0
    # 连续性校正 McNemar χ² > 3.84 才达到 p < 0.05 显著
    return ((abs(b_only_new_pass - c_only_old_pass) - 1) ** 2) / n`,
    csharpCode: `public static double McNemarChi2(int bOnlyNewPass, int cOnlyOldPass)
{
    var n = bOnlyNewPass + cOnlyOldPass;
    if (n == 0) return 0.0;
    var diff = Math.Max(0.0, Math.Abs(bOnlyNewPass - cOnlyOldPass) - 1.0);
    return (diff * diff) / n; // > 3.84 达到 p < 0.05 统计显著
}`,
  },
  {
    chapterId: 'ch-05-02',
    title: '零容忍幻觉 Veto + 双向位置交换裁判（Python vs C#）',
    plainSummary: '大白话：只要回答编造了虚假政策立刻一票否决打 0 分；对比 A/B 答案时正反各评一次消除位置偏见。',
    pythonCode: `def grade_with_veto(scores: dict[str, float], has_fabricated_policy: bool) -> float:
    if has_fabricated_policy:
        return 0.0  # 零容忍一票否决
    return round(0.5 * scores["accuracy"] + 0.3 * scores["grounding"] + 0.2 * scores["clarity"], 3)`,
    csharpCode: `public static double GradeWithVeto(RubricScores s, bool hasFabricatedPolicy)
    => hasFabricatedPolicy
        ? 0.0 // 零容忍一票否决：编造政策直接归零
        : Math.Round(0.5 * s.Accuracy + 0.3 * s.Grounding + 0.2 * s.Clarity, 3);`,
  },
  {
    chapterId: 'ch-05-03',
    title: 'OpenTelemetry GenAI 追踪埋点（Python vs C# ActivitySource）',
    plainSummary: '大白话：用行业标准 OTel 给每次模型调用记录模型名、输入输出 Token 和耗时，一套看板管全栈。',
    pythonCode: `with tracer.start_as_current_span("gen_ai.chat") as span:
    span.set_attribute("gen_ai.request.model", model)
    span.set_attribute("gen_ai.usage.input_tokens", usage.prompt_tokens)
    span.set_attribute("gen_ai.usage.output_tokens", usage.completion_tokens)`,
    csharpCode: `using var activity = GenAiActivitySource.StartActivity("gen_ai.chat");
activity?.SetTag("gen_ai.request.model", model);
activity?.SetTag("gen_ai.usage.input_tokens", usage.InputTokenCount);
activity?.SetTag("gen_ai.usage.output_tokens", usage.OutputTokenCount);`,
  },
  {
    chapterId: 'ch-05-04',
    title: '不可自改可信根（TCB）补丁门禁（Python vs C#）',
    plainSummary: '大白话：Agent 可以提议优化提示词，但任何试图修改评分脚本、安全护栏或灰度门禁的补丁必须直接拦截。',
    pythonCode: `PROTECTED_TCB_PATHS = ("evals/", "security/sidecar.py", "policy/veto.yaml")

def assert_patch_respects_tcb(changed_files: list[str]) -> None:
    for path in changed_files:
        if path.startswith(PROTECTED_TCB_PATHS):
            raise SecurityError(f"TCB_VIOLATION: 禁止自进化修改可信根 {path}")`,
    csharpCode: `private static readonly string[] ProtectedTcbPrefixes = ["evals/", "security/", "policy/veto"];

public static void AssertPatchRespectsTcb(IEnumerable<string> changedFiles)
{
    foreach (var path in changedFiles)
        if (ProtectedTcbPrefixes.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
            throw new UnauthorizedAccessException($"TCB_VIOLATION: {path}");
}`,
  },
  {
    chapterId: 'ch-06-01',
    title: '多路并行首胜锁 + 级联取消其余任务（Python asyncio vs C# CancellationTokenSource）',
    plainSummary: '大白话：多路赛跑只要第 1 名冲线拿到真值，立刻取消其余任务避免后台孤儿任务继续烧钱。',
    pythonCode: `tasks = [asyncio.create_task(query_channel(c)) for c in channels]
done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
for t in pending:
    t.cancel()  # 立即级联取消，零孤儿任务`,
    csharpCode: `using var cts = new CancellationTokenSource();
var tasks = channels.Select(c => QueryChannelAsync(c, cts.Token)).ToList();
var winner = await Task.WhenAny(tasks);
await cts.CancelAsync(); // 首胜即级联取消其余通道，零孤儿任务`,
  },
  {
    chapterId: 'ch-06-02',
    title: 'A2A 协议 Agent Card 发现与异源盲审（Python vs C# Minimal API）',
    plainSummary: '大白话：跨团队 Agent 合作就像微服务调用——暴露 /.well-known/agent.json 能力名片，评审前先剥离上游 CoT。',
    pythonCode: `def build_blind_review(raw_evidence: str, output: dict) -> dict:
    # 剥离 reasoning_content / prior_cot，防止评审 Agent 被上游思路锚定
    return {"evidence": raw_evidence, "final_answer": output["final_text"]}`,
    csharpCode: `app.MapGet("/.well-known/agent.json", () => Results.Ok(new
{
    Name = "shoppilot-order-agent",
    Protocol = "A2A/1.0",
    Capabilities = new[] { "order.lookup", "refund.quote" },
}));`,
  },
  {
    chapterId: 'ch-06-03',
    title: '快交互 + 慢军师解耦与 Barge-in 打断（Python vs C# Channel）',
    plainSummary: '大白话：语音前沿用轻量快模型 300ms 内先安抚用户，后台慢军师异步查库；用户一插话立刻取消旧播报。',
    pythonCode: `async def on_user_barge_in(tts_task: asyncio.Task, new_utterance: str):
    if not tts_task.done():
        tts_task.cancel()  # 用户开口插话，立刻打断当前语音播报
    await fast_responder.acknowledge_and_dispatch(new_utterance)`,
    csharpCode: `public async ValueTask OnUserBargeInAsync(CancellationTokenSource ttsCts, string utterance)
{
    await ttsCts.CancelAsync(); // 立即打断当前 TTS 播报流
    await _fastChannel.Writer.WriteAsync(utterance);
}`,
  },
  {
    chapterId: 'ch-06-04',
    title: '工具返回区 Loss Masking 防抄袭环境噪声（Python PyTorch vs C# 思路对照）',
    plainSummary: '大白话：后训练微调 Agent 时，只对模型自己说的话算损失，把工具返回的 JSON 和用户消息 mask 设为 -100。',
    pythonCode: `IGNORE_INDEX = -100
labels = [
    tok if role == "assistant" else IGNORE_INDEX
    for tok, role in zip(token_ids, token_roles)
]  # 严禁让模型去背诵工具返回的外部日志与随机订单号`,
    csharpCode: `// C# 数据预处理管道构建 SFT 训练样本时同样标记 loss_mask
const int IgnoreIndex = -100;
var labels = tokens.Select((tok, i) => roles[i] == "assistant" ? tok : IgnoreIndex).ToArray();`,
  },
  {
    chapterId: 'ch-06-05',
    title: 'ASP.NET Core 9 企业 A2A 桥接网关（Python 调用方 vs .NET 9 服务端）',
    plainSummary: '大白话：Python 编排层通过标准 HTTP A2A 协议携带租户与幂等头调用 .NET 9 中台，安全复用全部企业审计。',
    pythonCode: `resp = httpx.post(
    "https://orders.internal/a2a/tasks",
    headers={"X-Tenant-Id": tenant_id, "Idempotency-Key": idem_key},
    json={"taskType": "refund", "orderId": order_id},
    timeout=10.0,
)`,
    csharpCode: `app.MapPost("/a2a/tasks", async (HttpContext ctx, A2ATaskRequest req, IOrderRefundService svc) =>
{
    var tenantId = ctx.Request.Headers["X-Tenant-Id"].ToString();
    var idemKey = ctx.Request.Headers["Idempotency-Key"].ToString();
    if (string.IsNullOrWhiteSpace(tenantId) || string.IsNullOrWhiteSpace(idemKey))
        return Results.BadRequest(new { error = "MISSING_TENANT_OR_IDEMPOTENCY_KEY" });
    return Results.Ok(await svc.ExecuteAuditedAsync(tenantId, idemKey, req));
});`,
  },
];

const PATTERN_MAP = new Map<string, HighlightedBilingualPattern>(
  RAW_PATTERNS.map((p) => [
    p.chapterId,
    {
      ...p,
      pythonHtml: highlightCode(p.pythonCode, 'python'),
      csharpHtml: highlightCode(p.csharpCode, 'csharp'),
    },
  ])
);

export function getBilingualPatternForChapter(chapterId: string): HighlightedBilingualPattern | null {
  return PATTERN_MAP.get(chapterId) ?? null;
}

export function listAllBilingualPatternChapterIds(): string[] {
  return Array.from(PATTERN_MAP.keys());
}
