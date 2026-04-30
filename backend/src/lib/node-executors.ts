/**
 * Node Executor Functions
 * Handles execution of different node types via Trigger.dev tasks
 */

import { NodeExecutionResult, NodeType } from './schema';
import { generateLLMResponse, generateLLMResponseImpl } from '@/triggers/llm';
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
    console.log(`[LLM Executor] Triggering Trigger.dev task for node ${nodeId}`);
    console.log(`[LLM Executor] Inputs:`, inputs);

    // Trigger Trigger.dev task and wait for result
    const handle = await generateLLMResponse.triggerAndWait({
      systemPrompt: inputs.systemPrompt,
      userMessage: inputs.userMessage || '',
      images: inputs.images || [],
    });

    console.log(`[LLM Executor] Task handle:`, handle);

    const duration = Date.now() - startTime;

    // Check task result
    if (handle.ok && handle.output) {
      const taskOutput = handle.output;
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
        const errorMsg = !taskOutput.success && 'error' in taskOutput ? (taskOutput as { error: string }).error : 'LLM task failed';
        console.error(`[LLM Executor] Task error:`, errorMsg);
        return {
          nodeId,
          nodeType: 'runLLM',
          status: 'failed',
          errorMessage: errorMsg,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      throw new Error('Task execution failed');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[LLM Executor] Trigger.dev task failed:`, errorMessage);

    // Fallback to direct implementation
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
      status: 'failed',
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
    console.log(`[Crop Executor] Triggering Trigger.dev task for node ${nodeId}`);
    console.log(`[Crop Executor] Inputs:`, inputs);

    // Trigger Trigger.dev task and wait for result
    const handle = await cropImageTask.triggerAndWait({
      imageUrl: inputs.imageUrl || '',
      xPercent: inputs.xPercent,
      yPercent: inputs.yPercent,
      widthPercent: inputs.widthPercent,
      heightPercent: inputs.heightPercent,
    });

    console.log(`[Crop Executor] Task handle:`, handle);

    const duration = Date.now() - startTime;

    if (handle.ok && handle.output) {
      const taskResult = handle.output;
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
        const errorMsg = !taskResult.success && 'error' in taskResult ? (taskResult as { error: string }).error : 'Crop task failed';
        return {
          nodeId,
          nodeType: 'cropImage',
          status: 'failed',
          errorMessage: errorMsg,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      throw new Error('Task execution failed');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[Crop Executor] Trigger.dev task failed:`, errorMessage);

    // Fallback to direct implementation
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
      status: 'failed',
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
    console.log(`[Extract Executor] Triggering Trigger.dev task for node ${nodeId}`);
    console.log(`[Extract Executor] Inputs:`, inputs);

    // Trigger Trigger.dev task and wait for result
    const handle = await extractFrameTask.triggerAndWait({
      videoUrl: inputs.videoUrl || '',
      timestamp: inputs.timestamp,
    });

    console.log(`[Extract Executor] Task handle:`, handle);

    const duration = Date.now() - startTime;

    if (handle.ok && handle.output) {
      const taskResult = handle.output;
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
        const errorMsg = !taskResult.success && 'error' in taskResult ? (taskResult as { error: string }).error : 'Extract frame task failed';
        return {
          nodeId,
          nodeType: 'extractFrame',
          status: 'failed',
          errorMessage: errorMsg,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      throw new Error('Task execution failed');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    console.error(`[Extract Executor] Trigger.dev task failed:`, errorMessage);

    // Fallback to direct implementation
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
      status: 'failed',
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
  nodeType: NodeType,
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
      status: 'failed',
      errorMessage,
      duration: 0,
      startTime: new Date(),
      endTime: new Date(),
    };
  }
}
