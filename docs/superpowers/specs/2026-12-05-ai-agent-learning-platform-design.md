# AI Agent 专家养成学习平台（AgentCraft）网站开发与架构设计方案

> **文档状态**：正式定稿 v2（已确认通过 / Approved）  
> **创建日期**：2026-12-05 ｜ **修订日期**：2026-12-06  
> **发布定位**：**面向公网开放**的专业交互式 AI Agent 学习平台  
> **目标受众**：AI 零基础起步的 C# 软件工程师（0 基础小白 → 工程入门 → 生产架构师 → AI Agent 专家）  
> **核心理论主干**：吸收现代 AI Agent 一线工程体系（涵盖《深入理解 AI Agent》思想精华与 2026 年主流公开论文/规范），全部课程正文、案例与实验资产均为 **100% 原创编写 + 规范标注公开出处**，确保公网发布零版权风险  

---

## 1. 产品初衷、目标与边界

### 1.1 初衷与核心价值主张（Intent & Why）
本网站只有一个纯粹的目标：**让一名对 AI 零基础的 C# 软件工程师，真正从 0 开始、一步一步、循序渐进地掌握 AI Agent 的第一性原理与生产级工程能力，最终成长为紧跟当下前沿技术的 AI Agent 专家。**

市面上绝大多数 Agent 学习资料存在三类典型痛点：
1. **坡度断层**：要么停留在“调一句 API 聊天”的浅层玩具，要么上来就抛 KV Cache、RL 算法和复杂架构图，把 0 基础学习者直接劝退；
2. **案例割裂**：每章塞几个毫无关系的碎片 Demo，学完不知道一个真实系统是怎么从 30 行代码一步步演化到生产级架构的；
3. **要么过时、要么悬浮**：框架教程半年就过时，学术论文又离工程落地太远，缺少“底层不变规律 + 当下最新技术雷达”的分层衔接。

本平台通过**“四阶平滑爬坡路径 + 贯穿全站的成长型旗舰案例 + 三阶渐进知识延伸 + 网页零 Key 可编程 X 光沙箱 + 真实生产实验室”**，让学习者既有“零基础也能 10 分钟上手”的成就感，又能稳步攀登到 2026 行业专家水位。

### 1.2 核心目标（Goals）
1. **真正的 0 基础小白 → 专家四阶平滑爬坡**：设计 **4 大能力段（L1 小白破冰 → L2 工程入门 → L3 生产架构 → L4 专家前沿）、7 大阶段（Stage 0 – Stage 6）、31 个核心章节**，绝不跳步、绝不预设任何 AI/Python 前置知识。
2. **逐步扩展发展的案例体系（全站 45 个原创案例）**：
   - **1 条贯穿全站的旗舰成长案例主线「ShopPilot：智能企业技术支持与工单平台」**：从 Stage 0 的 30 行单文件问答脚本（`v0.1`），随着学习推进一路演进至缓存优化版（`v0.2`）、双层记忆与知识库版（`v0.3`）、MCP + 异步事件安全版（`v0.4`）、Coding/通用自愈版（`v0.5`）、科学评测与自进化版（`v0.6`），最终在 Stage 6 成长为对接 C# .NET 9 中台的生产级 Multi-Agent 专家系统（`v1.0`）；
   - **38 个难度递增的配套领域案例**：每阶段按 `★ 直观小例子 → ★★ 常见踩坑复盘 → ★★★ 生产复杂系统剖析` 阶梯排布，保证每次只比上一节多引入一个新维度。
3. **循序渐进的真实动手能力（30 个递进 Lab + 7 个成长型 Capstone = 37 项实战）**：前期在网页里零安装、零 Key 亲手写 Python、改代码、看 X 光轨迹；中后期平滑过渡到标准本地/云端（GitHub Codespaces）生产级 Python 工程与自动化测试验收。
4. **循序渐进又不落伍的三阶知识延伸体系**：每个阶段的「知识延伸扩展舱」都严格按 **🟢 L1 夯实直觉（小白必读）→ 🔵 L2 工程视野（生产进阶）→ 🟣 L3 前沿追踪（2026+ 最新技术）** 分层展开，并配套全站 **`/tech-radar` 技术雷达与季度保鲜机制**，确保底层原理穿越周期、工具生态永不落后。
5. **公网合规与知识成熟度透明**：全部课程文本、图表、案例与 Fixture **100% 原创编写**，引用公开论文/规范标注出处；所有技术点强制标注 `稳态生产规范` vs `前沿研究探索` 成熟度徽章。

### 1.3 非目标（Non-Goals，一期明确不做）
1. **不做重商业化 SaaS 模块**：不包含支付、会员订阅、课程售卖、营销漏斗、社区发帖评论、视频点播 CDN 或复杂多租户企业后台。
2. **不运维公网高危多租户任意代码容器集群**：一期不在公网服务端执行任意第三方提交的 Python/Docker 代码，避免高昂算力成本与沙箱逃逸安全风险。
3. **不强行把全部实战代码重写为 C#/.NET**：实战代码沿用行业主流 Python 生态；C#/.NET 以“思维对照映射”和“企业级混合集成扩展”形式服务 C# 学习者。

### 1.4 反目标（Anti-Goals，技术上跑通也算失败的红线）
1. **前两章就把 0 基础小白吓跑**：如果在 Stage 0 就堆砌未铺垫的底层数学/推理引擎术语，或让学习者前 10 分钟跑不通第一个真实可改代码的实验，即视为失败。
2. **沦为静态博客/割裂 Demo 合集**：如果案例之间没有渐进演化脉络、知识延伸没有难度分层、或者网页里看不到 Agent 内部运行态 X 光透视，即视为失败。
3. **知识陈旧或盲目追风**：如果课程仍停留在过时的旧范式（如纯手拼文本 Prompt、过时框架胶水），或把未经验证的预印本吹成生产铁律，即视为失败。

---

## 2. 架构方案对比与最终选型

在明确“面向公网开放 + C# 零基础小白到专家 + 沿用主流 Python 实战代码 + 循序渐进动手实践”后，对比了 3 种可行建站架构：

| 维度 | 方案 1（已选定 · 架构决策）：Next.js 交互学习台 + Pyodide 浏览器沙箱 + `uv`/Codespaces 生产实验室 | 方案 2：Next.js + 公网 FastAPI/Docker 容器池沙箱 | 方案 3：纯静态文档站（VitePress/Docusaurus）+ 离线 GitHub 仓库 |
| :--- | :--- | :--- | :--- |
| **动手体验** | **三层分级**：零 Key 只读回放 + 网页内真实 Python（Pyodide WASM + 内置确定性模拟器/BYOK，覆盖 ~60% 核心实验）+ 本地 `uv`/Codespaces 重型工程（~40%，通过确定性 CLI 收据同步网页进度） | 轻重型实验全部在网页内调用云端容器运行，一站式体验最完整 | 仅静态文字阅读，全部动手必须切本地命令行，无运行态可视化 |
| **公网成本与运维** | **极低**：纯轻量 Web 应用，无云端任意代码执行算力成本；完美适配 Vercel / 轻量容器公网部署 | **高**：持续容器算力费用、公网防滥用/防挖矿、镜像冷启动与沙箱隔离运维成本高 | 极低 |
| **公网安全性** | **高**：Python 在用户浏览器 Web Worker 本地沙箱运行；重型代码在用户自己机器或隔离 Codespaces 运行；公网模型代理锁定主流厂商白名单 | 需严防容器逃逸、资源耗尽与 SSRF 滥用 | 高 |
| **演进弹性** | 通过统一 `LabExecutionRunner` 接口抽象，未来如有容器预算可零改造接入后端 Docker Runner | 架构从一开始即重型耦合 | 后续补交互实验台需推倒重写 |

> **工程决策标记**：选定 **方案 1** 作为公网架构主干，并预留可插拔 `LabExecutionRunner` 接口；公网版重型实验室统一通过 `agent-lab verify` 离线收据导入进度，本地自托管开发模式额外支持可选的 `127.0.0.1` 伴生桥接。

---

## 3. 核心教学法与产品体验设计

### 3.1 四阶平滑难度爬坡机制（0 基础 → 专家）

| 能力段 | 覆盖阶段 | 定位与心态 | 本阶段学习者达成标志 |
| :--- | :--- | :--- | :--- |
| **L1 小白破冰期** | `Stage 0` + `Stage 1 (前两章)` | **完全零 AI/Python 门槛**：先建立生活类比与 C# 对照直觉，再跑通 30 行代码，彻底破除大模型神秘感 | 能无框架手写会调工具的 ReAct 小 Agent，看懂 Token、消息骨架与缓存计费 |
| **L2 工程入门期** | `Stage 1 (后三章)` + `Stage 2` + `Stage 3` | **让 Agent 稳定干活**：掌握上下文管理、记忆/RAG、MCP 工具与异步安全防线 | 能独立构建接入真实业务 API/知识库、防提示注入、抗长对话遗忘的企业级应用 Agent |
| **L3 生产架构期** | `Stage 4` + `Stage 5` | **从能跑到 99.9% 可靠**：掌握通用 Coding 内核、四层容错熔断、沙盒安全、统计学评估与受控进化 | 能主导生产级 Agent 系统架构、搭建科学评测流水线并用数据指导模型选型与持续迭代 |
| **L4 专家前沿期** | `Stage 6` | **系统级专家与前沿视野**：掌握多 Agent 分布式协作、实时多模态、后训练数据/RL 闭环与 .NET 企业融合 | 具备独立架构复杂多 Agent 平台、评估并引入 2026+ 前沿技术的行业专家能力 |

