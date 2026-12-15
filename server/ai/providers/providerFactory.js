const { GeminiProvider } = require("./gemini.provider");
const { OpenRouterProvider } = require("./openrouter.provider");
const { GroqProvider } = require("./groq.provider");
const { BaseProvider } = require("./base.provider");

class FallbackProvider extends BaseProvider {
  constructor(primary, fallbacks, onProviderUsed = null) {
    super(primary.name);
    this.primary = primary;
    this.fallbacks = fallbacks;
    this.lastUsedProviderName = primary.name;
    this.onProviderUsed = onProviderUsed;
  }

  async invoke(prompt, schema = null) {
    const providers = [this.primary, ...(this.fallbacks || [])];
    let lastError = null;

    for (const provider of providers) {
      if (!provider) continue;
      try {
        console.log(`[ORCHESTRATION] Invoking provider: ${provider.name}`);
        const result = await provider.invoke(prompt, schema);
        this.lastUsedProviderName = provider.name;
        if (this.onProviderUsed) {
          this.onProviderUsed(provider.name);
        }
        return result;
      } catch (error) {
        lastError = error;
        console.warn(`[ORCHESTRATION] Provider [${provider.name}] failed: ${error.message}. Trying next fallback...`);
      }
    }

    console.error(`[FAILOVER] All configured AI providers failed. Last error: ${lastError?.message}`);
    throw lastError || new Error("All AI providers failed.");
  }
}

class ProviderFactory {
  static lastActiveProviderByKey = new Map();

  static _hasUsableKey(key) {
    return Boolean(key && key !== "YOUR_API_KEY_HERE" && key !== "mock-key-for-development");
  }

  static _resolveModel(modelEnvKey, defaultName) {
    return process.env[modelEnvKey] || defaultName;
  }

  static _buildChain(modelEnvKey = "RECOMMENDATION_MODEL") {
    const configuredProvider = process.env.AI_PROVIDER || "gemini";

    const geminiKey = process.env.GEMINI_API_KEY;
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    const geminiModel = this._resolveModel(
      modelEnvKey,
      modelEnvKey === "MEETING_MODEL" ? "gemini-2.5-flash-lite" : "gemini-2.5-flash"
    );
    const openrouterModel = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
    const groqModel = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

    const candidates = {
      gemini: this._hasUsableKey(geminiKey) ? () => new GeminiProvider(geminiKey, geminiModel) : null,
      openrouter: this._hasUsableKey(openrouterKey) ? () => new OpenRouterProvider(openrouterKey, openrouterModel) : null,
      groq: this._hasUsableKey(groqKey) ? () => new GroqProvider(groqKey, groqModel) : null
    };

    if (configuredProvider === "demo") {
      throw new Error("Demo Mode / Mock Provider is disabled. Only AI Providers are allowed.");
    }

    const order =
      configuredProvider === "openrouter"
        ? ["openrouter", "gemini", "groq"]
        : configuredProvider === "groq"
          ? ["groq", "gemini", "openrouter"]
          : ["gemini", "openrouter", "groq"];

    const instantiated = order
      .map((name) => (candidates[name] ? candidates[name]() : null))
      .filter(Boolean);

    if (instantiated.length === 0) {
      throw new Error(
        "No active AI providers configured. Please set GEMINI_API_KEY, OPENROUTER_API_KEY, or GROQ_API_KEY in your .env."
      );
    }

    const [primary, ...chain] = instantiated;
    return { primary, chain };
  }

  static getProvider(modelEnvKey = "RECOMMENDATION_MODEL") {
    const { primary, chain } = this._buildChain(modelEnvKey);
    this.lastActiveProviderByKey.set(modelEnvKey, primary.name);

    console.log(`ProviderFactory: Primary [${primary.name}], Failover Chain [${chain.map(p => p.name).join(" -> ")}]`);
    return new FallbackProvider(primary, chain, (usedName) => {
      this.lastActiveProviderByKey.set(modelEnvKey, usedName);
    });
  }

  static getProviderName(modelEnvKey = "RECOMMENDATION_MODEL") {
    if (this.lastActiveProviderByKey.has(modelEnvKey)) {
      return this.lastActiveProviderByKey.get(modelEnvKey);
    }

    try {
      const { primary } = this._buildChain(modelEnvKey);
      return primary.name;
    } catch {
      const configured = process.env.AI_PROVIDER || "gemini";
      return `${configured} (unconfigured)`;
    }
  }
}

module.exports = { ProviderFactory, FallbackProvider };
