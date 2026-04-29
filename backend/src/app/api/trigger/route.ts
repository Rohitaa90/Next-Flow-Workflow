import { NextRequest, NextResponse } from 'next/server';
import { generateLLMResponseImpl, generateLLMResponse } from '@/triggers/llm';
import { cropImageTask } from '@/triggers/crop-image';
import { extractFrameTask } from '@/triggers/extract-frame';
import { getAIProvider, getProviderInfo } from '@/lib/ai-provider';
import { withAuthAndErrorHandling, successResponse } from '@/lib/auth-helpers';

interface TriggerRequest {
  taskType: 'llm' | 'crop' | 'extract-frame';
  input: any;
  mode?: 'direct' | 'queue'; // 'direct' = immediate response, 'queue' = background job
}

// Handle CORS preflight
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as TriggerRequest;
    const { taskType, input, mode = 'direct' } = body; // Default to 'direct' for real-time

    // Log provider info for LLM tasks
    if (taskType === 'llm') {
      console.log(`[Trigger API] ${getProviderInfo()} (mode: ${mode})`);
    }

    let result;

    // REAL-TIME DIRECT EXECUTION
    if (mode === 'direct') {
      switch (taskType) {
        case 'llm':
          result = await generateLLMResponseImpl(input);
          break;
        case 'crop':
          // For crop, use direct implementation if available
          result = await cropImageTask.trigger(input);
          break;
        case 'extract-frame':
          // For extract-frame, use direct implementation if available
          result = await extractFrameTask.trigger(input);
          break;
        default:
          return NextResponse.json(
            { success: false, error: 'Unknown task type' },
            { 
              status: 400,
              headers: { 'Access-Control-Allow-Origin': '*' },
            }
          );
      }
    } 
    // QUEUED BACKGROUND EXECUTION (Trigger.dev)
    else if (mode === 'queue') {
      switch (taskType) {
        case 'llm':
          result = await generateLLMResponse.trigger(input);
          break;
        case 'crop':
          result = await cropImageTask.trigger(input);
          break;
        case 'extract-frame':
          result = await extractFrameTask.trigger(input);
          break;
        default:
          return NextResponse.json(
            { success: false, error: 'Unknown task type' },
            { 
              status: 400,
              headers: { 'Access-Control-Allow-Origin': '*' },
            }
          );
      }
    } 
    else {
      return NextResponse.json(
        { success: false, error: 'Invalid mode. Use "direct" or "queue"' },
        { 
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' },
        }
      );
    }

    return NextResponse.json({
      success: true,
      data: result,
      taskType,
      mode,
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  } catch (error) {
    console.error('[Trigger API Error]', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Trigger execution failed',
      },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}