### 3.2 旗舰成长案例主线「ShopPilot」的 7 步演进图

为了让案例真正“**逐步扩展发展**”而非碎片拼盘，全站以贴近 C# 工程师日常业务的 **ShopPilot（企业技术支持与订单运维 Agent）** 作为主线，每阶段在前一版本代码基础上增量演进，直观看见每一个新概念是被什么真实业务痛点逼出来的：

```mermaid
flowchart LR
    V0["Stage 0 · v0.1<br/>30行单轮问答 → 首个ReAct查单Agent"] --> V1["Stage 1 · v0.2<br/>长对话变贵变傻 → 前缀缓存+状态栏+Skills+压缩"]
    V1 --> V2["Stage 2 · v0.3<br/>跨周失忆漏政策 → JSON Cards+User as Code+混合RAG"]
    V2 --> V3["Stage 3 · v0.4<br/>对接真实ERP怕误操作 → MCP+Sidecar隔离+两段确认+异步事件"]
    V3 --> V4["Stage 4 · v0.5<br/>开放运维与报表需求 → 7工具内核+Docker沙盒+四层熔断+SQL直出"]
    V4 --> V5["Stage 5 · v0.6<br/>靠感觉改Prompt越改越差 → OTel追踪+配对统计评测+离线双循环进化"]
    V5 --> V6["Stage 6 · v1.0 专家版<br/>高并发复杂协作 → 多Agent隔离+A2A对接.NET 9+实时语音+后训练闭环"]
```

### 3.3 三阶渐进式知识延伸体系 + 技术保鲜机制
为了做到**“延伸循序渐进，又不落后当前技术”**，每个阶段的「知识延伸扩展舱」不再是一堆无序链接，而是强制分为 **三层阶梯（学习者按当前精力逐层解锁）**：
* **🟢 L1 夯实直觉层（小白必读 · 5 分钟）**：用日常比喻 + C# 工程师熟悉的概念讲透本质 + 常见新手误区 FAQ（零高深术语压迫感）。
* **🔵 L2 工程视野层（进阶实战 · 15 分钟）**：主流框架/方案横向选型矩阵、底层算法/协议工作机制剖析、C#/.NET 生态对照与互操作指南、一线架构师权衡自测题。
* **🟣 L3 前沿追踪层（专家选读 · 紧跟 2026+ 最新技术）**：最新行业协议（MCP 2026、A2A、A2UI/AG-UI、OTel GenAI）、最新前沿论文 3 分钟精读、开源生态新星对比，全部标注 `稳态生产规范` vs `前沿研究探索` 徽章与 `lastReviewedAt` 评审日期。

**保持永不落伍的内容架构设计（Evergreen + Tech Radar 分离）**：
* 章节主干只锚定**穿越模型周期的第一性原理**（Evergreen Core）；
* 所有易变的模型排行榜、SDK 写法、协议版本与前沿论文均抽离为结构化 YAML 卡片，汇总至全站独立的 **`/tech-radar`「2026+ AI Agent 前沿技术雷达」**（按 `Adopt 生产采用 / Trial 推荐试用 / Assess 前沿评估 / Hold 谨慎规避` 四环呈现），支持低成本季度刷新，绝不让教程半年后变成古董。

### 3.4 C# 软件工程师专属心智桥梁（Cognitive Bridge）
1. **Stage 0 零门槛无痛转场**：专门为 C# 工程师设计的 Python 极速对照课（只学写 Agent 高频用到的 20% 语法，左右分栏展示 C# ↔ Python 等价写法）。
2. **随文折叠式「C# 工程对照卡」**：在全站关键节点自动关联 C# 既有肌肉记忆：
   - `Agent Harness` ↔ ASP.NET Core `Middleware Pipeline` + `Polly` 弹性策略 + `FluentValidation`
   - `Tool / MCP Schema` ↔ `Interface` + `DataAnnotations` / OpenAPI 契约
   - `asyncio` / 流式 Token ↔ `async/await` + `IAsyncEnumerable<T>`
   - `Immutable Trajectory` / `User as Code WAL` ↔ Event Sourcing / CQRS 不可变事件流
   - `cancel_subagent` 级联终止 ↔ `CancellationTokenSource` 链接取消树
   - `Agent Eval + Deterministic Verifier` ↔ `xUnit` 集成测试 + 属性测试
   - `Multi-Agent Message Bus / Isolation` ↔ `System.Threading.Channels` / Actor 模型（Orleans / Akka.NET）
3. **Stage 6 .NET 9 企业集成实战**：提供 C# / .NET 9（`Minimal API` + `HttpClient` + 官方 MCP C# SDK / A2A JSON-RPC）与 Python Agent 微服务安全协同的可运行参考工程。

### 3.5 五模块标准化章节模板（构建期 Schema 强制校验）
内容管线（Velite + Zod）在构建期强制每章包含 5 个标准模块：
1. **① 由浅入深原理与 C# 映射（Concept & Mental Model）**：先给 1 分钟直觉类比 → 再讲核心机制与图示 → 附 C# 思维对照卡与成熟度徽章。
2. **② 逐步演化案例区（Progressive Cases）**：明确标注 `[ShopPilot 演进]` 与 `[配套阶梯案例 ★/★★/★★★]`，统一采用 `业务痛点 → 初版踩坑 → 根因剖析 → 演进方案` 四段式。
3. **③ 阶梯动手实验室（Hands-on Lab）**：严格分三步——`Step 1 跑通与观察（0 门槛）` → `Step 2 亲手触发/修复核心逻辑（带提示与自动化断言）` → `Step 3 进阶优化挑战（选做加分）`。
4. **④ 三阶知识延伸舱（L1 直觉 / L2 工程 / L3 2026+ 前沿）**：含架构师场景权衡题与技术雷达关联卡片。
5. **⑤ 阶段通关验收（Mastery Gate）**：Lab 自动化断言通过 + 概念/权衡小测通关 → 点亮技能树与 7 维个人能力雷达图。

### 3.6 交互式工作台与「Agent X 光透视仪」

```text
+--------------------+-------------------------------------+-------------------------------------+
| [左侧：学习地图]    | [中栏：交互式课程内容]               | [右栏：Live Lab & Agent X 光透视仪]  |
|                    |                                     |                                     |
| L1 小白破冰        |  # Ch 1.2 KV Cache 架构经济性       | [编辑代码 | X光透视 | 自动化评测]    |
|  Stage 0 零基础 ✓  |  [稳态生产规范] [L1→L2 过渡]        |                                     |
|  Stage 1 上下文 ●  |  > [C# 映射] 类似 CDN/输出缓存键    |  # lab_01_02_kv_cache.py            |
|   ├ 1.1 消息骨架 ✓ |  > [ShopPilot v0.2 演进点]          |  def build_messages(state):         |
|   ├ 1.2 KV Cache ● |                                     |      ...                            |
| L2 工程入门        |  [正文 + 直觉图解 + Mermaid]        |  [▶ 运行(零Key模拟)] [⚡ 真实模型]   |
|  Stage 2 记忆/RAG  |                                     |  [⏮ 只读轨迹回放]                   |
|  Stage 3 工具/MCP  |  [Tab: 原理 | 案例(★~★★★)         |  ---------------------------------- |
| L3 生产架构        |       | 延伸(L1直觉/L2工程/L3前沿)] |  [X 光透视仪 - 4 个同步视图]         |
|  Stage 4 Coding    |                                     |   1. 上下文与前缀缓存命中着色图      |
|  Stage 5 评估/进化 |                                     |   2. 执行 Trace 瀑布树(Token/ms)    |
| L4 专家前沿        |                                     |   3. 状态栏 / 记忆 / VFS 变更 Diff  |
|  Stage 6 多Agent   |                                     |   4. 自动化断言 Pass/Fail 面板       |
| 📡 2026+ 技术雷达  |                                     |                                     |
+--------------------+-------------------------------------+-------------------------------------+
```

