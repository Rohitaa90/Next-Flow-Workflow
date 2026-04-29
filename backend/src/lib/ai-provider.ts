/**
 * AI Provider Configuration System
 * Allows switching between Grok, Gemini, and Groq via AI_PROVIDER env variable
 */

export type AIProviderType = "gemini" | "grok" | "groq";

export interface AIProviderConfig {
  type: AIProviderType;
  apiKey: string;
  model: string;
  name: string;
}

export function getAIProvider(): AIProviderConfig {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase() as AIProviderType;

  if (provider === "groq") {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY environment variable is not set");
    }
    return {
      type: "groq",
      apiKey,
      model: "openai/gpt-oss-120b",
      name: "Groq - GPT-OSS 120B (OpenAI)",
    };
  }

  if (provider === "grok") {
    const apiKey = process.env.GROK_API_KEY;
    if (!apiKey) {
      throw new Error("GROK_API_KEY environment variable is not set");
    }
    return {
      type: "grok",
      apiKey,
      model: "grok-2",
      name: "Grok 2 (xAI)",
    };
  }

  // Default to Gemini
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY environment variable is not set");
  }
  return {
    type: "gemini",
    apiKey,
    model: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
  };
}

export function getProviderInfo(): string {
  const provider = getAIProvider();
  return `Using AI Provider: ${provider.name} (${provider.model})`;
}
