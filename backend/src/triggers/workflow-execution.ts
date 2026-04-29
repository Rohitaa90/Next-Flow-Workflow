import { task } from "@trigger.dev/sdk";
import { generateLLMResponse } from './llm';
import { cropImageTask } from './crop-image';
import { extractFrameTask } from './extract-frame';
import { prisma } from '@/lib/prisma';

interface WorkflowExecutionInput {
  workflowId: string;
  runId: string;
  executionLevels: Array<{
    level: number;
    nodes: Array<{
      nodeId: string;
      nodeType: string;
      inputs: Record<string, any>;
    }>;
  }>;
}

interface NodeExecutionResult {
  nodeId: string;
  nodeType: string;
  status: 'success' | 'error' | 'skipped';
  output?: any;
  errorMessage?: string;
  duration: number;
  startTime: Date;
  endTime: Date;
}

/**
 * Main Workflow Execution Task (Trigger.dev v4)
 * Orchestrates execution of all nodes with parallel execution support
 */
export const executeWorkflow = task({
  id: 'execute-workflow',
  run: async (input: WorkflowExecutionInput) => {
    console.log(`[Workflow Task] Starting execution for workflow ${input.workflowId}, run ${input.runId}`);
    
    const allResults: NodeExecutionResult[] = [];
    const nodeOutputs = new Map<string, any>();
    const workflowStartTime = Date.now();

    try {
      // Execute each level sequentially, but nodes within level in parallel
      for (const level of input.executionLevels) {
        console.log(`[Workflow Task] Executing level ${level.level} with ${level.nodes.length} nodes`);
        
        // Separate input nodes from processing nodes
        const inputNodes = level.nodes.filter(n => 
          ['textInput', 'uploadImage', 'uploadVideo'].includes(n.nodeType)
        );
        const processingNodes = level.nodes.filter(n => 
          !['textInput', 'uploadImage', 'uploadVideo'].includes(n.nodeType)
        );

        // Execute input nodes immediately (no tasks)
        const inputResults: NodeExecutionResult[] = [];
        for (const node of inputNodes) {
          const resolvedInputs = resolveInputs(node.inputs, nodeOutputs);
          const result = await executeInputNode(node.nodeId, node.nodeType, resolvedInputs);
          inputResults.push(result);
          if (result.status === 'success' && result.output) {
            nodeOutputs.set(result.nodeId, result.output);
          }
        }

        // Execute processing nodes sequentially (Trigger.dev v4 limitation)
        // .trigger() + .wait() pattern doesn't work as expected in v4
        const processingResults: NodeExecutionResult[] = [];
        
        for (const node of processingNodes) {
          const resolvedInputs = resolveInputs(node.inputs, nodeOutputs);
          const result = await executeProcessingNodeDirect(node.nodeId, node.nodeType, resolvedInputs);
          processingResults.push(result);
          
          // Store output immediately
          if (result.status === 'success' && result.output) {
            nodeOutputs.set(result.nodeId, result.output);
          }
        }
        
        // Store outputs from processing nodes
        for (const result of processingResults) {
          if (result.status === 'success' && result.output) {
            nodeOutputs.set(result.nodeId, result.output);
          }
        }

        // Combine all results
        const levelResults = [...inputResults, ...processingResults];
        allResults.push(...levelResults);

        // Save results to database after each level
        for (const result of levelResults) {
          await prisma.nodeResult.create({
            data: {
              runId: input.runId,
              nodeId: result.nodeId,
              nodeType: result.nodeType,
              status: result.status,
              output: result.output,
              errorMessage: result.errorMessage,
              duration: result.duration,
              executionLevel: level.level,
              startTime: result.startTime,
              endTime: result.endTime,
            },
          });
        }

        console.log(`[Workflow Task] Level ${level.level} completed`);
      }

      const workflowDuration = Date.now() - workflowStartTime;
      const hasFailures = allResults.some(r => r.status === 'error');
      const overallStatus = hasFailures ? 'failed' : 'success';

      // Update workflow run status
      await prisma.workflowRun.update({
        where: { id: input.runId },
        data: {
          status: overallStatus,
          endTime: new Date(),
          duration: workflowDuration,
          errorMessage: hasFailures ? 'One or more nodes failed' : null,
        },
      });

      console.log(`[Workflow Task] Workflow execution completed successfully`);
      
      return {
        success: true,
        results: allResults,
        outputs: Object.fromEntries(nodeOutputs),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Workflow execution failed';
      console.error(`[Workflow Task] Error:`, errorMessage);
      
      // Update workflow run with error
      await prisma.workflowRun.update({
        where: { id: input.runId },
        data: {
          status: 'failed',
          endTime: new Date(),
          duration: Date.now() - workflowStartTime,
          errorMessage,
        },
      });

      return {
        success: false,
        error: errorMessage,
        results: allResults,
      };
    }
  },
});

/**
 * Resolve inputs by replacing node references with actual outputs
 */
function resolveInputs(
  inputs: Record<string, any>,
  nodeOutputs: Map<string, any>
): Record<string, any> {
  const resolved: Record<string, any> = { ...inputs };
  
  // If inputs contain references to other nodes, resolve them
  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === 'string' && value.startsWith('node:')) {
      const nodeId = value.substring(5);
      if (nodeOutputs.has(nodeId)) {
        resolved[key] = nodeOutputs.get(nodeId);
      }
    }
  }
  
  return resolved;
}

