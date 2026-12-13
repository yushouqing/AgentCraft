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
