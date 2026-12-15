'use client';

import { Check, Code2, Copy, Download, Layers } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';

export interface DotNetScaffoldOptions {
  includeMcpServer: boolean;
  includeA2AEndpoint: boolean;
  includePollyResilience: boolean;
  includeOtelGenAi: boolean;
  includeTenantFilter: boolean;
  includeIdempotentRefund: boolean;
}

export function generateDotNetProgramCs(opts: DotNetScaffoldOptions): string {
  const usings = [
    'using System.ComponentModel;',
    'using System.Diagnostics;',
  ];
  if (opts.includeMcpServer) usings.push('using ModelContextProtocol.Server;');
  if (opts.includePollyResilience) usings.push('using Polly;', 'using Polly.Retry;');
  if (opts.includeOtelGenAi) usings.push('using OpenTelemetry.Trace;');

  const registrations: string[] = [];
  if (opts.includeMcpServer) {
    registrations.push(
      'builder.Services.AddMcpServer()\n    .WithHttpTransport()\n    .WithToolsFromAssembly();'
    );
  }
  if (opts.includeOtelGenAi) {
    registrations.push(
      'builder.Services.AddOpenTelemetry().WithTracing(t => t.AddSource("ShopPilot.GenAI").AddAspNetCoreInstrumentation());'
    );
  }
  if (opts.includePollyResilience) {
    registrations.push(
      `builder.Services.AddResiliencePipeline("llm-upstream", p => p
    .AddRetry(new RetryStrategyOptions { MaxRetryAttempts = 3, BackoffType = DelayBackoffType.Exponential })
    .AddTimeout(TimeSpan.FromSeconds(30)));`
    );
  }

  const endpoints: string[] = [];
  if (opts.includeMcpServer) {
    endpoints.push('app.MapMcp("/mcp"); // Python Agent 通过官方 Streamable HTTP MCP 零重写接入');
  }
  if (opts.includeA2AEndpoint) {
    endpoints.push(`app.MapGet("/.well-known/agent.json", () => Results.Ok(new
{
    Name = "shoppilot-dotnet9-order-hub",
    Protocol = "A2A/1.0",
    Capabilities = new[] { "order.lookup", "refund.prepare", "refund.commit" },
}));`);
  }
  if (opts.includeIdempotentRefund) {
    endpoints.push(`var seenIdempotencyKeys = new System.Collections.Concurrent.ConcurrentDictionary<string, object>();
app.MapPost("/a2a/refunds/commit", (HttpContext ctx, RefundCommitRequest req) =>
{
    var tenantId = ctx.Request.Headers["X-Tenant-Id"].ToString();
    var idemKey = ctx.Request.Headers["Idempotency-Key"].ToString();
    if (string.IsNullOrWhiteSpace(tenantId) || string.IsNullOrWhiteSpace(idemKey))
        return Results.BadRequest(new { error = "MISSING_TENANT_OR_IDEMPOTENCY_KEY" });
    var receipt = seenIdempotencyKeys.GetOrAdd($"{tenantId}:{idemKey}", _ => new
    {
        Status = "COMMITTED",
        OrderId = req.OrderId,
        VerifiedBy = "ServerTruthGuard",
        TenantId = tenantId,
    });
    return Results.Ok(receipt);
});`);
  }

  const extras: string[] = [];
  if (opts.includeMcpServer) {
    extras.push(`[McpServerToolType]
public sealed class OrderMcpTools
{
    [McpServerTool(Name = "finance__get_order_status"), Description("只读查询订单物流与实付真值")]
    public Task<object> GetOrderStatusAsync([Description("订单号，如 ORD-1001")] string orderId)
        => Task.FromResult<object>(new { OrderId = orderId, Status = "Delivered", PaidCents = 19900 });
}`);
  }
  if (opts.includeTenantFilter) {
    extras.push(`// EF Core Global Query Filter：将租户隔离下推至数据库层，杜绝跨租户 RAG/查询泄露
public sealed record TenantScopedOrder(string OrderId, string TenantId, long PaidCents);
// modelBuilder.Entity<TenantScopedOrder>().HasQueryFilter(o => o.TenantId == _verifiedTenant.Id);`);
  }
  if (opts.includeIdempotentRefund) {
    extras.push('public sealed record RefundCommitRequest(string OrderId, string ConfirmToken);');
  }

  return `${usings.join('\n')}

var builder = WebApplication.CreateBuilder(args);
${registrations.join('\n\n')}

var app = builder.Build();
${endpoints.join('\n\n')}

app.Run();

${extras.join('\n\n')}
`;
}