**5 大通用交互式 X 光可视化引擎**：
1. **Context & KV Cache Prefix Inspector**：按 Token 段着色并逐轮比对最长公共静态前缀，直观展示缓存命中率与成本变化。
2. **ReAct & Loop Execution Waterfall**：以 OpenTelemetry Span 树单步回放 `Reasoning → Tool Call → Sidecar Check → Tool Result → Compression`。
3. **Memory & VFS State Diff Viewer**：左右分屏展示每轮交互前后记忆卡片、WAL 事实流、混合检索 Top-K 得分或 VFS 文件 Diff。
4. **Eval & Statistical Significance Sandbox**：内置 `Pass@k` vs `Pass^k` 滑块、配对 McNemar 检验计算器、多重比较假阳性模拟器与预算—能力曲线。
5. **Multi-Agent Topology & Control Plane Visualizer**：动态演示线程共享 vs 进程隔离、消息信封流转、Git Worktree 并发分支与 `SIGTERM → SIGKILL` 级联取消。

---

## 4. 从 0 基础小白到专家：7 阶段全景课程、演化案例、实战与三阶延伸

全站精确覆盖：**4 大能力段、7 阶段、31 章、45 个原创渐进案例（含 ShopPilot v0.1 → v1.0 全程演进）、30 个递进 Lab、7 个阶段 Capstone（共 37 项动手实践）、7 大三阶知识延伸扩展舱**。

> **执行与环境分级徽章**：
> - `[T1 交互模拟]`：纯前端零门槛交互模拟（零安装、零 API Key）
> - `[T2 网页 Python]`：浏览器 Pyodide Web Worker 直跑真实 Python（**默认零 Key 确定性模拟后端可编辑、可跑断言**；一键切 BYOK 真实模型）
> - `[T3 本地/Codespaces]`：`uv` Python 生产工程（`agent-lab verify` **100% 离线确定性验收**并签发 JSON 收据；`--live` 跑真环境；特殊依赖显式标注环境徽章）

---

### 【L1 小白破冰期】Stage 0：零基础启蒙与第一个 Agent（彻底打破黑盒）
* **统计**：4 章 ｜ 5 案例 ｜ 4 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：从完全不懂 AI/Python 起步，用 C# 工程师听得懂的语言建立大模型直觉，30 分钟内零环境写出人生第一个会调用工具的 ReAct Agent。
* **核心章节（极缓起步）**：
  * `Ch 0.1` 零基础初识 AI Agent（大模型到底在做什么？Token/上下文窗口/Temperature 5 分钟直觉；AI Agent 和普通 C# 程序有何本质区别）
  * `Ch 0.2` C# 工程师无痛入门 Python（只学写 Agent 必用的 20% Python：类型标注、Pydantic ↔ Record、`asyncio` ↔ `Task`/`IAsyncEnumerable`、`uv` ↔ `dotnet CLI`、`pytest` ↔ `xUnit`）
  * `Ch 0.3` 亲手造出你的第一个 Agent（为什么纯聊天不够？Function Calling 原理与 30 行原生代码手写极简 ReAct 循环）
  * `Ch 0.4` 从玩具 Demo 到工程系统（初识 `Agent = Model + Harness`、五层工程全景地图、何时该用普通代码/确定性工作流而非 Agent）
* **逐步扩展的原创案例库（5 例）**：
  1. `★ [ShopPilot v0.1a]` 纯问答客服为什么会编造订单号（直观理解幻觉与“缺少外部观察与手脚”）；
  2. `★ [ShopPilot v0.1b]` 给 ShopPilot 装上 `get_order_status()` 与 `calc_refund()` 两个函数，完成从 Chatbot 到 ReAct Agent 的跨越；
  3. `★★ [阶梯案例]` 上下文四维消融小实验（依次拿掉工具定义 / 工具结果 / 思考记录 / 历史消息，亲眼看 Agent 如何分别变傻或陷入死循环）；
  4. `★★ [阶梯案例]` 同一笔售后退款需求：纯 C# 规则引擎 vs 固定工作流 vs 自主 Agent 三种实现对比；
  5. `★★★ [全景启蒙]` 一线通用 Agent 如何通过扩展“观察空间 + 动作空间”（搜索 + 代码 + 浏览器）放大模型能力，以及三侧基础护栏概念。
* **循序渐进动手实践**：
  * `Lab 0.1 [T1]` 零代码交互初体验：Token 分词器与 Temperature / 上下文窗口直观模拟器（亲手看中文/代码如何切 Token 与算费）
  * `Lab 0.2 [T2]` C# → Python 极速热身：用 25 行带类型标注的原生 Python 调通首个对话与流式输出（附 C# `HttpClient` 对照）
  * `Lab 0.3 [T2]` 零框架手写 30 行 ReAct 循环（让 `ShopPilot v0.1` 自主查订单并计算退款金额）
  * `Lab 0.4 [T2]` 动手做 4 组上下文消融破坏实验，在 X 光视图里诊断“工具返回缺失导致死循环”
  * `Capstone 0 [T2]` **ShopPilot v0.1 三态选型实战**：分别用单次调用、确定性工作流、自主 ReAct Agent 实现工单分流，并输出适用边界清单。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：为什么大模型“很聪明却不会数自己写了几个字”（Token 与注意力 5 分钟漫画式直觉）；新手常见 8 大误区 FAQ；
  * `🔵 L2 工程`：2026 主流开源（DeepSeek/Qwen/Kimi）与闭源（Claude/GPT/Gemini）模型特性与选型速查；C# 工程师如何建立“概率软件测试观”；
  * `🟣 L3 前沿`：《The Bitter Lesson》与“模型-Harness 共演进飞轮”导读；公开前沿护栏技术（Constitutional Classifiers 双级筛查与误拒绝率平衡）。

---

### 【L1→L2 过渡期】Stage 1：上下文工程与提示系统（让 Agent 又稳又省钱）
* **统计**：5 章 ｜ 7 案例 ｜ 5 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：顺着 `ShopPilot v0.1` 对话变长后“变慢、变贵、变傻”的真实痛点，自然引入 Prefill/Decode、KV Cache、结构化 Prompt、动态 Skills、代码状态栏与上下文压缩隔离。
* **核心章节**：
  * `Ch 1.1` 标准 API 消息骨架与思考链机制（区分思考 Reasoning vs 推理 Inference；为什么严禁手拼 `"USER:/ASSISTANT:"`；长程任务历史思考链回传演进）
  * `Ch 1.2` 从慢和贵切入 KV Cache / Prompt Cache（Prefill vs Decode 物理直觉、静态前缀不可变铁律、缓存边界物理切分、动态后置与冻结替换）
  * `Ch 1.3` 生产级提示工程、渐进式工具披露与提示注入初防（流程层次与工具描述消融实证、XML 来源隔离）
  * `Ch 1.4` Agent Skills 三层动态提示词与代码维护状态栏（解决“注意力不擅长计数与汇总”的 Context Distillation 技巧）
  * `Ch 1.5` 对抗上下文腐化（Context Rot）：五层压缩管道与子 Agent 上下文隔离
* **逐步扩展的原创案例库（7 例）**：
  1. `★ [ShopPilot v0.2a]` 开发者在系统提示词开头拼了 `当前时间: datetime.now()`，导致跨轮缓存命中率从 90% 跌到 0%、API 账单暴涨 8 倍；
  2. `★ [阶梯案例]` 手工拼接纯文本历史导致多步思考混乱与角色越权复盘；
  3. `★★ [ShopPilot v0.2b]` 客服工单超 20 轮后 AI 忘记已联系过客户几次（注意力计数失灵），加入代码维护 `<agent_status>` 状态栏后准确率飙升、思考 Token 砍掉 80%；
  4. `★★ [ShopPilot v0.2c]` 随着退换货/发票/VIP 政策增加，把所有 SOP 塞进系统提示词撑爆窗口 → 改造成三层渐进式 `SKILL.md` 按需路由；
  5. `★★ [阶梯案例]` 打乱提示词流程层次与删除工具描述后的任务成功率骤降消融实测；
  6. `★★★ [ShopPilot v0.2d]` 连续排查 140K 字符长日志触发 Context Rot，对比截断/滑动窗口/通用摘要/上下文感知五层压缩（Token 省 70%+）；
  7. `★★★ [安全进阶]` 生产 Coding Agent 物理切分系统提示避免 $2^N$ 缓存键爆炸 + 第三方 Skill 隐蔽提示注入复现与隔离。
* **循序渐进动手实践**：
  * `Lab 1.1 [T1+T2]` KV Cache 命中率诊所：在 Prefix Inspector 中逐一修复 `ShopPilot` 的 4 处缓存杀手，将跨轮缓存复用率拉升至 > 90%
  * `Lab 1.2 [T2]` 用代码维护 `<agent_status>` 状态栏，对比“持久追加”与“每轮替换”在短/长对话中的缓存权衡
  * `Lab 1.3 [T2]` 实现三层渐进式 `SKILL.md` 动态加载器（编写带正反例的路由描述防误触发）
  * `Lab 1.4 [T2]` 实现五层上下文压缩管道 + 连续 3 次失败熔断器，验证关键约束零丢失
  * `Lab 1.5 [T2]` 子 Agent 上下文隔离改造（把海量原始日志搜索关进子 Agent，只带回 300 Token 结论）
  * `Capstone 1 [T2]` **ShopPilot v0.2（高缓存省钱稳定版）**：支持 25+ 轮长程售后排查，跨轮前缀缓存命中率 > 85%，具备动态 Skills、状态栏与防注入来源标记。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：图解 Prefill（一次读完考卷）与 Decode（一个字一个字写答案）为什么耗时与计费完全不同；
  * `🔵 L2 工程`：vLLM PagedAttention 与 SGLang RadixAttention 前缀树缓存原理；OpenAI `tool_search` / Anthropic `tool_reference` 原生渐进披露对比；为什么“文档化工程”是 AI 原生团队地基；
  * `🟣 L3 前沿`：2026 前沿论文导读——可编辑与可组合 KV Cache（Prefill 笔记与 RoPE 重定位，`前沿研究`）；最新推理引擎上下文缓存 API 演进对比。