/**
 * Execute input nodes (no Trigger.dev task needed)
 */
async function executeInputNode(
  nodeId: string,
  nodeType: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    console.log(`[Workflow Task] Executing input node ${nodeId} of type ${nodeType}`);

    if (nodeType === 'textInput') {
      const textValue = inputs.value || inputs.label || '';
      return {
        nodeId,
        nodeType,
        status: 'success',
        output: textValue,
        duration: Date.now() - startTime,
        startTime: new Date(startTime),
        endTime: new Date(),
      };
    }

    if (nodeType === 'uploadImage') {
      const imageUrl = inputs.value || '';
      if (!imageUrl) {
        return {
          nodeId,
          nodeType,
          status: 'error',
          errorMessage: 'No image uploaded',
          duration: Date.now() - startTime,
          startTime: new Date(startTime),
          endTime: new Date(),
        };
      }
      return {
        nodeId,
        nodeType,
        status: 'success',
        output: imageUrl,
        duration: Date.now() - startTime,
        startTime: new Date(startTime),
        endTime: new Date(),
      };
    }

    if (nodeType === 'uploadVideo') {
      const videoUrl = inputs.value || '';
      if (!videoUrl) {
        return {
          nodeId,
          nodeType,
          status: 'error',
          errorMessage: 'No video uploaded',
          duration: Date.now() - startTime,
          startTime: new Date(startTime),
          endTime: new Date(),
        };
      }
      return {
        nodeId,
        nodeType,
        status: 'success',
        output: videoUrl,
        duration: Date.now() - startTime,
        startTime: new Date(startTime),
        endTime: new Date(),
      };
    }

    throw new Error(`Unknown input node type: ${nodeType}`);
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return {
      nodeId,
      nodeType,
      status: 'error',
      errorMessage,
      duration,
      startTime: new Date(Date.now() - duration),
      endTime: new Date(),
    };
  }
}

/**
 * Execute processing node directly with triggerAndWait
 */
async function executeProcessingNodeDirect(
  nodeId: string,
  nodeType: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    console.log(`[Workflow Task] Executing processing node ${nodeId} of type ${nodeType}`);

    let taskHandle;

    switch (nodeType) {
      case 'runLLM':
        taskHandle = await generateLLMResponse.triggerAndWait({
          systemPrompt: inputs.systemPrompt,
          userMessage: inputs.userMessage || '',
          images: inputs.images || [],
        });
        break;

      case 'cropImage':
        taskHandle = await cropImageTask.triggerAndWait({
          imageUrl: inputs.imageUrl || '',
          xPercent: inputs.xPercent,
          yPercent: inputs.yPercent,
          widthPercent: inputs.widthPercent,
          heightPercent: inputs.heightPercent,
        });
        break;

      case 'extractFrame':
        taskHandle = await extractFrameTask.triggerAndWait({
          videoUrl: inputs.videoUrl || '',
          timestamp: inputs.timestamp,
        });
        break;

      default:
        throw new Error(`Unknown processing node type: ${nodeType}`);
    }

    const duration = Date.now() - startTime;

    // Check task result
    if (taskHandle.ok && taskHandle.output) {
      const taskOutput = taskHandle.output;
      
      if (taskOutput.success) {
        console.log(`[Workflow Task] Node ${nodeId} succeeded`);
        return {
          nodeId,
          nodeType,
          status: 'success',
          output: taskOutput.output,
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      } else {
        console.error(`[Workflow Task] Node ${nodeId} failed:`, taskOutput.error);
        return {
          nodeId,
          nodeType,
          status: 'error',
          errorMessage: taskOutput.error || 'Task failed',
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      throw new Error(taskHandle.error || 'Task execution failed');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    console.error(`[Workflow Task] Node ${nodeId} error:`, errorMessage);
    
    return {
      nodeId,
      nodeType,
      status: 'error',
      errorMessage,
      duration,
      startTime: new Date(Date.now() - duration),
      endTime: new Date(),
    };
  }
}
