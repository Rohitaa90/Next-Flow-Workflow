/**
 * Node Executor Functions
 * Handles execution of different node types via Trigger.dev tasks
 */

import { NodeExecutionResult } from './schema';
import { generateLLMResponseTask, generateLLMResponseImpl } from '@/triggers/generate-llm-response';
import { cropImageTask, cropImageImpl } from '@/triggers/crop-image';
import { extractFrameTask, extractFrameImpl } from '@/triggers/extract-frame';

/**
 * Execute LLM Node
 */
export async function executeLLMNode(
  nodeId: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    console.log(`[LLM Executor] Starting Trigger.dev task for node ${nodeId}`);
    console.log(`[LLM Executor] Inputs:`, inputs);

    // Queue task via Trigger.dev
    const taskOutput = await generateLLMResponseTask.trigger({
      systemPrompt: inputs.systemPrompt,
      userMessage: inputs.userMessage || '',
    });

    console.log(`[LLM Executor] Task output:`, taskOutput);

    const duration = Date.now() - startTime;

    // taskOutput should now be the actual result from the LLM task
    if (taskOutput && typeof taskOutput === 'object' && 'success' in taskOutput) {
      if (taskOutput.success) {
        console.log(`[LLM Executor] Success:`, taskOutput.output);
        return {
          nodeId,
          nodeType: 'runLLM',
          status: 'success',
          output: taskOutput.output,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      } else {
        const errorMsg = taskOutput.error || 'LLM task failed';
        console.error(`[LLM Executor] Task error:`, errorMsg);
        return {
          nodeId,
          nodeType: 'runLLM',
          status: 'error',
          errorMessage: errorMsg,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      // Unexpected response format
      console.warn(`[LLM Executor] Unexpected response format:`, taskOutput);
      return {
        nodeId,
        nodeType: 'runLLM',
        status: 'error',
        errorMessage: `Unexpected task response: ${JSON.stringify(taskOutput)}`,
        duration,
        startTime: new Date(Date.now() - duration),
        endTime: new Date(),
      };
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[LLM Executor] Task execution failed:`, errorMessage, error);

    // Fallback to direct implementation if Trigger.dev task fails
    console.log(`[LLM Executor] Falling back to direct implementation...`);
    try {
      const fallbackOutput = await generateLLMResponseImpl({
        systemPrompt: inputs.systemPrompt,
        userMessage: inputs.userMessage || '',
        images: inputs.images || [],
      });

      if (fallbackOutput.success) {
        console.log(`[LLM Executor] Fallback success`);
        return {
          nodeId,
          nodeType: 'runLLM',
          status: 'success',
          output: fallbackOutput.output,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } catch (fallbackError) {
      console.error(`[LLM Executor] Fallback also failed:`, fallbackError);
    }

    return {
      nodeId,
      nodeType: 'runLLM',
      status: 'error',
      errorMessage,
      duration,
      startTime: new Date(Date.now() - duration),
      endTime: new Date(),
    };
  }
}

/**
 * Execute Crop Image Node
 */
export async function executeCropImageNode(
  nodeId: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    console.log(`[Crop Executor] Starting Trigger.dev task for node ${nodeId}`);
    console.log(`[Crop Executor] Inputs:`, inputs);

    // Queue task via Trigger.dev
    const taskResult = await cropImageTask.trigger({
      imageUrl: inputs.imageUrl || '',
      xPercent: inputs.xPercent,
      yPercent: inputs.yPercent,
      widthPercent: inputs.widthPercent,
      heightPercent: inputs.heightPercent,
    });

    console.log(`[Crop Executor] Task result:`, taskResult);

    const duration = Date.now() - startTime;

    if (taskResult.success) {
      return {
        nodeId,
        nodeType: 'cropImage',
        status: 'success',
        output: taskResult.output,
        duration,
        startTime: new Date(Date.now() - duration),
        endTime: new Date(),
      };
    } else {
      return {
        nodeId,
        nodeType: 'cropImage',
        status: 'error',
        errorMessage: taskResult.error || 'Crop task failed',
        duration,
        startTime: new Date(Date.now() - duration),
        endTime: new Date(),
      };
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[Crop Executor] Task execution failed:`, errorMessage);

    // Fallback to direct implementation if Trigger.dev task fails
    console.log(`[Crop Executor] Falling back to direct implementation...`);
    try {
      const fallbackResult = await cropImageImpl({
        imageUrl: inputs.imageUrl || '',
        xPercent: inputs.xPercent,
        yPercent: inputs.yPercent,
        widthPercent: inputs.widthPercent,
        heightPercent: inputs.heightPercent,
      });

      if (fallbackResult.success) {
        console.log(`[Crop Executor] Fallback success`);
        return {
          nodeId,
          nodeType: 'cropImage',
          status: 'success',
          output: fallbackResult.output,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } catch (fallbackError) {
      console.error(`[Crop Executor] Fallback also failed:`, fallbackError);
    }

    return {
      nodeId,
      nodeType: 'cropImage',
      status: 'error',
      errorMessage,
      duration,
      startTime: new Date(Date.now() - duration),
      endTime: new Date(),
    };
  }
}

/**
 * Execute Extract Frame Node
 */
export async function executeExtractFrameNode(
  nodeId: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    console.log(`[Extract Executor] Starting Trigger.dev task for node ${nodeId}`);
    console.log(`[Extract Executor] Inputs:`, inputs);

    // Queue task via Trigger.dev
    const taskResult = await extractFrameTask.trigger({
      videoUrl: inputs.videoUrl || '',
      timestamp: inputs.timestamp,
    });

    console.log(`[Extract Executor] Task result:`, taskResult);

    const duration = Date.now() - startTime;

    if (taskResult.success) {
      return {
        nodeId,
        nodeType: 'extractFrame',
        status: 'success',
        output: taskResult.output,
        duration,
        startTime: new Date(Date.now() - duration),
        endTime: new Date(),
      };
    } else {
      return {
        nodeId,
        nodeType: 'extractFrame',
        status: 'error',
        errorMessage: taskResult.error || 'Extract frame task failed',
        duration,
        startTime: new Date(Date.now() - duration),
        endTime: new Date(),
      };
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[Extract Executor] Task execution failed:`, errorMessage);

    // Fallback to direct implementation if Trigger.dev task fails
    console.log(`[Extract Executor] Falling back to direct implementation...`);
    try {
      const fallbackResult = await extractFrameImpl({
        videoUrl: inputs.videoUrl || '',
        timestamp: inputs.timestamp,
      });

      if (fallbackResult.success) {
        console.log(`[Extract Executor] Fallback success`);
        return {
          nodeId,
          nodeType: 'extractFrame',
          status: 'success',
          output: fallbackResult.output,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } catch (fallbackError) {
      console.error(`[Extract Executor] Fallback also failed:`, fallbackError);
    }

    return {
      nodeId,
      nodeType: 'extractFrame',
      status: 'error',
      errorMessage,
      duration,
      startTime: new Date(Date.now() - duration),
      endTime: new Date(),
    };
  }
}

/**
 * Generic Node Executor with Fallback Support
 * Handles execution of any node type with automatic fallback logic
 */
export async function executeNodeWithFallback(
  nodeId: string,
  nodeType: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  try {
    console.log(`[Executor] Executing node ${nodeId} of type ${nodeType}`);

    // Route to appropriate executor based on node type
    switch (nodeType) {
      case 'runLLM':
        return await executeLLMNode(nodeId, inputs);
      case 'cropImage':
        return await executeCropImageNode(nodeId, inputs);
      case 'extractFrame':
        return await executeExtractFrameNode(nodeId, inputs);
      default:
        throw new Error(`Unknown node type: ${nodeType}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Node execution failed';
    console.error(`[Executor] Error executing node ${nodeId}:`, errorMessage);

    return {
      nodeId,
      nodeType,
      status: 'error',
      errorMessage,
      duration: 0,
      startTime: new Date(),
      endTime: new Date(),
    };
  }
}
