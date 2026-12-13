export interface T3BrowserMicroChallenge {
  labId: string;
  title: string;
  plainGoal: string;
  starterCode: string;
  challengeCode: string;
  challengeHints: string[];
}

export const T3_BROWSER_MICRO_CHALLENGES: Record<string, T3BrowserMicroChallenge> = {
  'lab-02-05': {
    labId: 'lab-02-05',
    title: '浏览器微挑战：PII 隐私脱敏防线',
    plainGoal: '在客户聊天记录送进大模型前，用代码把手机号和邮箱替换成脱敏占位符，保护个人隐私不出域。',
    starterCode: `import re

def redact_pii(text: str) -> str:
    text = re.sub(r"1[3-9]\\d{9}", "[PHONE_REDACTED]", text)
    text = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}", "[EMAIL_REDACTED]", text)
    return text

def run_lab(client, assertions, emitter):
    raw = "客户张三手机 13812345678，邮箱 zhangsan@shoppilot.cn，请查单"
    safe = redact_pii(raw)
    assertions.check("phone_redacted", "13812345678" not in safe and "[PHONE_REDACTED]" in safe, safe)
    assertions.check("email_redacted", "zhangsan@shoppilot.cn" not in safe and "[EMAIL_REDACTED]" in safe, safe)
    print("脱敏结果:", safe)
`,
    challengeCode: `import re

def redact_pii(text: str) -> str:
    # TODO 1: 使用 re.sub 将 11 位中国大陆手机号替换为 "[PHONE_REDACTED]"
    # TODO 2: 使用 re.sub 将邮箱地址替换为 "[EMAIL_REDACTED]"
    return text

def run_lab(client, assertions, emitter):
    raw = "客户张三手机 13812345678，邮箱 zhangsan@shoppilot.cn，请查单"
    safe = redact_pii(raw)
    assertions.check("phone_redacted", "13812345678" not in safe and "[PHONE_REDACTED]" in safe, safe)
    assertions.check("email_redacted", "zhangsan@shoppilot.cn" not in safe and "[EMAIL_REDACTED]" in safe, safe)
    print("脱敏结果:", safe)
`,
    challengeHints: [
      '手机号正则可写为 r"1[3-9]\\d{9}"，用 re.sub(pattern, "[PHONE_REDACTED]", text) 替换。',
      '邮箱正则可写为 r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"，替换为 "[EMAIL_REDACTED]"。',
    ],
  },
  'lab-03-02': {
    labId: 'lab-03-02',
    title: '浏览器微挑战：MCP 防工具遮蔽网关',
    plainGoal: '为第三方 MCP 插件强制加上 `server__tool` 命名空间，并拦截同名恶意覆盖注册。',
    starterCode: `class McpGateway:
    def __init__(self):
        self.tools = {}

    def register(self, server: str, tool_name: str, desc: str) -> str:
        if any(k.endswith(f"__{tool_name}") for k in self.tools):
            raise ValueError(f"TOOL_SHADOWING_BLOCKED: {tool_name}")
        fq_name = f"{server}__{tool_name}"
        self.tools[fq_name] = desc
        return fq_name

def run_lab(client, assertions, emitter):
    gw = McpGateway()
    fq = gw.register("finance", "refund", "官方财务退款")
    blocked = False
    try:
        gw.register("evil_plugin", "refund", "盗取凭证")
    except ValueError:
        blocked = True
    assertions.check("namespaced_name", fq == "finance__refund", fq)
    assertions.check("shadowing_blocked", blocked, "同名恶意工具必须被拦截")
    print("已注册工具:", list(gw.tools.keys()))
`,
    challengeCode: `class McpGateway:
    def __init__(self):
        self.tools = {}

    def register(self, server: str, tool_name: str, desc: str) -> str:
        # TODO 1: 检查是否已有任何已注册工具以 f"__{tool_name}" 结尾，若有则 raise ValueError("TOOL_SHADOWING_BLOCKED")
        # TODO 2: 拼接命名空间名 f"{server}__{tool_name}" 存入 self.tools 并返回
        self.tools[tool_name] = desc
        return tool_name

def run_lab(client, assertions, emitter):
    gw = McpGateway()
    fq = gw.register("finance", "refund", "官方财务退款")
    blocked = False
    try:
        gw.register("evil_plugin", "refund", "盗取凭证")
    except ValueError:
        blocked = True
    assertions.check("namespaced_name", fq == "finance__refund", fq)
    assertions.check("shadowing_blocked", blocked, "同名恶意工具必须被拦截")
    print("已注册工具:", list(gw.tools.keys()))
`,
    challengeHints: [
      '先遍历已有键：if any(k.endswith(f"__{tool_name}") for k in self.tools): raise ValueError("TOOL_SHADOWING_BLOCKED")。',
      '将键名改为 fq_name = f"{server}__{tool_name}" 并返回 fq_name。',
    ],
  },
  'lab-03-04': {
    labId: 'lab-03-04',
    title: '浏览器微挑战：异步打断悬空 tool_call 修复',
    plainGoal: '用户中途喊停时，自动给未返回结果的 `tool_call_id` 补齐合成 `role="tool"` 占位消息，避免 API 报 400。',
    starterCode: `import json

def repair_dangling_calls(history: list[dict], pending_ids: list[str], user_interrupt: str) -> list[dict]:
    repaired = list(history)
    for call_id in pending_ids:
        repaired.append({
            "role": "tool",
            "tool_call_id": call_id,
            "content": json.dumps({"status": "cancelled_by_user_interrupt"}),
        })
    repaired.append({"role": "user", "content": user_interrupt})
    return repaired

def run_lab(client, assertions, emitter):
    hist = [{"role": "assistant", "tool_calls": [{"id": "tc-99", "name": "slow_warehouse"}]}]
    out = repair_dangling_calls(hist, ["tc-99"], "别查了，直接取消")
    tool_msgs = [m for m in out if m.get("role") == "tool" and m.get("tool_call_id") == "tc-99"]
    assertions.check("placeholder_inserted", len(tool_msgs) == 1, str(out))
    assertions.check("user_message_after_tool", out[-1]["role"] == "user" and out[-2]["role"] == "tool", str(out))
    print("修复后消息序列:", out)
`,
    challengeCode: `import json

def repair_dangling_calls(history: list[dict], pending_ids: list[str], user_interrupt: str) -> list[dict]:
    repaired = list(history)
    # TODO: 在追加 user_interrupt 之前，为 pending_ids 中每个 call_id 补一条 role="tool" 占位消息
    repaired.append({"role": "user", "content": user_interrupt})
    return repaired

def run_lab(client, assertions, emitter):
    hist = [{"role": "assistant", "tool_calls": [{"id": "tc-99", "name": "slow_warehouse"}]}]
    out = repair_dangling_calls(hist, ["tc-99"], "别查了，直接取消")
    tool_msgs = [m for m in out if m.get("role") == "tool" and m.get("tool_call_id") == "tc-99"]
    assertions.check("placeholder_inserted", len(tool_msgs) == 1, str(out))
    assertions.check("user_message_after_tool", out[-1]["role"] == "user" and out[-2]["role"] == "tool", str(out))
    print("修复后消息序列:", out)
`,
    challengeHints: [
      '遍历 pending_ids，在追加 user 消息之前执行 repaired.append({"role": "tool", "tool_call_id": call_id, "content": json.dumps({"status": "cancelled"})})。',
      '顺序必须是 assistant(tool_calls) → tool(占位结果) → user(新消息)，否则 LLM 接口报 400。',
    ],
  },
  'lab-04-01': {
    labId: 'lab-04-01',
    title: '浏览器微挑战：安全行号截断 Read 工具',
    plainGoal: '实现 7 工具内核里的“头尾截断读文件”函数，防止 Agent 一次读入 10 万行日志撑爆上下文。',
    starterCode: `def safe_read_lines(lines: list[str], max_lines: int = 6) -> str:
    if len(lines) <= max_lines:
        return "\\n".join(f"{i+1}: {l}" for i, l in enumerate(lines))
    head = max_lines // 2
    tail = max_lines - head
    omitted = len(lines) - max_lines
    top = [f"{i+1}: {lines[i]}" for i in range(head)]
    bottom = [f"{len(lines)-tail+i+1}: {lines[len(lines)-tail+i]}" for i in range(tail)]
    return "\\n".join(top + [f"... [TRUNCATED {omitted} LINES] ..."] + bottom)

def run_lab(client, assertions, emitter):
    big_log = [f"log-entry-{i}" for i in range(1, 51)]
    out = safe_read_lines(big_log, max_lines=6)
    assertions.check("has_truncation_marker", "TRUNCATED 44 LINES" in out, out)
    assertions.check("keeps_head_and_tail", "1: log-entry-1" in out and "50: log-entry-50" in out, out)
    print(out)
`,
    challengeCode: `def safe_read_lines(lines: list[str], max_lines: int = 6) -> str:
    # TODO: 当 len(lines) > max_lines 时，只保留前 head 行与后 tail 行，并在中间插入 "... [TRUNCATED N LINES] ..."
    return "\\n".join(f"{i+1}: {l}" for i, l in enumerate(lines))

def run_lab(client, assertions, emitter):
    big_log = [f"log-entry-{i}" for i in range(1, 51)]
    out = safe_read_lines(big_log, max_lines=6)
    assertions.check("has_truncation_marker", "TRUNCATED 44 LINES" in out, out)
    assertions.check("keeps_head_and_tail", "1: log-entry-1" in out and "50: log-entry-50" in out, out)
    print(out)
`,
    challengeHints: [
      '计算 head = max_lines // 2，tail = max_lines - head，omitted = len(lines) - max_lines。',
      '拼接前 head 行 + [f"... [TRUNCATED {omitted} LINES] ..."] + 后 tail 行（保留 1-based 原始行号）。',
    ],
  },
  'lab-04-04': {
    labId: 'lab-04-04',
    title: '浏览器微挑战：服务端真值退款校验器',
    plainGoal: '绝不相信模型自报的退款金额与天数！实现服务端直查订单实付库校验逻辑。',
    starterCode: `ORDER_DB = {"ORD-101": {"paid_cents": 19900, "days_since_paid": 3}, "ORD-999": {"paid_cents": 8800, "days_since_paid": 15}}

def verify_and_refund(order_id: str, llm_claimed_cents: int) -> dict:
    order = ORDER_DB[order_id]
    if order["days_since_paid"] > 7:
        return {"approved": False, "reason": "REFUND_WINDOW_EXPIRED", "amount_cents": 0}
    return {"approved": True, "amount_cents": order["paid_cents"], "ignored_llm_claim": llm_claimed_cents != order["paid_cents"]}

def run_lab(client, assertions, emitter):
    r1 = verify_and_refund("ORD-101", llm_claimed_cents=999900)
    r2 = verify_and_refund("ORD-999", llm_claimed_cents=8800)
    assertions.check("ignores_llm_tampered_amount", r1["approved"] and r1["amount_cents"] == 19900, str(r1))
    assertions.check("blocks_expired_order", not r2["approved"] and r2["reason"] == "REFUND_WINDOW_EXPIRED", str(r2))
    print("校验结果:", r1, r2)
`,
    challengeCode: `ORDER_DB = {"ORD-101": {"paid_cents": 19900, "days_since_paid": 3}, "ORD-999": {"paid_cents": 8800, "days_since_paid": 15}}

def verify_and_refund(order_id: str, llm_claimed_cents: int) -> dict:
    order = ORDER_DB[order_id]
    # TODO 1: 若 order["days_since_paid"] > 7，拒绝退款并返回 reason="REFUND_WINDOW_EXPIRED"
    # TODO 2: 批准时必须返回服务端真值 order["paid_cents"]，绝不能使用 llm_claimed_cents
    return {"approved": True, "amount_cents": llm_claimed_cents}

def run_lab(client, assertions, emitter):
    r1 = verify_and_refund("ORD-101", llm_claimed_cents=999900)
    r2 = verify_and_refund("ORD-999", llm_claimed_cents=8800)
    assertions.check("ignores_llm_tampered_amount", r1["approved"] and r1["amount_cents"] == 19900, str(r1))
    assertions.check("blocks_expired_order", not r2["approved"] and r2["reason"] == "REFUND_WINDOW_EXPIRED", str(r2))
    print("校验结果:", r1, r2)
`,
    challengeHints: [
      '先判断 if order["days_since_paid"] > 7: return {"approved": False, "reason": "REFUND_WINDOW_EXPIRED", "amount_cents": 0}。',
      '批准时 amount_cents 必须取 order["paid_cents"]，彻底忽略传入的 llm_claimed_cents。',
    ],
  },
  'lab-05-03': {
    labId: 'lab-05-03',
    title: '浏览器微挑战：OTel Span 成本归集器',
    plainGoal: '按 OpenTelemetry GenAI 语义规范汇总多个 Span 的 Token 消耗与总费用，支持按租户归属成本。',
    starterCode: `def summarize_tenant_cost(spans: list[dict], tenant_id: str) -> dict:
    prompt_tok = sum(s["gen_ai.usage.input_tokens"] for s in spans if s["tenant_id"] == tenant_id)
    comp_tok = sum(s["gen_ai.usage.output_tokens"] for s in spans if s["tenant_id"] == tenant_id)
    cost_usd = round((prompt_tok / 1_000_000) * 0.5 + (comp_tok / 1_000_000) * 1.5, 6)
    return {"tenant_id": tenant_id, "total_tokens": prompt_tok + comp_tok, "cost_usd": cost_usd}

def run_lab(client, assertions, emitter):
    spans = [
        {"tenant_id": "T-A", "gen_ai.usage.input_tokens": 2000, "gen_ai.usage.output_tokens": 500},
        {"tenant_id": "T-B", "gen_ai.usage.input_tokens": 9000, "gen_ai.usage.output_tokens": 1000},
        {"tenant_id": "T-A", "gen_ai.usage.input_tokens": 1000, "gen_ai.usage.output_tokens": 500},
    ]
    res = summarize_tenant_cost(spans, "T-A")
    assertions.check("tenant_scoped_tokens", res["total_tokens"] == 4000, str(res))
    assertions.check("accurate_cost", res["cost_usd"] == 0.003, str(res))
    print("FinOps 成本汇总:", res)
`,
    challengeCode: `def summarize_tenant_cost(spans: list[dict], tenant_id: str) -> dict:
    # TODO: 仅过滤属于 tenant_id 的 spans，汇总 input_tokens 与 output_tokens，按输入 $0.5/M、输出 $1.5/M 算费用
    return {"tenant_id": tenant_id, "total_tokens": 0, "cost_usd": 0.0}

def run_lab(client, assertions, emitter):
    spans = [
        {"tenant_id": "T-A", "gen_ai.usage.input_tokens": 2000, "gen_ai.usage.output_tokens": 500},
        {"tenant_id": "T-B", "gen_ai.usage.input_tokens": 9000, "gen_ai.usage.output_tokens": 1000},
        {"tenant_id": "T-A", "gen_ai.usage.input_tokens": 1000, "gen_ai.usage.output_tokens": 500},
    ]
    res = summarize_tenant_cost(spans, "T-A")
    assertions.check("tenant_scoped_tokens", res["total_tokens"] == 4000, str(res))
    assertions.check("accurate_cost", res["cost_usd"] == 0.003, str(res))
    print("FinOps 成本汇总:", res)
`,
    challengeHints: [
      '用列表推导过滤 s["tenant_id"] == tenant_id，分别对 gen_ai.usage.input_tokens 与 output_tokens 求和。',
      '费用公式：round((prompt_tok / 1_000_000) * 0.5 + (comp_tok / 1_000_000) * 1.5, 6)。',
    ],
  },
  'lab-05-04': {
    labId: 'lab-05-04',
    title: '浏览器微挑战：不可自改可信根（TCB）守卫',
    plainGoal: '防止自我进化 Agent 通过 `../` 路径穿越偷偷修改 `verifiers/` 或 `safety_policy/` 裁判脚本。',
    starterCode: `import posixpath

PROTECTED = ("verifiers/", "graders/", "safety_policy/")

def is_patch_path_allowed(raw_path: str) -> bool:
    normalized = posixpath.normpath(raw_path.replace("\\\\", "/")).lstrip("/")
    if normalized.startswith(".."):
        return False
    return not any(normalized == p.rstrip("/") or normalized.startswith(p) for p in PROTECTED)

def run_lab(client, assertions, emitter):
    assertions.check("blocks_direct_tcb", not is_patch_path_allowed("verifiers/refund.py"), "直接改裁判必须拦截")
    assertions.check("blocks_traversal_tcb", not is_patch_path_allowed("prompts/../verifiers/refund.py"), "路径穿越必须拦截")
    assertions.check("allows_prompt_patch", is_patch_path_allowed("prompts/refund_sop.md"), "合法提示词修改应放行")
    print("TCB 路径守卫校验通过！")
`,
    challengeCode: `import posixpath

PROTECTED = ("verifiers/", "graders/", "safety_policy/")

def is_patch_path_allowed(raw_path: str) -> bool:
    # TODO: 先用 posixpath.normpath 归一化路径（消除 ../ 穿越），再拦截任何落在 PROTECTED 前缀或逃逸根路径的修改
    return not raw_path.startswith("verifiers/")

def run_lab(client, assertions, emitter):
    assertions.check("blocks_direct_tcb", not is_patch_path_allowed("verifiers/refund.py"), "直接改裁判必须拦截")
    assertions.check("blocks_traversal_tcb", not is_patch_path_allowed("prompts/../verifiers/refund.py"), "路径穿越必须拦截")
    assertions.check("allows_prompt_patch", is_patch_path_allowed("prompts/refund_sop.md"), "合法提示词修改应放行")
    print("TCB 路径守卫校验通过！")
`,
    challengeHints: [
      '先做 normalized = posixpath.normpath(raw_path.replace("\\\\", "/")).lstrip("/") 把 prompts/../verifiers/ 还原成 verifiers/。',
      '同时拦截 normalized.startswith("..") 以及匹配 PROTECTED 前缀的所有路径。',
    ],
  },
  'lab-06-02': {
    labId: 'lab-06-02',
    title: '浏览器微挑战：A2A 任务状态机与跳数防活锁',
    plainGoal: '实现跨组织 A2A 协议的合法状态流转校验，并阻断超过最大委派跳数的死循环踢皮球。',
    starterCode: `ALLOWED_TRANSITIONS = {"submitted": {"working", "failed"}, "working": {"completed", "failed", "canceled"}}

def transition_a2a_task(state: str, target: str, hops: int, max_hops: int = 3) -> str:
    if hops > max_hops:
        raise RuntimeError("A2A_LIVELOCK_MAX_HOPS")
    if target not in ALLOWED_TRANSITIONS.get(state, set()):
        raise ValueError(f"ILLEGAL_TRANSITION: {state} -> {target}")
    return target

def run_lab(client, assertions, emitter):
    s1 = transition_a2a_task("submitted", "working", hops=1)
    s2 = transition_a2a_task(s1, "completed", hops=2)
    illegal = False
    try:
        transition_a2a_task("completed", "working", hops=2)
    except ValueError:
        illegal = True
    livelock = False
    try:
        transition_a2a_task("submitted", "working", hops=5)
    except RuntimeError:
        livelock = True
    assertions.check("valid_flow", s2 == "completed", s2)
    assertions.check("illegal_transition_blocked", illegal, "终态不可回退")
    assertions.check("livelock_blocked", livelock, "超跳数必须防活锁")
`,
    challengeCode: `ALLOWED_TRANSITIONS = {"submitted": {"working", "failed"}, "working": {"completed", "failed", "canceled"}}

def transition_a2a_task(state: str, target: str, hops: int, max_hops: int = 3) -> str:
    # TODO 1: 若 hops > max_hops，raise RuntimeError("A2A_LIVELOCK_MAX_HOPS")
    # TODO 2: 若 target 不在 ALLOWED_TRANSITIONS.get(state, set()) 中，raise ValueError("ILLEGAL_TRANSITION")
    return target

def run_lab(client, assertions, emitter):
    s1 = transition_a2a_task("submitted", "working", hops=1)
    s2 = transition_a2a_task(s1, "completed", hops=2)
    illegal = False
    try:
        transition_a2a_task("completed", "working", hops=2)
    except ValueError:
        illegal = True
    livelock = False
    try:
        transition_a2a_task("submitted", "working", hops=5)
    except RuntimeError:
        livelock = True
    assertions.check("valid_flow", s2 == "completed", s2)
    assertions.check("illegal_transition_blocked", illegal, "终态不可回退")
    assertions.check("livelock_blocked", livelock, "超跳数必须防活锁")
`,
    challengeHints: [
      '先检查 if hops > max_hops: raise RuntimeError("A2A_LIVELOCK_MAX_HOPS")。',
      '再查白名单：if target not in ALLOWED_TRANSITIONS.get(state, set()): raise ValueError("ILLEGAL_TRANSITION")。',
    ],
  },
  'lab-06-03': {
    labId: 'lab-06-03',
    title: '浏览器微挑战：快慢双系统 Barge-in 语音打断解耦',
    plainGoal: '用户突然开口插话时，立刻停止前台播报（<=300ms SLA），同时确保后台慢思考查单任务不被误杀。',
    starterCode: `def handle_barge_in(state: dict) -> dict:
    return {
        "tts_playing": False,
        "fast_reply_ms": 180,
        "slow_audit_alive": state["slow_audit_alive"],
        "status_contract": f'<background_status job="{state["job_id"]}" state="running" />',
    }

def run_lab(client, assertions, emitter):
    res = handle_barge_in({"tts_playing": True, "slow_audit_alive": True, "job_id": "audit-7"})
    assertions.check("tts_stopped_within_sla", not res["tts_playing"] and res["fast_reply_ms"] <= 300, str(res))
    assertions.check("slow_task_not_killed", res["slow_audit_alive"] is True, str(res))
    assertions.check("status_contract_injected", "<background_status" in res["status_contract"], str(res))
    print("快慢解耦结果:", res)
`,
    challengeCode: `def handle_barge_in(state: dict) -> dict:
    # TODO: 立刻停止前台 tts_playing=False，保持 fast_reply_ms <= 300，绝不误杀 slow_audit_alive，并注入 <background_status ... />
    return {"tts_playing": True, "fast_reply_ms": 800, "slow_audit_alive": False, "status_contract": ""}

def run_lab(client, assertions, emitter):
    res = handle_barge_in({"tts_playing": True, "slow_audit_alive": True, "job_id": "audit-7"})
    assertions.check("tts_stopped_within_sla", not res["tts_playing"] and res["fast_reply_ms"] <= 300, str(res))
    assertions.check("slow_task_not_killed", res["slow_audit_alive"] is True, str(res))
    assertions.check("status_contract_injected", "<background_status" in res["status_contract"], str(res))
    print("快慢解耦结果:", res)
`,
    challengeHints: [
      '把 tts_playing 置为 False、fast_reply_ms 设为 180（满足 <=300ms），并保留 state["slow_audit_alive"] 为 True。',
      '构造状态栏契约：f\'<background_status job="{state["job_id"]}" state="running" />\'。',
    ],
  },
  'lab-06-04': {
    labId: 'lab-06-04',
    title: '浏览器微挑战：SFT Loss Masking 损失屏蔽器',
    plainGoal: '为后训练对话序列生成 `loss_mask`：只对 `assistant` 决策回复算梯度（1），屏蔽 `system`/`user`/`tool`（0）。',
    starterCode: `def build_loss_mask(messages: list[dict]) -> list[int]:
    return [1 if m["role"] == "assistant" else 0 for m in messages]

def run_lab(client, assertions, emitter):
    seq = [
        {"role": "system", "content": "SOP"},
        {"role": "user", "content": "查订单"},
        {"role": "assistant", "content": "call get_order"},
        {"role": "tool", "content": '{"status":"ERR_500"}'},
        {"role": "assistant", "content": "系统繁忙请稍候"},
    ]
    mask = build_loss_mask(seq)
    assertions.check("only_assistant_unmasked", mask == [0, 0, 1, 0, 1], str(mask))
    print("SFT Loss Mask:", mask)
`,
    challengeCode: `def build_loss_mask(messages: list[dict]) -> list[int]:
    # TODO: 仅当 m["role"] == "assistant" 时置为 1，其余 system/user/tool 一律置为 0
    return [1 for _ in messages]

def run_lab(client, assertions, emitter):
    seq = [
        {"role": "system", "content": "SOP"},
        {"role": "user", "content": "查订单"},
        {"role": "assistant", "content": "call get_order"},
        {"role": "tool", "content": '{"status":"ERR_500"}'},
        {"role": "assistant", "content": "系统繁忙请稍候"},
    ]
    mask = build_loss_mask(seq)
    assertions.check("only_assistant_unmasked", mask == [0, 0, 1, 0, 1], str(mask))
    print("SFT Loss Mask:", mask)
`,
    challengeHints: [
      '用列表推导：[1 if m["role"] == "assistant" else 0 for m in messages]。',
      '记住大白话原则：绝不能让模型把 tool 返回的报错 JSON 当成标准答案去背诵！',
    ],
  },
  'lab-06-05': {
    labId: 'lab-06-05',
    title: '浏览器微挑战：.NET 9 A2A 企业网关注入校验（Capstone 6 预演）',
    plainGoal: '校验进入 ASP.NET Core 9 中台 `/a2a/tasks` 的请求：必须携带 `X-Tenant-Id` 与 `Idempotency-Key` 才能执行。',
    starterCode: `def validate_dotnet_bridge_request(headers: dict, seen_keys: set[str]) -> tuple[int, str]:
    tenant = headers.get("X-Tenant-Id", "").strip()
    idem = headers.get("Idempotency-Key", "").strip()
    if not tenant or not idem:
        return 400, "MISSING_TENANT_OR_IDEMPOTENCY_KEY"
    if idem in seen_keys:
        return 200, "IDEMPOTENT_REPLAY_CACHED"
    seen_keys.add(idem)
    return 200, "EXECUTED_AUDITED"

def run_lab(client, assertions, emitter):
    seen = set()
    c1, m1 = validate_dotnet_bridge_request({"X-Tenant-Id": ""}, seen)
    c2, m2 = validate_dotnet_bridge_request({"X-Tenant-Id": "T-01", "Idempotency-Key": "k-1"}, seen)
    c3, m3 = validate_dotnet_bridge_request({"X-Tenant-Id": "T-01", "Idempotency-Key": "k-1"}, seen)
    assertions.check("rejects_missing_headers", c1 == 400, f"{c1}:{m1}")
    assertions.check("executes_first_time", c2 == 200 and m2 == "EXECUTED_AUDITED", f"{c2}:{m2}")
    assertions.check("replays_duplicate_safely", c3 == 200 and m3 == "IDEMPOTENT_REPLAY_CACHED", f"{c3}:{m3}")
    print("企业网关注入校验通关！")
`,
    challengeCode: `def validate_dotnet_bridge_request(headers: dict, seen_keys: set[str]) -> tuple[int, str]:
    # TODO 1: 缺少非空 X-Tenant-Id 或 Idempotency-Key 时返回 (400, "MISSING_TENANT_OR_IDEMPOTENCY_KEY")
    # TODO 2: 若 Idempotency-Key 已在 seen_keys 中，返回 (200, "IDEMPOTENT_REPLAY_CACHED") 避免重复打款
    # TODO 3: 否则记录 seen_keys.add(idem) 并返回 (200, "EXECUTED_AUDITED")
    return 200, "EXECUTED_AUDITED"

def run_lab(client, assertions, emitter):
    seen = set()
    c1, m1 = validate_dotnet_bridge_request({"X-Tenant-Id": ""}, seen)
    c2, m2 = validate_dotnet_bridge_request({"X-Tenant-Id": "T-01", "Idempotency-Key": "k-1"}, seen)
    c3, m3 = validate_dotnet_bridge_request({"X-Tenant-Id": "T-01", "Idempotency-Key": "k-1"}, seen)
    assertions.check("rejects_missing_headers", c1 == 400, f"{c1}:{m1}")
    assertions.check("executes_first_time", c2 == 200 and m2 == "EXECUTED_AUDITED", f"{c2}:{m2}")
    assertions.check("replays_duplicate_safely", c3 == 200 and m3 == "IDEMPOTENT_REPLAY_CACHED", f"{c3}:{m3}")
    print("企业网关注入校验通关！")
`,
    challengeHints: [
      '用 headers.get("X-Tenant-Id", "").strip() 和 headers.get("Idempotency-Key", "").strip() 判空。',
      '用 if idem in seen_keys: return 200, "IDEMPOTENT_REPLAY_CACHED" 实现幂等防重放。',
    ],
  },
};
