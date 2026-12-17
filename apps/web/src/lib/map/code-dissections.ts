export interface DissectedLine {
  lineNo: number;
  code: string;
  plainMetaphor: string;
  csharpBridge: string;
  deleteDisaster: string;
}

export interface CodeDissectionPattern {
  id: string;
  title: string;
  stage: number;
  chapterHref: string;
  chapterLabel: string;
  lines: DissectedLine[];
}

export const CODE_DISSECTIONS: CodeDissectionPattern[] = [
  {
    id: 'react-loop',
    title: 'ReAct 查单循环（带死循环熔断）',
    stage: 0,
    chapterHref: '/learn/stage-00/ch-00-03',
    chapterLabel: 'Ch 0.3 首个 ReAct Agent',
    lines: [
      {
        lineNo: 1,
        code: 'seen_calls: set[tuple[str, str]] = set()',
        plainMetaphor: '准备一本“查单打卡本”，记下大脑已经调过哪些完全相同的工具和参数。',
        csharpBridge: '等价于 `var seenCalls = new HashSet<(string Name, string Args)>();`',
        deleteDisaster: '一旦模型卡壳，会连续 47 次疯狂重复查询同一个订单直到触发上游 429 限流封号！',
      },
      {
        lineNo: 2,
        code: 'for step in range(MAX_STEPS):',
        plainMetaphor: '给大脑发一张“最多走 8 步”的倒计时手环，到点必须停下来收尾。',
        csharpBridge: '等价于 `for (var step = 0; step < MaxSteps; step++)` 替代危险的 `while (true)`。',
        deleteDisaster: '改成 `while True` 后，只要模型没主动收口，单条异常会话 5 分钟就能烧光几十美元！',
      },
      {
        lineNo: 3,
        code: '    resp = llm.chat(messages=history, tools=TOOLS)',
        plainMetaphor: '把全部前情提要和工具清单递给大脑，问它：“下一步是直接回答还是调工具？”',
        csharpBridge: '等价于 `await chatClient.GetResponseAsync(history, options, ct);`',
        deleteDisaster: '不传 `tools=TOOLS`，模型失去手脚，只能凭空编造“包裹明天到上海”的假物流！',
      },
      {
        lineNo: 4,
        code: '    if not resp.tool_calls: return resp.content',
        plainMetaphor: '大脑说“资料齐了，不用再查”，立刻把最终真值答复交还给买家并优雅退出。',
        csharpBridge: '等价于 `if (calls.Count == 0) return resp.Text;`',
        deleteDisaster: '循环不知道何时结束，空转到最大步数后直接抛超时异常！',
      },
      {
        lineNo: 5,
        code: '    history.append({"role": "assistant", "tool_calls": resp.tool_calls})',
        plainMetaphor: '先在聊天记录本里写下“大脑刚才发出了查单指令”，留好存根。',
        csharpBridge: '等价于 `history.AddRange(resp.Messages);` 保留 `FunctionCallContent`。',
        deleteDisaster: '缺少配对的 assistant 存根，直接追加 tool 消息会让 OpenAI/Anthropic API 当场报 HTTP 400！',
      },
      {
        lineNo: 6,
        code: '    for tc in resp.tool_calls:',
        plainMetaphor: '逐条取出大脑发出的查单委托单（现代模型支持一轮并行发出多个工具调用）。',
        csharpBridge: '等价于 `foreach (var tc in calls)`。',
        deleteDisaster: '如果只取 `tool_calls[0]` 忽略第 2 个，漏回填的那张单子同样会触发 400 协议崩溃！',
      },
      {
        lineNo: 7,
        code: '        history.append({"role": "tool", "tool_call_id": tc.id, "content": run_tool(tc)})',
        plainMetaphor: '后端真去查库，再把真实 JSON 结果贴上原委托单编号塞回记录本，让大脑眼见为实。',
        csharpBridge: '等价于 `new ChatMessage(ChatRole.Tool, [new FunctionResultContent(tc.CallId, res)])`',
        deleteDisaster: '漏传 `tool_call_id` 或漏回填结果，模型永远以为还没查到并陷入无限查单死循环！',
      },
    ],
  },
  {
    id: 'kv-cache',
    title: 'KV Cache 前缀冻结与缓存边界切分',
    stage: 1,
    chapterHref: '/learn/stage-01/ch-01-02',
    chapterLabel: 'Ch 1.2 KV Cache 铁律',
    lines: [
      {
        lineNo: 1,
        code: 'STATIC_SOP_PREFIX = load_frozen_sop_8000_tokens()',
        plainMetaphor: '把全公司通用的 8,000 字客服操作手册塑封成一块“铁板”，一个字节都不许乱改。',
        csharpBridge: '等价于进程启动期加载的 `private static readonly string StaticSopPrefix`。',
        deleteDisaster: '如果每次请求现场拼动态字段，全平台无法共享前缀缓存，GPU 显存算力暴涨 8 倍！',
      },
      {
        lineNo: 2,
        code: 'stable_tools = sorted(TOOLS, key=lambda t: t["name"])',
        plainMetaphor: '每次把工具箱摆在桌上时，都严格按字母顺序排好，绝不乱序摆放。',
        csharpBridge: '等价于 `tools.OrderBy(t => t.Name, StringComparer.Ordinal).ToList()`。',
        deleteDisaster: '字典/集合无序序列化导致每轮工具 JSON 顺序漂移，Prefix Cache 命中率瞬间归零！',
      },
      {
        lineNo: 3,
        code: 'messages = [{"role": "system", "content": STATIC_SOP_PREFIX}]',
        plainMetaphor: '把塑封好的固定手册牢牢放在消息数组的第 1 页（索引 0）。',
        csharpBridge: '等价于 `new List<ChatMessage> { new(ChatRole.System, StaticSopPrefix) }`。',
        deleteDisaster: '在索引 0 开头插入当前秒级时间戳，后面整整 8,000 Token 缓存全部击穿，账单翻 8 倍！',
      },
      {
        lineNo: 4,
        code: 'messages.extend(conversation_history)',
        plainMetaphor: '把历史对话原封不动按时间顺序追加在后面，绝不去中途改写前面已经发过的旧消息。',
        csharpBridge: '等价于只增 `messages.AddRange(history)`（Append-Only）。',
        deleteDisaster: '中途修改或删改历史中间某句话，会使从修改点开始往后的全部 KV Cache 全部失效！',
      },
      {
        lineNo: 5,
        code: 'messages.append({"role": "user", "content": f"{query}\\n<now>{utc_now}</now>"})',
        plainMetaphor: '每秒都在变化的当前时间、临时状态栏，统统放到最后一条新消息的末尾！',
        csharpBridge: '等价于把动态上下文挂在队尾 `ChatRole.User` 消息中。',
        deleteDisaster: '把 `<now>` 移到首行会彻底毁掉整个前缀复用，TTFT 首字延迟从 0.4s 飙到 3.2s！',
      },
    ],
  },
  {
    id: 'sidecar-refund',
    title: 'Sidecar 两段式退款门控与服务端真值校验',
    stage: 3,
    chapterHref: '/learn/stage-03/ch-03-03',
    chapterLabel: 'Ch 3.3 Sidecar 纵深防御',
    lines: [
      {
        lineNo: 1,
        code: 'def prepare_refund(order_id: str, verified_tenant: str) -> str:',
        plainMetaphor: '财务审核员（Sidecar）只收“订单号 + 网关签发的租户号”，绝对拒绝听买家小作文！',
        csharpBridge: '强类型只收 `string orderId, VerifiedTenantClaims claims`，严禁传入 raw buyer note。',
        deleteDisaster: '如果把买家原始备注也传给风控模型审，主模型和风控模型会被同一句提示注入“一锅端”！',
      },
      {
        lineNo: 2,
        code: '    order = db.get_authoritative_order(order_id, tenant_id=verified_tenant)',
        plainMetaphor: '亲自去数据库查实付多少钱、属于哪个租户，一个字都不信大模型嘴里报的数字。',
        csharpBridge: '等价于带 EF Core Global Query Filter 的只读数据库查询。',
        deleteDisaster: '轻信模型传入的 `refund_amount`，一句恶意备注就能把 ¥99 订单改成退 ¥9,999！',
      },
      {
        lineNo: 3,
        code: '    if (utc_now() - order.delivered_at).days > 7: raise PolicyError("EXPIRED")',
        plainMetaphor: '拿服务器标准时钟对照签收时间，超过 7 天铁面无私直接驳回。',
        csharpBridge: '使用 `TimeProvider.System.GetUtcNow()` 确定性比对，不让 LLM 估算天数。',
        deleteDisaster: '大模型极易在“跨月天数/闰年/礼貌妥协”上算错，悄悄放行超期 30 天的恶意退货！',
      },
      {
        lineNo: 4,
        code: '    return sign_confirm_token(order.id, order.paid_cents, ttl_sec=120)',
        plainMetaphor: '审核通过后，签发一张绑定了订单号和精确实付金额、2 分钟过期的防伪打款凭条。',
        csharpBridge: '等价于 HMAC-SHA256 签名的短时一次性确认令牌。',
        deleteDisaster: '没有两段式签名令牌，模型可以直接一步调用打款接口绕过全部预检规则！',
      },
      {
        lineNo: 5,
        code: 'def commit_refund(token: str, idempotency_key: str) -> Receipt:',
        plainMetaphor: '真正出钱时，必须同时出示防伪凭条 + 全球唯一的“防重付流水号”。',
        csharpBridge: '等价于支付网关强制 `Idempotency-Key` Header + 数据库唯一约束。',
        deleteDisaster: '网络抖动触发 Agent 自动重试 3 次，同一笔订单会被连续打款 3 次造成直接资损！',
      },
    ],
  },
  {
    id: 'shell-ast',
    title: 'Shell AST 词法白名单沙盒防线',
    stage: 4,
    chapterHref: '/learn/stage-04/ch-04-03',
    chapterLabel: 'Ch 4.3 Shell AST 沙盒防线',
    lines: [
      {
        lineNo: 1,
        code: 'ALLOWED_BINS = frozenset({"pytest", "ls", "rg", "cat"})',
        plainMetaphor: '只列一张“绝对允许使用的 4 把安全小工具白名单”，名单外一律拒之门外。',
        csharpBridge: '等价于 `ImmutableHashSet<string>` 白名单，绝不用漏洞百出的正则黑名单。',
        deleteDisaster: '用黑名单拦 `rm -rf`，黑客 1 秒换成 `find . -exec rm {} ;` 或 `python -c` 轻松绕过！',
      },
      {
        lineNo: 2,
        code: 'if any(tok in cmd for tok in (";", "&&", "|", "`", "$(", "-exec", "..")):',
        plainMetaphor: '把命令拼接、管道外传、命令替换和越界跳目录的危险连接词统统封死。',
        csharpBridge: '等价于词法 Token 预检拦截所有 Shell 元字符与路径穿越符。',
        deleteDisaster: '放行 `$(...)` 或 `|` 后，黑客用 `cat $(whoami) | curl` 瞬间把 `.env` 密钥传出公网！',
      },
      {
        lineNo: 3,
        code: '    raise SecurityError("FORBIDDEN_SHELL_SYNTAX")',
        plainMetaphor: '一旦嗅到高危语法，立刻拉响警报拒绝执行，并把明确错误码返回给审计日志。',
        csharpBridge: '抛出强类型 `SecurityException` 并记录 WORM 安全审计事件。',
        deleteDisaster: '静默忽略或只打印 warning 继续往下跑，等于把宿主机终端拱手送给攻击者！',
      },
      {
        lineNo: 4,
        code: 'argv = shlex.split(cmd)',
        plainMetaphor: '按标准词法把整条命令拆成干净的参数数组，看清第 0 个真正要启动的程序是谁。',
        csharpBridge: '等价于把参数逐个填入 `ProcessStartInfo.ArgumentList`。',
        deleteDisaster: '不拆词法直接拿字符串正则匹配，很容易被引号拼接或转义空格骗过！',
      },
      {
        lineNo: 5,
        code: 'return subprocess.check_output(argv, shell=False, cwd=sandbox_dir, timeout=15)',
        plainMetaphor: '关掉 Shell 解释器直启进程，死锁在沙箱目录内且 15 秒超时强杀。',
        csharpBridge: '等价于 `UseShellExecute = false` + `WorkingDirectory = sandboxDir` + `CancellationToken`。',
        deleteDisaster: '写成 `shell=True` 会把全部元字符重新交给 `/bin/sh` 解析，彻底击穿所有白名单！',
      },
    ],
  },
];