export function generateDotNetCsproj(opts: DotNetScaffoldOptions): string {
  const pkgs = [
    '    <PackageReference Include="Microsoft.Extensions.AI" Version="9.3.0-preview.1" />',
  ];
  if (opts.includeMcpServer) {
    pkgs.push('    <PackageReference Include="ModelContextProtocol.AspNetCore" Version="0.1.0-preview" />');
  }
  if (opts.includePollyResilience) {
    pkgs.push('    <PackageReference Include="Microsoft.Extensions.Resilience" Version="9.3.0" />');
  }
  if (opts.includeOtelGenAi) {
    pkgs.push('    <PackageReference Include="OpenTelemetry.Extensions.Hosting" Version="1.11.0" />');
    pkgs.push('    <PackageReference Include="OpenTelemetry.Instrumentation.AspNetCore" Version="1.11.0" />');
  }

  return `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net9.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
  <ItemGroup>
${pkgs.join('\n')}
  </ItemGroup>
</Project>
`;
}

export function DotNetScaffoldGenerator() {
  const [opts, setOpts] = useState<DotNetScaffoldOptions>({
    includeMcpServer: true,
    includeA2AEndpoint: true,
    includePollyResilience: true,
    includeOtelGenAi: true,
    includeTenantFilter: true,
    includeIdempotentRefund: true,
  });
  const [activeFile, setActiveFile] = useState<'Program.cs' | 'ShopPilot.csproj'>('Program.cs');
  const { copied, copy } = useCopyFeedback();

  const programCs = useMemo(() => generateDotNetProgramCs(opts), [opts]);
  const csproj = useMemo(() => generateDotNetCsproj(opts), [opts]);
  const activeContent = activeFile === 'Program.cs' ? programCs : csproj;

  const toggle = (k: keyof DotNetScaffoldOptions) => {
    setOpts((p) => ({ ...p, [k]: !p[k] }));
  };

  const downloadFile = () => {
    const blob = new Blob([activeContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <aside className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
          <Layers className="h-4 w-4" />
          勾选企业级 .NET 9 生产模块（实时生成源码）
        </div>
        <div className="space-y-2 text-xs">
          {[
            { key: 'includeMcpServer' as const, label: '官方 MCP C# SDK Server', desc: '零重写把现有 C# 订单服务暴露给 Python Agent' },
            { key: 'includeA2AEndpoint' as const, label: 'A2A 协议名片 (/.well-known/agent.json)', desc: '跨团队/跨语言多 Agent 标准化能力发现' },
            { key: 'includeIdempotentRefund' as const, label: '两段式幂等退款网关', desc: '强制 X-Tenant-Id + Idempotency-Key 去重防重复打款' },
            { key: 'includePollyResilience' as const, label: 'Polly 指数退避 + 30s 超时熔断', desc: '守住上游 LLM 限流与空闲卡死红线' },
            { key: 'includeOtelGenAi' as const, label: 'OpenTelemetry GenAI 全链路追踪', desc: '与 Python 编排层用 traceparent 串联全栈耗时与成本' },
            { key: 'includeTenantFilter' as const, label: 'EF Core TenantId 全局查询过滤', desc: '租户权限下推数据库层，彻底杜绝跨租户泄漏' },
          ].map((item) => (
            <label
              key={item.key}
              className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 transition ${
                opts[item.key]
                  ? 'border-sky-500/40 bg-sky-950/20 text-slate-100'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400'
              }`}
            >
              <input
                type="checkbox"
                checked={opts[item.key]}
                onChange={() => toggle(item.key)}
                className="mt-0.5 h-3.5 w-3.5 accent-sky-500"
              />
              <div>
                <div className="font-semibold">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{item.desc}</div>
              </div>
            </label>
          ))}
        </div>
      </aside>

      <section className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 text-xs">
          <div className="flex items-center gap-1.5">
            <Code2 className="h-4 w-4 text-sky-400" />
            {(['Program.cs', 'ShopPilot.csproj'] as const).map((file) => (
              <button
                key={file}
                type="button"
                onClick={() => setActiveFile(file)}
                className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                  activeFile === file
                    ? 'bg-sky-500/20 font-semibold text-sky-200 ring-1 ring-sky-500/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {file}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => copy(activeContent)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? '已复制代码' : '复制当前文件'}
            </button>
            <button
              type="button"
              onClick={downloadFile}
              className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Download className="h-3.5 w-3.5" />
              下载 {activeFile}
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-100">
          {activeContent}
        </pre>

        <div className="border-t border-slate-800 bg-slate-950/70 px-4 py-2.5 font-mono text-[11px] text-slate-400">
          本地启动命令：<span className="text-emerald-300">dotnet new web -n ShopPilot.DotNet9 && dotnet run</span>（已兼容官方 .NET 9 + Python 融合架构）
        </div>
      </section>
    </div>
  );
}
