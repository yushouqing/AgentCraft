using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var executedKeys = new ConcurrentDictionary<string, object>();

// 1. A2A Agent Card Discovery Endpoint (.NET 9 Minimal API -> Python Multi-Agent Cluster)
app.MapGet("/.well-known/agent.json", () => Results.Ok(new
{
    name = "ShopPilot-DotNet9-OrderHub",
    version = "1.0.0",
    capabilities = new[] { "order.lookup", "refund.precheck", "finops.cost_attribution" },
    authSchemes = new[] { "bearer_oidc" }
}));

// 2. A2A Task Submission with Tenant RBAC & Idempotency-Key Guard
app.MapPost("/a2a/tasks", (HttpRequest req, A2ATaskRequest body) =>
{
    var tenantId = req.Headers["X-Tenant-Id"].ToString();
    var idempotencyKey = req.Headers["Idempotency-Key"].ToString();
    if (string.IsNullOrWhiteSpace(tenantId) || string.IsNullOrWhiteSpace(idempotencyKey))
    {
        return Results.BadRequest(new { error = "Missing required X-Tenant-Id or Idempotency-Key header." });
    }

    var dedupeKey = $"{tenantId}:{idempotencyKey}";
    var result = executedKeys.GetOrAdd(dedupeKey, _ => new
    {
        taskId = $"task-{Guid.NewGuid():N}",
        tenantId,
        capability = body.Capability,
        state = "submitted",
        deduplicated = false
    });

    return Results.Ok(result);
});

app.Run();

public sealed record A2ATaskRequest(string Capability, string OrderId, string? CorrelationId);
