const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const {
  buildGraph,
  routePlanner,
  routeRecommendation
} = require("../ai/orchestrator/langGraphWorkflow");
const { ProviderFactory, FallbackProvider } = require("../ai/providers/providerFactory");
const { BaseProvider } = require("../ai/providers/base.provider");

describe("LangGraph routing & ProviderFactory failover attribution", () => {
  const envBackup = {
    AI_PROVIDER: process.env.AI_PROVIDER,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY
  };

  beforeEach(() => {
    ProviderFactory.lastActiveProviderByKey.clear();
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(envBackup)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
    ProviderFactory.lastActiveProviderByKey.clear();
  });

  it("routePlanner uses context_node (not nonexistent knowledge_node) and buildGraph compiles", () => {
    assert.deepEqual(routePlanner({}), ["meeting_node", "crm_node", "context_node"]);
    assert.deepEqual(routePlanner({ nextAgents: ["meeting_node"] }), ["meeting_node"]);

    const compiled = buildGraph();
    assert.ok(compiled);
    assert.ok(compiled.nodes.context_node, "context_node must exist in compiled graph");
    assert.equal(compiled.nodes.knowledge_node, undefined);
  });

  it("routeRecommendation routes based on confidence and retryCount bounds", () => {
    assert.equal(routeRecommendation({ recommendation: { confidence: 50 }, retryCount: 1 }), "planner_node");
    assert.equal(routeRecommendation({ recommendation: { confidence: 75 }, retryCount: 1 }), "memory_node");
    assert.equal(routeRecommendation({ recommendation: { confidence: 95 }, retryCount: 1 }), "memory_node");
    assert.equal(routeRecommendation({ recommendation: { confidence: 40 }, retryCount: 3 }), "memory_node");
  });

  it("FallbackProvider & ProviderFactory track actual failover provider name", async () => {
    class FailingProvider extends BaseProvider {
      async invoke() {
        throw new Error("Quota exceeded");
      }
    }
    class WorkingProvider extends BaseProvider {
      async invoke(prompt) {
        return { ok: true, prompt };
      }
    }

    let recorded = null;
    const fallback = new FallbackProvider(
      new FailingProvider("Gemini (gemini-2.5-flash)"),
      [new WorkingProvider("Groq (llama-3.1-8b-instant)")],
      (name) => {
        recorded = name;
      }
    );

    const out = await fallback.invoke("test prompt");
    assert.equal(out.ok, true);
    assert.equal(fallback.lastUsedProviderName, "Groq (llama-3.1-8b-instant)");
    assert.equal(recorded, "Groq (llama-3.1-8b-instant)");

    process.env.AI_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "test-openrouter-key";
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;

    const provider = ProviderFactory.getProvider("RECOMMENDATION_MODEL");
    assert.match(provider.name, /OpenRouter/);
    assert.match(ProviderFactory.getProviderName("RECOMMENDATION_MODEL"), /OpenRouter/);
  });
});