---

### 【L2 工程入门期】Stage 2：长期记忆与企业级知识库（让 Agent 记住历史与业务知识）
* **统计**：5 章 ｜ 7 案例 ｜ 5 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：解决 `ShopPilot` “关掉窗口就失忆”和“不懂公司千页售后手册”两大痛点，从最简单的文本笔记一路进化到可执行记忆、现代混合 RAG、结构化知识治理与双层记忆架构。
* **核心章节**：
  * `Ch 2.1` 用户记忆三层次（基础回忆 → 多会话消歧 → 主动服务）与四代存储演进（文本笔记 → `Advanced JSON Cards`）
  * `Ch 2.2` 可执行记忆 `User as Code`（只增事实日志 WAL + Pydantic 周期重构 + 确定性规则校验预警）
  * `Ch 2.3` 现代混合 RAG 全链路（结构感知分块、稠密+BM25 稀疏检索、RRF + Cross-Encoder 重排、索引期 Contextual Retrieval）
  * `Ch 2.4` 超越扁平文本：RAPTOR、GraphRAG、文件系统知识范式（虚拟 URI + 双向 Wiki 链接）与 Git PR 三层知识治理
  * `Ch 2.5` 双层记忆架构（常驻结构化画像 + 按需上下文感知 RAG）与本地小模型隐私脱敏
* **逐步扩展的原创案例库（7 例）**：
  1. `★ [ShopPilot v0.3a]` 纯文本笔记记录“用户买过两台设备 + 退过一次单”，下周再问时严重张冠李戴 → 升级 `Advanced JSON Cards` 实现精准实体消歧；
  2. `★ [阶梯案例]` 差旅/售后主动关联数月前记录的保修期/证件到期日（展示第三层“主动服务”的价值）；
  3. `★★ [ShopPilot v0.3b]` 用 `User as Code`（WAL + Pydantic 校验）100% 确定性计算会员年度累计退款额与 VIP 折扣冲突，彻底告别 LLM 心算翻车；
  4. `★★ [ShopPilot v0.3c]` 阶梯满减与特殊品退货手册被扁平分块切碎导致 RAG 漏召回，引入索引期 Contextual Retrieval 后召回率大幅跃升；
  5. `★★ [阶梯案例]` 开源记忆框架从“写入时 LLM 覆盖删除”演进到“ADD-only 仅追加 + 混合检索”（参考公开 Mem0 架构演进）；
  6. `★★★ [安全进阶]` 企业多租户知识库将 RBAC/租户过滤下推至检索层，防越权片段进入上下文被套话；
  7. `★★★ [治理进阶]` 用 Git PR（证据/知识/索引三层分离）+ 异源双 Agent 互审治理企业知识库，防止摘要代际失真。
* **循序渐进动手实践**：
  * `Lab 2.1 [T2]` Simple Notes vs Advanced JSON Cards 12 组多会话实体消歧对比实测
  * `Lab 2.2 [T2]` 基于 SQLite WAL + Pydantic 手写 `User as Code` 可执行会员与额度记忆引擎
  * `Lab 2.3 [T2/T3]` 从零实现混合检索（BM25 + Dense + RRF）叠加 Contextual Retrieval，量化评测 Recall@5 / MRR / nDCG
  * `Lab 2.4 [T3][需本地 Ollama 或云端替代]` 构建本地小模型 PII 脱敏中间件（对比正则粗滤 + 本地 LLM 精析；离线单测自带确定性 Stub）
  * `Lab 2.5 [T3]` 搭建三层分离的 Markdown 知识库，实现双向 Wiki 链接校验 + 异源 Proposer-Reviewer PR 审查脚本
  * `Capstone 2 [T3]` **ShopPilot v0.3（懂记忆的企业知识助手）**：整合常驻客户卡片、`User as Code` 额度预警、上下文感知混合 RAG、租户隔离与 PII 脱敏。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：Embedding 向量与余弦相似度 5 分钟可视化直觉；为什么“只靠向量检索搜订单号/型号总是翻车”（BM25 稀疏检索的不可替代性）；
  * `🔵 L2 工程`：向量索引算法（HNSW vs ANNOY vs IVF-PQ）；GraphRAG 三元组语义丢失边界与互补方案；主流记忆框架（Mem0 / Zep / Memobase / 文件系统范式）横评；C# Event Sourcing/CQRS 与 Agent WAL 同构解析；
  * `🟣 L3 前沿`：2026 Agentic RAG 多轮自主检索范式；参数化/多模态记忆研究前沿（`前沿研究`）与深度知识发现管线。

---

### 【L2 工程入门期】Stage 3：工具生态、MCP 协议与异步事件驱动架构（安全连接真实世界）
* **统计**：4 章 ｜ 6 案例 ｜ 4 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：让 `ShopPilot` 安全接入真实业务系统（ERP/工单/邮件/物流），精通 ACI 工具防呆、MCP 标准化协议、Sidecar 独立安全门控以及现实世界的异步事件驱动架构。
* **核心章节**：
  * `Ch 3.1` 五类工具分类、ACI 防呆原则与参数传递保真性底线（专用工具 vs `Skill + 通用执行器` 三维决策）
  * `Ch 3.2` MCP 协议全栈开发、按需发现与安全治理（Tools/Resources/Prompts、stdio/Streamable HTTP、破解上下文膨胀与四大安全攻击）
  * `Ch 3.3` 执行工具纵深防御（Sidecar 独立输入隔离、异家族 Proposer-Reviewer、沙盒谱系 `venv ≠ sandbox`、幂等键与两段式预检-确认）
  * `Ch 3.4` 事件驱动的异步 Agent 架构（破解同步训练 vs 异步现实矛盾；取消/队列/并行三路由、安全点与占位符 `tool_result` 修复）
* **逐步扩展的原创案例库（6 例）**：
  1. `★ [ShopPilot v0.4a]` 工具层悄悄把中文标点转为英文标点（静默转换），导致修改模板陷入无限死循环的防呆重构；
  2. `★★ [ShopPilot v0.4b]` 接入 5 个业务 MCP Server 瞬间吃掉 50K+ Token → 用目录索引与按需工具发现把开销砍掉近半；
  3. `★★ [安全案例]` MCP 工具描述投毒与同名工具遮蔽（Tool Shadowing）攻击演示与接入审计规范；
  4. `★★ [ShopPilot v0.4c]` 退款执行加装“预检返回确认码 → 二次确认”两段式防重放 + Sidecar 独立审查（只看结构化参数拦住绕过主模型的提示注入）；
  5. `★★★ [ShopPilot v0.4d]` 异步物流回调与人工客服审批中途到达时，如何用取消/队列/并行路由器 + 占位符 `tool_result` 平滑处理而不破坏同步模型格式；
  6. `★★★ [跨生态案例]` 某 .NET 企业如何在不重写现有 ASP.NET Core 订单系统的前提下，用官方 MCP C# SDK 暴露安全工具给 Python Agent。
* **循序渐进动手实践**：
  * `Lab 3.1 [T2]` ACI 工具设计诊所：重构 5 个反模式工具（消除静默截断、参数失真与模糊报错，通过 10 组畸形边界断言）
  * `Lab 3.2 [T3]` 基于官方 Python MCP SDK 开发企业级 MCP Server（游标分页、显式截断、最小权限）及按需工具发现 Client
  * `Lab 3.3 [T2/T3]` 实现并发 Sidecar 安全门控（严格结构化输入隔离 + 拒绝熔断器），在 10 条红队提示注入用例中实现 100% 拦截
  * `Lab 3.4 [T3]` 基于 `asyncio` 构建事件驱动异步 Agent（三策略路由 + 状态栏队列编号 + 打断占位符 `tool_result` 修复）
  * `Capstone 3 [T3]` **ShopPilot v0.4（异步安全业务版）**：接入自定义订单/工单 MCP Server、Sidecar 安全门控、两段式退款确认、外部事件回调与 HITL 超时降级。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：把 MCP 理解成“AI 世界的 USB-C 接口”——为什么过去每个框架写一套工具插件行不通了；
  * `🔵 L2 工程`：MCP 2026 Streamable HTTP 传输层与零信任企业网关设计；代码编排工具链降本两个数量级原理；C#/.NET 官方 MCP SDK 互操作实战指南；
  * `🟣 L3 前沿`：连续时间异步 Agent（Continuous-Time Agent 边等待边思考，`前沿研究`）；大规模动态工具发现（Tool Search / 两层语义路由）前沿进展。

