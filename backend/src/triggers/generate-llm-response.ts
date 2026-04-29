import { task } from '@trigger.dev/sdk/v3';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface LLMTaskInput {
  systemPrompt?: string;
  userMessage: string;
  model?: string;
}

/**
 * EXPORTED: Actual LLM generation implementation
 * Can be called directly or via Trigger.dev task
 */
export async function generateLLMResponseImpl(input: LLMTaskInput) {
  const { systemPrompt = '', userMessage, model = 'gemini-2.5-flash' } = input;

  try {
    console.log('[LLM] Starting generation with model:', model);

    // Check if API key is available
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.warn('[LLM] API key not configured, returning mock response');
      return {
        success: true,
        output: 'Mock LLM response (API key not configured)',
        message: 'API key not configured',
        model,
        mockMode: true,
      };
    }

    const client = new GoogleGenerativeAI(apiKey);
    const generativeModel = client.getGenerativeModel({ model });

    // Construct message with system prompt if provided
    const fullMessage = systemPrompt ? `${systemPrompt}\n\n${userMessage}` : userMessage;

    console.log('[LLM] Calling API with message:', fullMessage.substring(0, 100) + '...');

    const result = await generativeModel.generateContent(fullMessage);
    const response = result.response;
    const text = response.text();

    console.log('[LLM] Generation completed successfully');

    return {
      success: true,
      output: text,
      message: 'Successfully generated LLM response',
      model,
      mockMode: false,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'LLM generation failed';
    console.error('[LLM] Error:', errorMessage);

    return {
      success: false,
      error: errorMessage,
      output: null,
      message: 'LLM generation failed',
      mockMode: false,
    };
  }
}

/**
 * Trigger.dev task wrapper
 * Use for async queueing via Trigger.dev
 */
export const generateLLMResponseTask = task({
  id: 'generate-llm-response',
  run: async (input: LLMTaskInput) => {
    return generateLLMResponseImpl(input);
  },
});
