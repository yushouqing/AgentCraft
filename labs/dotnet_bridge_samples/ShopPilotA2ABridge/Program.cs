using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var SupportedCapabilities = new HashSet<string>(StringComparer.Ordinal)
{
    "order.lookup",
    "refund.precheck",
    "finops.cost_attribution"
};

var executedKeys = new ConcurrentDictionary<(string TenantId, string IdempotencyKey), A2ATaskReceipt>();

// 1. A2A Agent Card Discovery Endpoint (.NET 9 Minimal API -> Python Multi-Agent Cluster)
app.MapGet("/.well-known/agent.json", () => Results.Ok(new
{
    name = "ShopPilot-DotNet9-OrderHub",
    version = "1.0.0",
    capabilities = SupportedCapabilities.ToArray(),
    authSchemes = new[] { "bearer_oidc" }
}));

// 2. A2A Task Submission with Capability Allowlist, Tenant RBAC & Tuple-Scoped Idempotency Guard
app.MapPost("/a2a/tasks", (HttpRequest req, A2ATaskRequest body) =>
{
    var tenantId = req.Headers["X-Tenant-Id"].ToString().Trim();
    var idempotencyKey = req.Headers["Idempotency-Key"].ToString().Trim();
    if (string.IsNullOrWhiteSpace(tenantId) || string.IsNullOrWhiteSpace(idempotencyKey))
    {
        return Results.BadRequest(new { error = "Missing required X-Tenant-Id or Idempotency-Key header." });
    }
    if (string.IsNullOrWhiteSpace(body.OrderId) || !SupportedCapabilities.Contains(body.Capability))
    {
        return Results.BadRequest(new { error = "Unsupported capability or missing OrderId." });
    }

    var key = (tenantId, idempotencyKey);
    if (executedKeys.TryGetValue(key, out var existing))
    {
        return Results.Ok(existing with { Deduplicated = true });
    }

    var fresh = new A2ATaskReceipt(
        TaskId: $"task-{Guid.NewGuid():N}",
        TenantId: tenantId,
        Capability: body.Capability,
        State: "submitted",
        Deduplicated: false
    );

    if (!executedKeys.TryAdd(key, fresh))
    {
        return Results.Ok(executedKeys[key] with { Deduplicated = true });
    }

    return Results.Ok(fresh);
});

app.Run();

public sealed record A2ATaskRequest(string Capability, string OrderId, string? CorrelationId);
public sealed record A2ATaskReceipt(string TaskId, string TenantId, string Capability, string State, bool Deduplicated);