---

### 【L3 生产架构期】Stage 4：Coding Agent、通用内核与生产级 Harness 工程（从能跑到 99.9% 可靠）
* **统计**：4 章 ｜ 7 案例 ｜ 4 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：把视野从垂直客服升级为“**Coding Agent + 文件系统**”通用内核，吃透生产级四层故障恢复、安全纵深防线，并将“代码作为元能力”落地到运维分析、动态 UI 与数据安全边界。
* **核心章节**：
  * `Ch 4.1` 极简七工具与文件系统通用内核（Bash/Code/Read/Write/Edit/Glob/Grep；搜索路线权衡与 `old_str→new_str` 编辑细节）
  * `Ch 4.2` 生产级四层故障分类、检测、恢复与熔断体系（API/工具/上下文/控制流；空闲看门狗、分级重试、防死亡螺旋、压缩 3 次熔断）
  * `Ch 4.3` Coding Agent 完整安全防线与委托方忠诚（致命四要素、默认断网+白名单出口代理、Shell AST 语义解析、委托方忠诚守则）
  * `Ch 4.4` 代码作为元能力的六大高阶玩法（SymPy 精确求解、服务端真值校验、多媒体视觉闭环、系统适配器、生成式 UI / A2UI / SQL Artifact / 数据层信任下沉、代码自举）
* **逐步扩展的原创案例库（7 例）**：
  1. `★ [ShopPilot v0.5a]` 面对非标大额退单与临时运维排查，传统固定 API 捉襟见肘 → 赋予 7 个核心文件/代码工具，让 Agent 自主写脚本分析日志并跑测试验证；
  2. `★★ [故障复盘]` 产线上下文压缩连续失败引发单会话数千次无效重试风暴 → 用“连续失败 3 次熔断 + 错误路径禁用 LLM 钩子”根治死亡螺旋；
  3. `★★ [ShopPilot v0.5b]` 绝不相信模型自报的订单金额：退款守门层由确定性服务端代码直查数据库真值与服务端时钟；
  4. `★★ [安全对抗]` `find -exec` 与 `curl -o` 轻松绕过 Shell 正则黑名单 → 用 Shell AST 语义解析 + 默认断网 Docker 沙盒彻底封堵；
  5. `★★★ [ShopPilot v0.5c]` 运营需要 10 万行售后复盘报表与交互图表 → 采用 SQL Artifact 绕过 LLM 上下文直出前端，并用 A2UI 声明式组件安全渲染；
  6. `★★★ [安全架构]` AI 动态生成业务小工具时把权限校验下沉至数据对象访问层，确保即便生成代码有 Bug 也无法越权读他人数据；
  7. `★★★ [方法论对比]` 复杂排班/运筹约束下对比纯 LLM 推理 vs Python/SymPy 工具求解，直观呈现“模型能力与脚手架此消彼长”。
* **循序渐进动手实践**：
  * `Lab 4.1 [T3]` 从零手写极简 7 工具 Coding Agent（行号读取、头尾截断、持久终端、写入自动触发 Linter/pytest，在隔离 Git 练习库自主修 Bug）
  * `Lab 4.2 [T2/T3]` 混沌故障注入测试台：向 Agent 注入 429 限流、流式卡死、畸形参数、工具死循环与上下文溢出，逐一实现四层恢复与空闲看门狗
  * `Lab 4.3 [T3][需本地 Docker]` 安全执行沙盒与 Shell AST 语义解析器（离线通过 20 条绕过攻击单测；本地运行默认断网 + 白名单出口 Docker 沙盒）
  * `Lab 4.4 [T3]` “代码作为元能力”实战：给 `ShopPilot` 增加 SQL Artifact 大表直出可视化与 A2UI 安全声明式卡片渲染
  * `Capstone 4 [T3][需本地 Docker]` **ShopPilot v0.5（生产级通用自愈与分析版）**：完整整合 7 工具内核、缓存切分、状态栏、五层压缩、四层容错熔断、SQL Artifact 与安全沙盒。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：为什么“会写代码+能操作文件”的 Agent 可以演化成几乎所有开放任务的通用内核？为什么 `venv` 根本不是安全沙盒？
  * `🔵 L2 工程`：沙盒隔离谱系对比（进程 / chroot / Docker / gVisor / Firecracker microVM）；接入 LSP（Language Server Protocol）做精准代码符号导航；.NET Polly 断路器/看门狗/Saga 补偿与 Agent Harness 精确对应；
  * `🟣 L3 前沿`：2026 生成式界面双协议全景（A2UI 声明式组件规范 vs AG-UI 实时事件传输协议）；OpenClaw/Claude Code 类开源项目源码级架构演进追踪。

---

### 【L3 生产架构期】Stage 5：科学评估体系、可观测性与持续进化闭环（用数据驱动越用越强）
* **统计**：4 章 ｜ 6 案例 ｜ 4 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：告别“改完 Prompt 肉眼看 3 个例子就上线”的炼金术，建立统计学严谨的 Model + Harness 评测体系、OpenTelemetry 全链路可观测性，以及严守可信根不可自改的离线双循环持续进化闭环。
* **核心章节**：
  * `Ch 5.1` Model + Harness 评估科学（消融实验 vs 模型替换实验、多级沙盒环境、双控用户模拟器、防数据泄漏设计）
  * `Ch 5.2` 指标体系、Rubric 与统计学纪律（`Pass@k`/`Pass^k`/`Best@k`、Cohen's κ Judge 校准、去位置/长度/同源偏差、配对 McNemar 检验与多重比较陷阱）
  * `Ch 5.3` OpenTelemetry 可观测性与生产内部评估五件套（消融总开关、多臂 AB、双层特性开关、提示词敏感性 CI、失败轨迹回流活评估集）
  * `Ch 5.4` 双循环受控持续进化（在线执行 vs 离线进化、三层轨迹验证、四类更新载体选型、高频轨迹编译加速、睡眠学习、三道不可自改安全底线）
* **逐步扩展的原创案例库（6 例）**：
  1. `★ [ShopPilot v0.6a]` 团队换了新版 Prompt 后肉眼感觉“变好了”，一跑 50 题配对 McNemar 检验却发现提升完全落入随机噪声区间（识破假提升）；
  2. `★★ [ShopPilot v0.6b]` 同时开启“稳定静态前缀”和“积极历史压缩”，结果总省费仅 30% 而非两者之和（揭示压缩破坏部分复用前缀的非线性叠加，必须联合实测）；
  3. `★★ [调优示范]` 三轮单变量对照调优案例：先排除评测环境自身 Bug → 再换结构化观察接口把成功率拉满 → 再裁剪无语义节点把 Token 减半；
  4. `★★ [反直觉实证]` 混合记忆架构在综合评测上反逊于单一优化方案，同时零容忍幻觉 Veto 拦下致命误判的复盘；
  5. `★★★ [选型案例]` 预算—能力曲线反转（短预算模型领先不能外推长程任务）与不同模型家族在相同中性 Harness 下的默认行动阈值差异；
  6. `★★★ [ShopPilot v0.6c]` 受控双循环自进化闭环：从线上差评轨迹做三层诊断 → 生成最小 diff Prompt/Skill 补丁 → 留出集回归验证通过才灰度发布（严禁修改验证器可信根）。
* **循序渐进动手实践**：
  * `Lab 5.1 [T1+T2]` 评估统计学交互实验台：亲手调节样本量，对比 `Pass@k` 与 `Pass^k`，实测配对 McNemar 检验与 6 重比较 26% 假阳性陷阱
  * `Lab 5.2 [T2]` 编写 4 准则 Rubric + 零容忍幻觉 Veto，在 50 条标定集上校准 LLM-as-a-Judge（双向交换去偏，达成 Cohen's κ > 0.7）
  * `Lab 5.3 [T3]` 给 `ShopPilot v0.5` 接入 OpenTelemetry / OpenInference Trace 导出，跑通 20 题自动化评测集并产出“模型替换 + 组件消融”双决策报告
  * `Lab 5.4 [T3]` 实现带“不可自改可信根”的离线双循环进化流水线（三层诊断 → 最小 diff 补丁 → 留出集回归与自动回滚）
  * `Capstone 5 [T3]` **ShopPilot v0.6（科学评测与受控进化版）**：一键对候选模型与 Harness 产出含统计显著性、联合成本分解、幻觉 Veto 与进化补丁的上线评审报告。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：5 分钟分清 `Pass@k`（偶尔做对一次，测天花板）和 `Pass^k`（次次都做对，测上线稳定性）；为什么“用同一个模型既当选手又当裁判”会虚高；
  * `🔵 L2 工程`：主流公开 Benchmark 架构剖析（SWE-bench-Live / GAIA / τ²-bench / OSWorld-Verified / Terminal-Bench）；OpenTelemetry GenAI 语义规范实战；工程师 AB 测试与统计学速查手册；
  * `🟣 L3 前沿`：2026 自动提示与 Harness 优化谱系（DSPy / GEPA / 轨迹编译加速 8–13x / Meta-Harness，`前沿研究`）；“承诺—行动一致性”轨迹验证与睡眠学习架构。

