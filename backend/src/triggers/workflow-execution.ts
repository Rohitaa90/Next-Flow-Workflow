import { task } from "@trigger.dev/sdk";
import { generateLLMResponse } from './llm';
import { cropImageImpl } from './crop-image';
import { extractFrameImpl } from './extract-frame';
import { prisma } from '@/lib/prisma';
import { WorkflowExecutionEngine } from '@/lib/workflow-engine';

interface WorkflowExecutionInput {
  workflowId: string;
  runId: string;
  executionLevels: Array<{
    level: number;
    nodes: Array<{
      nodeId: string;
      nodeType: string;
      nodeData: Record<string, any>;
    }>;
  }>;
  nodes: Array<any>;
  edges: Array<any>;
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
    const sanitizeId = (id: string) => String(id).replace(/[\n\r]/g, ' ');
    console.log(`[Workflow Task] Starting execution for workflow ${sanitizeId(input.workflowId)}, run ${sanitizeId(input.runId)}`);
    console.log(`[Workflow Task] Nodes:`, input.nodes.map((n: any) => ({ id: sanitizeId(n.id), type: sanitizeId(n.type) })));
    console.log(`[Workflow Task] Edges:`, input.edges.map((e: any) => ({ source: sanitizeId(e.source), target: sanitizeId(e.target) })));
    
    const allResults: NodeExecutionResult[] = [];
    const nodeOutputs = new Map<string, any>();
    const workflowStartTime = Date.now();

