import type { AgentTraceEvent } from '@/lib/types/runner';

export interface SocraticDiagnosis {
  headline: string;
  plainExplanation: string;
  guidingQuestions: string[];
  csharpBridge?: string;
}

/**
 * Zero-key deterministic Socratic failure tutor:
 * Inspects failed assertions, Python tracebacks, and untouched TODOs
 * to guide the learner without spoiling the reference solution.
 */
export function buildSocraticDiagnosis({
  code,
  events,
  hasChallenge,
}: {
  code: string;
  events: AgentTraceEvent[];
  hasChallenge: boolean;
}): SocraticDiagnosis | null {
  const lastComplete = [...events].reverse().find((e) => e.kind === 'run_complete');
  if (!lastComplete || Boolean(lastComplete.payload.ok)) {
    return null;
  }

  const stderrText = [
    ...events.filter((e) => e.kind === 'stderr').map((e) => String(e.payload.text ?? '')),
    String(lastComplete.payload.error ?? ''),
  ]
    .filter(Boolean)
    .join('\n');
  const failedAssertions = events.filter(
    (e) => e.kind === 'assertion_result' && !Boolean(e.payload.passed)
  );
  const todoLines = code
    .split('\n')
    .map((line, i) => ({ line: line.trim(), num: i + 1 }))
    .filter((x) => /#\s*TODO/i.test(x.line));

  if (
    /Pyodide|worker|工作线程|timed out|CDN|mirror|镜像|Failed to load agent_lab_sdk|LLM proxy error/i.test(
      stderrText
    )
  ) {
    return {
      headline: '这是浏览器运行时或网络环境提示（并非你的 Python 代码写错）',
      plainExplanation:
        '首次运行「零Key模拟」需要从公共 CDN 下载浏览器内 Python 3.12 (Pyodide) 引擎，或「真实模型」模式需要有效的 BYOK Key 与网络连通。',
      guidingQuestions: [
        '如果当前处于弱网或内网环境，可以直接点击下方「改用零等待只读回放」立即查看完整 X 光与断言轨迹。',
        '若使用「真实模型」模式报错 HTTP 401/403/502，请点击右上角钥匙图标打开 BYOK 设置并点「测试连通性」。',
      ],
    };
  }

  if (/SyntaxError|IndentationError/.test(stderrText)) {
    return {
      headline: 'Python 语法或缩进小插曲（别慌，C# 转 Python 最常见）',
      plainExplanation:
        'Python 不靠大括号 `{}` 分代码块，而是靠行首的 4 个空格缩进以及 `if/def/for` 行尾的冒号 `:`。',
      guidingQuestions: [
        '报错行或上一行末尾是不是漏了冒号 `:` 或右括号 `)`？',
        '这一行的缩进空格数是否和同级代码对齐（统一用 4 空格）？',
      ],
      csharpBridge: 'C# 靠 `{ ... }` 界定作用域，Python 用「冒号 + 缩进」表达完全相同的语义。',
    };
  }

  if (/NameError/.test(stderrText)) {
    const match = stderrText.match(/name '([^']+)' is not defined/);
    const sym = match?.[1] ?? '某个变量';
    return {
      headline: `找不到变量或函数名 \`${sym}\``,
      plainExplanation: `Python 执行到这里时，发现 \`${sym}\` 还没定义或拼写不一致。`,
      guidingQuestions: [
        `检查 \`${sym}\` 的大小写拼写（Python 严格区分大小写，且习惯 snake_case 下划线命名）。`,
        '这个变量是不是定义在某个 `if` 分支里，导致当前路径没赋值？',
      ],
      csharpBridge: '类似 C# 编译报错 CS0103（当前上下文中不存在名称），只是 Python 会在运行时才发现。',
    };
  }

  if (/KeyError/.test(stderrText)) {
    return {
      headline: '字典查无此键（KeyError）',
      plainExplanation: '你用 `d["xxx"]` 直接取字典里的值，但这个键名不存在或拼错了。',
      guidingQuestions: [
        '打印一下这个字典实际有哪些键，或者改用更安全的 `d.get("xxx", 默认值)`？',
        'JSON 字段名是不是下划线/驼峰写反了？',
      ],
      csharpBridge: '等价于 C# `Dictionary<string, T>` 直接索引抛 `KeyNotFoundException`，用 `.get()` 就像 `TryGetValue`。',
    };
  }

  if (/TypeError|AttributeError/.test(stderrText)) {
    return {
      headline: '数据类型或方法不匹配（TypeError / AttributeError）',
      plainExplanation: '你对一个值调用了它不支持的操作（比如把 `None` 当成字典或字符串去拼接/索引）。',
      guidingQuestions: [
        '上一步工具返回的结果会不会是 `None` 或 JSON 字符串（需要先 `json.loads()` 解析）？',
        '函数参数个数或关键字参数名是否和签名一致？',
      ],
      csharpBridge: '类似 C# 的 `NullReferenceException` 或调用了错误类型的方法。',
    };
  }

  if (hasChallenge && todoLines.length > 0 && failedAssertions.length > 0) {
    const firstFailed = failedAssertions[0];
    const assertName = String(firstFailed.payload.name ?? '核心断言');
    const detail = String(firstFailed.payload.message ?? firstFailed.payload.detail ?? '');
    return {
      headline: `还有 ${todoLines.length} 处 TODO 挑战待完善（断言 \`${assertName}\` 未过）`,
      plainExplanation: detail
        ? `测试检查点「${assertName}」反馈：${detail}。说明核心防线或业务逻辑还差临门一脚！`
        : `测试检查点「${assertName}」尚未满足预期，这正是本实验最关键的知识点。`,
      guidingQuestions: [
        `先定位第 ${todoLines[0].num} 行附近的 \`# TODO\` 注释，想想它要求你补上什么判断或返回值？`,
        '如果不确定思路，先点击上方「查看分步提示」，尽量别直接切参考解答——自己写通能拿「独立挑战通关」徽章！',
      ],
    };
  }

  if (failedAssertions.length > 0) {
    const names = failedAssertions
      .slice(0, 2)
      .map((a) => String(a.payload.name ?? 'assertion'))
      .join('、');
    return {
      headline: `代码运行完了，但有 ${failedAssertions.length} 项验收断言未通过（${names}）`,
      plainExplanation: '说明程序没有语法崩溃，但产出结果还不符合生产级约束条件。',
      guidingQuestions: [
        '仔细看下方红色失败断言的期望值 vs 实际值，差距出在边界条件、格式还是逻辑顺序？',
        '可以切到「KV Cache X光 / 执行瀑布树 / 状态 Diff」检查每一轮的输入输出变化，定位哪一步偏离了预期。',
      ],
    };
  }

  return {
    headline: '本次运行未能通过验收',
    plainExplanation: '请先查看下方红色错误日志定位出错行号；如果卡住超过 2 分钟，可以先打开「分步提示」或「Diff 对比」找找灵感。',
    guidingQuestions: [
      '最近修改的那 2~3 行代码是否改变了返回值类型或循环退出条件？',
    ],
  };
}