---

### 【L4 专家前沿期】Stage 6：多 Agent 协作、实时多模态、后训练与专家毕业大考
* **统计**：5 章 ｜ 7 案例 ｜ 4 Lab + 1 Capstone ｜ 1 三阶延伸舱
* **学习目标**：突破单 Agent 与纯文本轮次交互的天花板，系统掌握多 Agent 操作系统同构设计、实时语音/GUI/VLA 快慢架构、Agent 后训练数据与 RL 闭环、.NET 9 企业融合架构，完成专家级毕业大考。
* **核心章节**：
  * `Ch 6.1` 多 Agent 操作系统同构（共享=线程 vs 隔离=进程、信息增量黄金判据、数据平面 VFS 四区、控制平面消息/WAL/级联取消）
  * `Ch 6.2` 三大协作拓扑、A2A 跨组织协议与拜占庭容错（对等完成审批不变量、管理者 Plan-and-Act、去中心化 Handoff、Git Worktree 写时复制、防级联错误放大）
  * `Ch 6.3` 实时多模态与物理世界（语音流式级联→Omni→全双工三范式、快交互+慢军师解耦、Computer Use DOM/SoM/动态观察、机器人 VLA 双层控制概览）
  * `Ch 6.4` Agent 后训练工程全貌（SFT 记忆 vs RL 泛化、“先形后神”、数据与环境 > 算法、真实日志→合成可验证任务三步流水线、GRPO/PPO、过程约束惩罚、在轨蒸馏前沿）
  * `Ch 6.5` 企业级融合架构（C# .NET 9 中台集成 Python Multi-Agent 集群、IAM/FinOps/多活容灾）与未来十年“两朵乌云”战略视野
* **逐步扩展的原创案例库（7 例）**：
  1. `★ [反模式排雷]` 两个同源 Agent 在无新信息注入下纯文本互相“辩论审查”反而降低准确率（理解“信息增量黄金判据”）；
  2. `★★ [ShopPilot v1.0a]` 10 路并行渠道比价与政策核查 + 竞态锁去重 + 首获胜者触发 `SIGTERM→SIGKILL` 级联取消防孤儿任务；
  3. `★★ [级联故障复盘]` 长文档翻译中一处术语误译因共享上下文“一致性”骗过校对 Agent → 改为“不看前序思考链的独立视角交叉验证 + 确定性断言”根治；
  4. `★★ [ShopPilot v1.0b]` 前台实时语音安抚客户（快模型 300ms 首包）+ 后台慢思考军师查单/操作后台（通过状态栏契约协同）的快慢解耦架构剖析；
  5. `★★★ [ShopPilot v1.0c]` 从 ShopPilot 脱敏真实客服日志提炼任务蓝图 → 合成可验证沙盒 → Fail-to-Pass 双重过滤 → 冷启动 SFT 再转 RLVR + 过程约束惩罚闭环全拆解；
  6. `★★★ [前沿突破]` 在轨蒸馏（On-Policy Distillation / Self-Distillation）破解稀疏 RL 样本效率瓶颈原理剖析（`前沿研究`）；
  7. `★★★ [ShopPilot v1.0 终局企业融合]` 现有 **C# .NET 9 电商订单中台**通过 MCP + A2A 协议安全对接 Python Multi-Agent 集群，补齐企业级 RBAC 权限穿透、FinOps 成本归属与多模型容灾路由。
* **循序渐进动手实践**：
  * `Lab 6.1 [T3]` 从零实现 OS 同构多 Agent 协作引擎（VFS 四区 + 结构化消息信封 + Git Worktree 并行编码 + 独立视角 Reviewer + 级联取消）
  * `Lab 6.2 [T3][可选 .NET 9 SDK]` 实现跨进程 A2A 协议互操作（Agent Card + Task 状态机），并在 `dotnet_bridge_samples/` 中用 **C# .NET 9 Minimal API** 客户端对接调用 Python Multi-Agent 服务
  * `Lab 6.3 [T3]` 构建“快交互 + 慢军师”实时流式原型（默认核心：WebSocket 双向流式帧模拟 + 后台异步慢思考状态栏注入，零硬件门槛实测首包延迟与打断；可选 `--live` 接 OpenAI Realtime / Gemini Live 与 Playwright DOM/SoM）
  * `Lab 6.4 [T2/T3][可选 Colab/GPU]` Agent 后训练工程闭环实战：CPU 完整走通“真实日志蓝图提炼 → Fail-to-Pass 验证器 → 带 `loss masking` 校验的 SFT 数据管线 → RLVR + 过程约束惩罚奖励函数单测”（附可选 Colab/GPU Notebook 跑通小模型 LoRA 微调）
  * `Capstone 6（专家毕业大考）[T3]` **ShopPilot v1.0（生产级垂直领域 Multi-Agent 专家系统）**：完整融合前缀缓存、双层记忆、MCP 工具、Docker 安全沙盒、多 Agent 并发隔离、OTel 追踪、配对统计评测与双循环离线进化，通过 **12 项专家架构评审清单**（70% 自动化契约测试 + 30% 结构化 Rubric 自评 / 可选 BYOK Judge 架构审计报告）。
* **三阶知识延伸扩展舱**：
  * `🟢 L1 直觉`：用操作系统“进程 vs 线程、管道、信号量、杀进程”10 分钟看懂多 Agent 架构，绝不被花哨框架名词绕晕；
  * `🔵 L2 工程`：分布式系统经典理论对照（拜占庭容错、乐观锁、Actor / .NET Orleans）；A2A 与 MCP 协议正交分工全景；企业级 AI FinOps、合规留痕与多模型熔断网关架构；
  * `🟣 L3 前沿`：2026 前沿论文与生态追踪（DAPO / 过程惩罚 RL / On-Policy Distillation / 全双工微轮次语音 / 动态视觉观察 / VLA 机器人 / Agent 社会经济涌现，`前沿研究`）；面向未来十年“两朵乌云（实时流式交互 & 持续经验积累）”的专家技术演进路线图。

---

## 5. 系统技术架构与工程规范

### 5.1 整体系统架构图（公网部署默认形态）

```mermaid
flowchart TB
    subgraph Browser["用户浏览器（核心学习与 T1/T2 执行端）"]
        UI["Next.js App Router 前端工作台<br/>课程MDX · ShopPilot演进轨 · 三阶延伸舱 · /tech-radar"]
        XRay["Agent X 光透视仪<br/>Cache着色 · Trace树 · State Diff · 统计计算器 · 拓扑视图"]
        Editor["Monaco Python 编辑器"]
        Replay["ReplayRunner（零执行秒开只读回放）"]
        Worker["Pyodide Web Worker（WASM Python 3.12 · 懒加载）<br/>独立隔离 · 15s强制超时终止 · 零DOM权限<br/>内置 agent_lab_sdk（确定性LLM模拟器 + LCP缓存核算）"]
        IDB["IndexedDB 本地持久化<br/>学习进度 · 代码草稿 · 评测收据 · 7维能力雷达 · 笔记"]
        KeyStore["BYOK 凭证管理（仅客户端）<br/>默认SessionStorage / 可选LocalStorage"]
    end

    subgraph PublicWeb["公网 Web 服务端（Next.js + Edge/Serverless）"]
        Static["静态课程、交互模拟与黄金回放 Fixture CDN"]
        WAF["公网限流层（Vercel WAF / Upstash Redis）"]
        Proxy["/api/llm-proxy 无状态流式转发网关<br/>零日志 · 零持久化 · 仅限主流厂商域名白名单<br/>OpenAI兼容透传 + 轻量Anthropic流式适配"]
    end

    subgraph LocalOrCodespaces["用户本地 / GitHub Codespaces（T3 重型生产实验室）"]
        Repo["agent-labs Python uv Monorepo（~30s启动）<br/>Stage 0–6 工程 · ShopPilot各版本 · 测试替身 · .NET 9示例"]
        CLI["agent-lab CLI<br/>verify（100%离线验收签发JSON收据）<br/>run --live（真实API/Docker/Ollama可选实战）"]
    end

    subgraph ExternalLLM["公网主流大模型 API（白名单 · 用户 BYOK）"]
        Models["OpenAI / Anthropic / Gemini / DeepSeek / OpenRouter"]
    end

    UI <--> XRay
    UI <--> Editor
    UI <--> IDB
    UI --> Replay
    Replay --> Static
    Editor <--> Worker
    Worker -->|"零Key可编程模式（默认）"| XRay
    Worker -->|"真实模型模式（BYOK）"| WAF
    KeyStore -.->|"仅内存请求头透传"| WAF
    WAF --> Proxy
    Proxy -->|"SSE 流式"| Models
    CLI -->|"导出/拖拽导入验证收据 JSON"| IDB
```