    try {
      // Create execution engine for input resolution
      const engine = new WorkflowExecutionEngine(input.nodes, input.edges);

      // Execute each level sequentially, but nodes within level in parallel
      for (const level of input.executionLevels) {
        const sanitizeLevel = (val: number) => String(val).replace(/[\n\r]/g, ' ');
        console.log(`[Workflow Task] Executing level ${sanitizeLevel(level.level)} with ${sanitizeLevel(level.nodes.length)} nodes`);
        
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
          const result = await executeInputNode(node.nodeId, node.nodeType, node.nodeData);
          inputResults.push(result);
          if (result.status === 'success' && result.output) {
            nodeOutputs.set(String(result.nodeId), result.output);
            const sanitizedNodeId = String(result.nodeId).replace(/[\n\r]/g, ' ');
          console.log(`[Workflow Task] Stored output for node ${sanitizedNodeId}:`, result.output.substring ? result.output.substring(0, 50) : result.output);
          }
        }

        // Execute processing nodes sequentially (Trigger.dev v4 limitation)
        const processingResults: NodeExecutionResult[] = [];
        
        for (const node of processingNodes) {
          // Resolve inputs using the engine with current node outputs
          const fullNode = input.nodes.find((n: any) => String(n.id) === String(node.nodeId));
          const sanitizedNodeId = String(node.nodeId).replace(/[\n\r]/g, ' ');
          const sanitizedNodeType = String(node.nodeType).replace(/[\n\r]/g, ' ');
          console.log(`[Workflow Task] Processing node ${sanitizedNodeId} (${sanitizedNodeType})`);
          console.log(`[Workflow Task] Full node found:`, fullNode ? `${String(fullNode.type).replace(/[\n\r]/g, ' ')}(${String(fullNode.id).replace(/[\n\r]/g, ' ')})` : 'NOT FOUND');
          console.log(`[Workflow Task] Current nodeOutputs:`, Array.from(nodeOutputs.keys()).map(k => String(k).replace(/[\n\r]/g, ' ')));
          
          if (!fullNode) {
            const sanitizeNotFound = (val: string) => String(val).replace(/[\n\r]/g, ' ');
            console.error(`[Workflow Task] Node ${sanitizeNotFound(node.nodeId)} not found in input.nodes`);
            continue;
          }
          
          // Convert nodeOutputs to previousResults format for resolveNodeInputs
          const previousResults = new Map<string, any>();
          for (const [nodeId, output] of nodeOutputs) {
            previousResults.set(nodeId, {
              nodeId,
              status: 'success',
              output,
            });
          }
          
          const resolvedInputs = engine.resolveNodeInputs(fullNode, input.nodes, input.edges, previousResults);
          const sanitizedNodeId2 = String(node.nodeId).replace(/[\n\r]/g, ' ');
          console.log(`[Workflow Task] Resolved inputs for ${sanitizedNodeId2}:`, resolvedInputs);
          
          const result = await executeProcessingNodeDirect(node.nodeId, node.nodeType, resolvedInputs);
          processingResults.push(result);
          
          // Store output immediately
          if (result.status === 'success' && result.output) {
            nodeOutputs.set(String(result.nodeId), result.output);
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

        const sanitizeLevelEnd = (val: number) => String(val).replace(/[\n\r]/g, ' ');
        console.log(`[Workflow Task] Level ${sanitizeLevelEnd(level.level)} completed`);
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

      console.log('[Workflow Task] Workflow execution completed successfully');
      
      return {
        success: true,
        results: allResults,
        outputs: Object.fromEntries(nodeOutputs),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Workflow execution failed';
      const sanitizeTaskErr = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.error(`[Workflow Task] Error: ${sanitizeTaskErr(errorMessage)}`);
      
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
 * Execute input nodes (no Trigger.dev task needed)
 */
async function executeInputNode(
  nodeId: string,
  nodeType: string,
  nodeData: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    const sanitizeInput = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[Workflow Task] Executing input node ${sanitizeInput(nodeId)} of type ${sanitizeInput(nodeType)}`);

    if (nodeType === 'textInput') {
      const textValue = nodeData?.value || nodeData?.label || '';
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
      const imageUrl = nodeData?.value || '';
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
      const videoUrl = nodeData?.value || '';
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
 * Execute processing node directly
 */
async function executeProcessingNodeDirect(
  nodeId: string,
  nodeType: string,
  inputs: Record<string, any>
): Promise<NodeExecutionResult> {
  const startTime = Date.now();

  try {
    const sanitizeProc = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[Workflow Task] Executing processing node ${sanitizeProc(nodeId)} of type ${sanitizeProc(nodeType)}`);
    console.log(`[Workflow Task] Node inputs:`, inputs);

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
        const cropResult = await cropImageImpl({
          imageUrl: inputs.imageUrl || '',
          xPercent: inputs.xPercent,
          yPercent: inputs.yPercent,
          widthPercent: inputs.widthPercent,
          heightPercent: inputs.heightPercent,
        });
        if (cropResult.success) {
          const duration = Date.now() - startTime;
          return {
            nodeId,
            nodeType,
            status: 'success',
            output: cropResult.output,
            duration,
            startTime: new Date(Date.now() - duration),
            endTime: new Date(),
          };
        } else {
          throw new Error(cropResult.error || 'Crop failed');
        }

      case 'extractFrame':
        const extractResult = await extractFrameImpl({
          videoUrl: inputs.videoUrl || '',
          timestamp: inputs.timestamp,
        });
        if (extractResult.success) {
          const duration = Date.now() - startTime;
          return {
            nodeId,
            nodeType,
            status: 'success',
            output: extractResult.output,
            duration,
            startTime: new Date(Date.now() - duration),
            endTime: new Date(),
          };
        } else {
          throw new Error(extractResult.error || 'Extract failed');
        }

      default:
        throw new Error(`Unknown processing node type: ${nodeType}`);
    }

    const duration = Date.now() - startTime;

    // Check task result (only for LLM)
    if (taskHandle && taskHandle.ok && taskHandle.output) {
      const taskOutput = taskHandle.output;
      
      if (taskOutput.success) {
        const sanitizeSuccess = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.log(`[Workflow Task] Node ${sanitizeSuccess(nodeId)} succeeded`);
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
        const sanitizeFail = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      const sanitizeErr = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      const errorMsg = 'error' in taskOutput ? taskOutput.error : 'Task failed';
      console.error(`[Workflow Task] Node ${sanitizeFail(nodeId)} failed: ${sanitizeErr(errorMsg || '')}`);
        return {
          nodeId,
          nodeType,
          status: 'error',
          errorMessage: errorMsg || 'Task failed',
          duration,
          startTime: new Date(Date.now() - duration),
          endTime: new Date(),
        };
      }
    } else {
      const errorMsg = taskHandle && 'error' in taskHandle ? String(taskHandle.error || 'Task execution failed') : 'Task execution failed';
      throw new Error(errorMsg);
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    const sanitizeNodeErr = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    const sanitizeMsg = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    console.error(`[Workflow Task] Node ${sanitizeNodeErr(nodeId)} error: ${sanitizeMsg(errorMessage)}`);
    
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
