import { task } from "@trigger.dev/sdk";
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getAIProvider } from '../lib/ai-provider';

interface LLMTaskInput {
  systemPrompt?: string;
  userMessage: string;
  images?: string[];
}

/**
 * EXPORTED: Actual LLM response implementation
 * Can be called directly or via Trigger.dev task
 */
export async function generateLLMResponseImpl(input: LLMTaskInput) {
  try {
    console.log('[LLM Task] Starting with input:', input);
    const provider = getAIProvider();
    console.log('[LLM Task] Provider:', provider.name);

    // Route to appropriate provider
    let result;
    if (provider.type === 'groq') {
      console.log('[LLM Task] Calling Groq API');
      result = await callGroqAPI(input, provider);
    } else if (provider.type === 'grok') {
      console.log('[LLM Task] Calling Grok API');
      result = await callGrokAPI(input, provider);
    } else {
      console.log('[LLM Task] Calling Gemini API');
      result = await callGeminiAPI(input, provider);
    }

    console.log('[LLM Task] Result:', result);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[LLM Task] Error:', errorMessage);
    return {
      success: false,
      error: errorMessage,
      output: null,
    };
  }
}

/**
 * Trigger.dev task wrapper
 * Use for async queueing via Trigger.dev
 */
export const generateLLMResponse = task({
  id: 'generate-llm-response',
  run: async (input: LLMTaskInput) => {
    return generateLLMResponseImpl(input);
  },
});

/**
 * Call Gemini API for LLM response
 */
async function callGeminiAPI(input: LLMTaskInput, provider: any) {
  const client = new GoogleGenerativeAI(provider.apiKey);
  const model = client.getGenerativeModel({ model: provider.model });

  // Build content array
  const content: any[] = [];

  // Add system prompt if provided
  if (input.systemPrompt) {
    content.push({
      role: 'user',
      parts: [{ text: input.systemPrompt }],
    });
  }

  // Add user message
  const userParts: any[] = [{ text: input.userMessage }];

  // Add images if provided
  if (input.images && input.images.length > 0) {
    for (const imageUrl of input.images) {
      const response = await fetch(imageUrl);
      const buffer = await response.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      const mimeType = response.headers.get('content-type') || 'image/jpeg';

      userParts.push({
        inlineData: {
          mimeType,
          data: base64,
        },
      });
    }
  }

  content.push({
    role: 'user',
    parts: userParts,
  });

  // Call Gemini API
  const result = await model.generateContent({
    contents: content,
  });

  const response = result.response.text();

  // Safely access usageMetadata (may not exist in all response types)
  const usageMetadata = (result.response as any).usageMetadata;

  return {
    success: true,
    output: response,
    model: provider.model,
    inputTokens: usageMetadata?.promptTokenCount || 0,
    outputTokens: usageMetadata?.candidatesTokenCount || 0,
  };
}

/**
 * Call Grok API for LLM response
 */
async function callGrokAPI(input: LLMTaskInput, provider: any) {
  const endpoint = 'https://api.x.ai/v1/chat/completions';

  // Build message content
  const content: Array<any> = [];

  if (input.systemPrompt) {
    content.push({
      type: 'text',
      text: input.systemPrompt,
    });
  }

  content.push({
    type: 'text',
    text: input.userMessage,
  });

  // Add images if present
  if (input.images && input.images.length > 0) {
    for (const imageUrl of input.images) {
      const response = await fetch(imageUrl);
      const buffer = await response.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      const mimeType = response.headers.get('content-type') || 'image/jpeg';

      content.push({
        type: 'image_url',
        image_url: {
          url: `data:${mimeType};base64,${base64}`,
        },
      });
    }
  }

  const grokResponse = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [
        {
          role: 'user',
          content: content,
        },
      ],
      temperature: 0.7,
    }),
  });

  if (!grokResponse.ok) {
    const error = await grokResponse.json();
    throw new Error(error.error?.message || `Grok API error: ${grokResponse.statusText}`);
  }

  const data = await grokResponse.json();

  return {
    success: true,
    output: data.choices[0]?.message?.content || '',
    model: provider.model,
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
  };
}

/**
 * Call Groq API for LLM response
 * Groq provides ultra-fast inference with various open-source models
 */
async function callGroqAPI(input: LLMTaskInput, provider: any) {
  const endpoint = 'https://api.groq.com/openai/v1/chat/completions';

  console.log('[Groq] Endpoint:', endpoint);
  console.log('[Groq] Model:', provider.model);
  console.log('[Groq] API Key present:', !!provider.apiKey);

  // Build message content - Groq supports text only (no native images)
  // Convert images to text description if needed
  const content: string[] = [];

  if (input.systemPrompt) {
    content.push(input.systemPrompt);
  }

  content.push(input.userMessage);

  // If images are provided, note that we're converting them
  if (input.images && input.images.length > 0) {
    content.push(`[Note: ${input.images.length} image(s) provided but Groq models process text only]`);
  }

  const fullMessage = content.join('\n');

  console.log('[Groq] Request body:', JSON.stringify({
    model: provider.model,
    messages: [{ role: 'user', content: fullMessage }],
    temperature: 0.7,
    max_tokens: 2048,
  }));

  const groqResponse = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [
        {
          role: 'user',
          content: fullMessage,
        },
      ],
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  console.log('[Groq] Response status:', groqResponse.status);

  if (!groqResponse.ok) {
    const error = await groqResponse.json();
    console.error('[Groq] API Error:', error);
    const errorMsg = error?.error?.message || error?.message || `Groq API error: ${groqResponse.statusText}`;
    throw new Error(errorMsg);
  }

  const data = await groqResponse.json();

  console.log('[Groq] Success response:', data);

  return {
    success: true,
    output: data.choices[0]?.message?.content || '',
    model: provider.model,
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
  };
}