### 5.2 技术栈选型（已定工程决策）
| 层级 | 选型 | 选型理由 |
| :--- | :--- | :--- |
| **前端框架** | **Next.js 15+ (App Router) + React 19 + TypeScript (Strict)** | 兼顾静态生成极速首屏、MDX 内容生态与无状态流式 `/api/llm-proxy` 路由 |
| **UI 与视觉体系** | **Tailwind CSS v4 + shadcn/ui + Lucide Icons + Recharts + Mermaid / React Flow** | 克制专业的工程师 IDE 视觉美学；Recharts 渲染能力雷达与预算曲线；React Flow 渲染可交互拓扑 |
| **内容管理与保鲜校验** | **MDX + Velite（构建期 Zod 强类型校验）** | 强制校验每章五模块完整性、三阶延伸分层、成熟度徽章、`lastReviewedAt` 新鲜度日期与引用完整性 |
| **网页代码编辑器** | **Monaco Editor (`@monaco-editor/react`)**（或按包体积决策替换为 CodeMirror 6） | 贴合 C# 工程师习惯的 VS Code 级语法高亮、行号、快捷键与 Diff 视图 |
| **浏览器 Python 引擎** | **Pyodide (v0.27+，运行于独立 Web Worker，按需懒加载)** | 真实 Python 3.12 WASM 运行时，内置 `agent_lab_sdk`（确定性 LLM 模拟器、LCP 缓存模拟器、Trace 钩子与断言） |
| **本地进度存储** | **IndexedDB (Dexie.js) + 完整 JSON 导出/导入** | 零后端用户数据库成本；保存进度、代码草稿、历史 Trace、笔记与 T3 收据并支持跨设备迁移 |
| **公网限流保护** | **Upstash Redis 滑动窗口限流 / Vercel WAF**（单机部署降级内存限流） | 解决 Serverless 下按 IP 限流失效问题，守护 `/api/llm-proxy` 免受公网刷量 |
| **重型实验室栈** | **Python 3.12 + `uv` Workspace + `pytest` + OpenTelemetry + MCP Python SDK + `.devcontainer`** | 精简 CPU 镜像确保 GitHub Codespaces ~30s 就绪；重依赖分层标注且离线可验收 |

### 5.3 关键技术机制设计（已定工程决策）

#### 5.3.1 零 API Key 可编程执行机制（消除“零门槛”与“真写代码”矛盾）
T2 网页 Python 实验支持 **3 种清晰正交的运行模式**：
1. **只读黄金轨迹回放（`ReplayRunner`，`mode: 'replay'`）**：无需等待 Pyodide 下载，直接加载 `content/fixtures/*.json`，让学习者逐帧单步预览标准运行态与 X 光视图。
2. **零 Key 可编程模式（`PyodideWorkerRunner` + `backend: 'simulator'`，默认）**：学习者在编辑器中真实修改 Python 代码并运行，代码在 Pyodide Web Worker 中真实执行；`agent_lab_sdk` 将 LLM 请求路由给内置的**确定性场景模拟器 + 最长公共前缀（LCP）KV-Cache 核算器**。学习者修改代码后，自动化断言实时输出 `Pass/Fail`，X 光透视仪实时反映缓存命中率与 Trace 变化——**全程 0 费用、无需任何 API Key**。
3. **真实模型模式（`PyodideWorkerRunner` + `backend: 'live'`，BYOK）**：填入自己支持的任意厂商 Key 后，同一份代码经 `/api/llm-proxy` 实时请求真实大模型。

#### 5.3.2 BYOK 跨厂商协议归一化策略
* **主干统一标准**：全部 Live 实验代码统一使用 **OpenAI Chat Completions 兼容协议**（OpenAI、DeepSeek、Google Gemini OpenAI 兼容端点、OpenRouter 及本地 Ollama 原生兼容），学习者**只需任意 1 个受支持的 API Key** 即可跑通全部 Live 实验。
* **Anthropic 轻量适配**：`/api/llm-proxy` 内置极简 Anthropic Messages ↔ OpenAI 兼容流式双向适配器（文本流、工具调用、`thinking` 块与缓存读取指标）。
* **协议差异教学**：不同厂商特有字段通过统一 `AgentTraceEvent` 归一化展示，并在 Simulator 模式下提供多厂商协议对照视图。

#### 5.3.3 T3 实验室离线确定性验收与运行环境边界
* **验收与实跑分离**：
  * `agent-lab verify <lab-id>`：使用 `agent_lab_sdk` 内置 **Fake LLM / Fake MCP / Fake A2A / Fake Sandbox 测试替身**，在无外网、零费用、纯 CPU 环境下 **100% 确定性运行 `pytest`** 并签发 JSON 进度收据，拖拽/粘贴进公网页面即可点亮进度；
  * `agent-lab run <lab-id> --live`：连接真实 API Key、本地 Docker、本地 Ollama 或浏览器体验真实环境。
* **Codespaces 轻量化边界**：`.devcontainer` 仅预装 `Python 3.12 + uv + Node 22 + git`（~30s 启动）；需 Docker / Ollama / .NET 9 / GPU 的少数实验显式标注徽章并提供离线验证 + 本地/Colab 指引。
* **Capstone 两段式验收**：70% 由 `agent-lab verify` 自动化工程契约测试判定；30% 通过结构化专家 Rubric 自评清单 + 可选 `agent-lab review --live`（BYOK LLM-as-a-Judge）产出架构审计报告。

#### 5.3.4 统一可插拔 `LabExecutionRunner` 接口契约

```typescript
export type LabExecutionMode = 'replay' | 'pyodide' | 'local-companion' | 'remote-sandbox';
export type PyodideLlmBackend = 'simulator' | 'live';

export interface LabRunRequest {
  labId: string;
  files: Record<string, string>;
  entryPoint: string;
  mode: LabExecutionMode;
  pyodideBackend?: PyodideLlmBackend; // mode='pyodide' 时默认 'simulator'
  llmConfig?: {
    provider: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter' | 'ollama' | 'custom';
    baseUrl?: string; // 仅 DEPLOY_MODE=local 时允许 custom / ollama
    model: string;
    apiKey?: string;  // 仅内存请求头透传，严禁落盘或记日志
  };
  timeoutMs: number;  // 默认 15000ms (pyodide) / 120000ms (local)
}

export interface AgentTraceEvent {
  eventId: string;
  timestampMs: number;
  kind:
    | 'stdout'
    | 'stderr'
    | 'llm_request'      // 供 Context & KV Cache Inspector 着色与前缀比对
    | 'llm_delta'        // 流式 reasoning / content / tool_call
    | 'llm_response'     // token usage, cached_tokens, latency_ms
    | 'tool_start'
    | 'tool_end'
    | 'sidecar_verdict'  // allow / block + reason
    | 'state_snapshot'   // status_bar / memory / vfs diff
    | 'assertion_result' // pass / fail + message
    | 'run_complete';
  payload: Record<string, unknown>;
}

export interface LabExecutionRunner {
  readonly mode: LabExecutionMode;
  isAvailable(): Promise<boolean>;
  run(req: LabRunRequest, onEvent: (e: AgentTraceEvent) => void): Promise<void>;
  abort(runId: string): Promise<void>;
}
```

### 5.4 Monorepo 目录结构设计

```text
LLMAgent/
├── apps/
│   └── web/                        # Next.js 15 交互式学习平台（公网主应用）
│       ├── src/
│       │   ├── app/                # 首页、学习路线图、章节工作台、/tech-radar、能力雷达、设置、/api/llm-proxy
│       │   ├── components/
│       │   │   ├── workbench/      # 三栏工作台、C#对照卡、ShopPilot演进条、三阶延伸舱、收据导入器
│       │   │   ├── xray/           # 5 大 X 光交互可视化引擎
│       │   │   └── editor/         # Monaco + Pyodide Worker 控制栏
│       │   ├── runners/            # ReplayRunner / PyodideWorkerRunner / (LocalCompanionRunner 仅本地模式)
│       │   ├── workers/            # pyodide.worker.ts（预载 agent_lab_sdk 与模拟器）
│       │   ├── lib/proxy/          # 域名白名单校验、SSRF 防护、Anthropic 适配、Upstash 限流
│       │   └── store/              # Dexie IndexedDB 模型与 JSON 导出/导入
│       └── velite.config.ts        # 课程/案例/三阶延伸/技术雷达强类型 Zod Schema
├── content/                        # 100% 原创结构化知识资产（Evergreen 与快变生态解耦）
│   ├── stages/                     # stage-00 ~ stage-06 MDX 章节（共 31 章）
│   ├── cases/                      # 45 个渐进原创案例（ShopPilot 演化链 + 阶梯案例）
│   ├── extensions/                 # 7 大阶段三阶延伸（L1 直觉 / L2 工程 / L3 2026+ 前沿）
│   ├── tech-radar/                 # 2026+ 技术雷达 YAML（按季度快速刷新，不破坏主干章节）
│   ├── quizzes/                    # 架构师权衡题库与阶段通关测验
│   └── fixtures/                   # 黄金回放 Trace 与确定性模拟器场景脚本
├── labs/                           # 配套 Python 生产实验室（uv workspace）
│   ├── pyproject.toml              # 统一 uv 依赖管理
│   ├── packages/
│   │   ├── agent_lab_sdk/          # Trace 采集、确定性模拟器、测试替身、LCP缓存计算、断言与收据签发
│   │   └── lab_cli/                # `agent-lab verify` / `run --live` / `review` / `record` / 可选本地 `serve`
│   ├── stage_00_foundations/       # starter/ + tests/ + solutions/
│   ├── ...
│   ├── stage_06_multi_agent_frontier/
│   └── dotnet_bridge_samples/      # C#/.NET 9 调用 MCP/A2A 的企业集成参考工程
├── .devcontainer/                  # 精简 GitHub Codespaces（~30s 就绪）
└── docs/
    └── superpowers/specs/          # 架构设计规格文档
```

### 5.5 关键数据模型（Content Schema & Learner Progress）
1. **课程章节元数据（Velite + Zod）**：`id`, `masteryLevel ('L1'|'L2'|'L3'|'L4')`, `stage (0..6)`, `order`, `title`, `estimatedMinutes`, `maturity ('production' | 'frontier' | 'mixed')`, `shopPilotVersion?`, `runtimeBadges[]`, `prerequisites[]`, `csharpAnalogies[]`, `caseIds[]`, `labIds[]`, `extensionTiers: { l1Ids[], l2Ids[], l3Ids[] }`, `quizId`, `references[]`, `lastReviewedAt`。
2. **技术雷达卡片元数据**：`id`, `title`, `category ('protocol'|'model'|'runtime'|'eval'|'post-training'|'multimodal')`, `ring ('adopt'|'trial'|'assess'|'hold')`, `maturity ('production'|'frontier')`, `relatedStage`, `lastReviewedAt`, `summary`, `whenToUse`, `whenToAvoid`。
3. **学习者本地进度模型（IndexedDB）**：`chapterProgress`, `labSubmissions`（含 `verifiedVia` 与 `receiptHash`）, `quizAttempts`, `skillRadar`（7 维 0–100 实时聚合）, `notesAndBookmarks`（支持一键导出 Markdown 个人学习手册）。

### 5.6 公网安全性、隐私与可靠性红线
1. **BYOK API Key 零泄露**：默认仅存浏览器 `sessionStorage`（关闭标签页销毁），可选明示风险后的 `localStorage`；`/api/llm-proxy` 严禁将 Key 或请求/响应体写入任何日志或错误监控。
2. **公网 `/api/llm-proxy` 严格白名单与防滥用（`DEPLOY_MODE=public` 默认）**：
   - 仅允许转发至硬编码 5 大官方域名（`api.openai.com`、`api.anthropic.com`、`generativelanguage.googleapis.com`、`api.deepseek.com`、`openrouter.ai`），**公网模式彻底禁用自定义 `baseUrl`**；
   - 仅当本地自托管且同时设置 `DEPLOY_MODE=local` 与 `ALLOW_LOCAL_LLM=true` 时，才放行自定义 `baseUrl` 与 `localhost:11434`（Ollama）；
   - 接入 Upstash Redis 滑动窗口按 IP 限流（或 Vercel WAF），单次请求体 ≤ 2MB、流式连接硬超时保护。
3. **浏览器 Python 执行隔离**：Pyodide 运行在独立 Web Worker，零 DOM/存储权限，强制 15 秒超时 `worker.terminate()` 重建干净 Worker。
4. **公网与本地进度同步解耦**：公网 HTTPS 站点绝不请求 `http://127.0.0.1`（避免 Safari 混合内容拦截与 Codespaces 不可达），统一通过 `agent-lab verify` JSON 收据导入同步；可选 `agent-lab serve`（仅绑 `127.0.0.1` + 256-bit 随机 Token + 严格 `Origin` 校验）仅在 `DEPLOY_MODE=local` 本地自托管模式下启用。

---

## 6. 分阶段研发路线图与交付里程碑

采用**“平台骨架 + 内容校验管线 + L1 小白垂直切片先行 → 逐阶段滚动扩充”**策略，划分为 **5 个可验收阶段**：

| 阶段 | 交付范围 | 核心产出与验收标准（Exit Criteria） |
| :--- | :--- | :--- |
| **Phase 1：平台地基、内容校验管线与执行引擎** | Monorepo 脚手架、Next.js 三栏工作台、Velite 强类型校验（含三阶延伸与新鲜度字段）、`/tech-radar` 骨架、IndexedDB 进度与雷达、公网安全版 `/api/llm-proxy`（白名单 + Anthropic 适配 + Upstash 限流）、`ReplayRunner` + `PyodideWorkerRunner` + `agent_lab_sdk`（含确定性 LLM 模拟器与 LCP 缓存核算） | 零 API Key 即可在网页中改写并执行真实 Python、通过模拟器触发断言与 X 光事件；填入任意 1 个白名单厂商 Key 可流式跑通真实模型；SSRF 防护与 CI 全绿 |
| **Phase 2：核心 X 光透视仪 + Stage 0 & Stage 1 垂直切片公测** | 研发 Token/Temperature 模拟器、Context & KV Cache Inspector、Trace Waterfall、State Diff Viewer；交付 **Stage 0 & Stage 1** 全量原创内容（**9 章、12 个渐进案例含 ShopPilot v0.1→v0.2、9 个 Lab、2 个 Capstone、2 个三阶延伸舱**） | 零 AI 基础的 C# 工程师访问公网首页后，零安装零 Key 10 分钟内亲手写出首个 ReAct Agent，并沿 ShopPilot 演进完成缓存优化与压缩实战，网站达到可公测 MVP 状态 |
| **Phase 3：T3 离线验收闭环 + Stage 2 & Stage 3 全量上线** | 完善 `agent-lab verify` 离线测试替身与收据导入器、精简 `.devcontainer`（~30s 启动）；交付 **Stage 2 & Stage 3** 全量原创内容（**9 章、13 个渐进案例含 ShopPilot v0.3→v0.4、9 个 Lab、2 个 Capstone、2 个三阶延伸舱**） | `uv sync && agent-lab verify` 与 GitHub Codespaces 一键通过；收据拖拽导入公网页面自动点亮进度；MCP Server、Sidecar 隔离与异步事件循环全部实测通过 |
| **Phase 4：Stage 4 & Stage 5 深度工程闭环** | 交付 Eval & 统计学交互计算器；上线 **Stage 4 & Stage 5** 全量原创内容（**8 章、13 个渐进案例含 ShopPilot v0.5→v0.6、8 个 Lab、2 个 Capstone、2 个三阶延伸舱**） | 学习者可亲手打造 7 工具 Mini Coding/通用 Agent（含 Docker 安全沙盒本地实操与离线验收），接入 OTel Trace，完成配对 McNemar 统计评测与不可自改可信根双循环进化 |
| **Phase 5：Stage 6 专家巅峰 + 技术雷达与公开发布打磨** | 交付 Multi-Agent 拓扑可视化引擎；上线 **Stage 6** 全量原创内容（**5 章、7 个渐进案例含 ShopPilot v1.0 终局融合、4 个 Lab、专家毕业大考 Capstone 6、1 个三阶延伸舱、.NET 9 集成示例**）；补全 `/tech-radar` 首批 2026+ 卡片、SEO、Pyodide 懒加载与笔记 Markdown 导出 | 全站 **4 能力段、7 阶段、31 章、45 案例、30 Lab、7 Capstone** 端到端链路与 CI 全绿；首屏 Lighthouse Performance ≥ 90；正式公网发布 |

---

## 7. 明确留给研发实现阶段自主决定的事项（Left to the Builder）

以下工程与视觉细节不改变产品方向与核心体验，授权后续开发与设计阶段按最佳实践自主决策：
1. 具体视觉主题配色、字体排印比例与暗/亮双色模式细节（基调要求：专业、克制、代码高可读、IDE 工程师美学，避免廉价炫技渐变）。
2. 在包体积和首屏体验评估后，决定使用 Monaco Editor 还是 CodeMirror 6（只要保证 Python 语法高亮、补全、行号、Diff 视图与快捷键体验）。
3. `agent-lab verify` 本地收据 JSON 的轻量校验结构（如测试用例清单 + 结果哈希，用于防误导入与格式校验，无需重型服务端鉴权）。
4. 章节内部案例与三阶延伸的具体版面交互（页内 Tab vs 侧边抽屉 vs 分层折叠卡片），以不打断“边学边改代码”心流为唯一准绳。
5. 公网部署具体托管服务商选择（默认同时提供 Vercel 零配置部署 + 通用 Dockerfile 自托管两套方案）。
