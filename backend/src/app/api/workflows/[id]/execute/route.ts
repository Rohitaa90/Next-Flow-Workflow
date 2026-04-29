import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ExecuteWorkflowSchema } from '@/lib/schema';
import { WorkflowExecutionEngine } from '@/lib/workflow-engine';
import { successResponse, errorResponse, withAuthAndErrorHandling, parseRequestBody } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError, ExecutionError } from '@/lib/errors';
import { executeWorkflow } from '@/triggers/workflow-execution';
import { generateLLMResponseImpl } from '@/triggers/llm';
import { cropImageImpl } from '@/triggers/crop-image';
import { extractFrameImpl } from '@/triggers/extract-frame';

/**
 * Get all dependencies for selected nodes
 */
function getNodeDependencies(
  selectedNodeIds: string[],
  nodes: any[],
  edges: any[]
): Set<string> {
  const required = new Set<string>(selectedNodeIds);
  const queue = [...selectedNodeIds];

  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    
    // Find all edges that connect TO this node
    const incomingEdges = edges.filter((e: any) => e.target === nodeId);
    
    for (const edge of incomingEdges) {
      if (!required.has(edge.source)) {
        required.add(edge.source);
        queue.push(edge.source);
      }
    }
  }

  return required;
}

/**
 * POST /api/workflows/[id]/execute
 * Execute a workflow via Trigger.dev or direct execution
 */
export const POST = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
  });

  if (!workflow) {
    throw new NotFoundError('Workflow not found');
  }

  if (workflow.userId !== user.id) {
    throw new UnauthorizedError('You can only execute your own workflows');
  }

  const body = await request.json().catch(() => ({}));
  const executeOpts = ExecuteWorkflowSchema.parse(body);

  const run = await prisma.workflowRun.create({
    data: {
      workflowId,
      userId: user.id,
      scope: executeOpts.scope,
      nodeIds: executeOpts.nodeIds,
      status: 'running',
    },
  });

  try {
    const nodes = Array.isArray(workflow.nodes) ? workflow.nodes : [];
    const edges = Array.isArray(workflow.edges) ? workflow.edges : [];

    // SINGLE NODE: Direct execution
    if (executeOpts.scope === 'single' && executeOpts.nodeIds?.length === 1) {
      const nodeId = executeOpts.nodeIds[0];
      const node = nodes.find((n: any) => n.id === nodeId);
      
      if (!node) throw new Error('Node not found');

      console.log(`[Execute] Direct execution: ${nodeId} (${node.type})`);

      const startTime = Date.now();
      let result: any;

      try {
        if (node.type === 'runLLM') {
          const output = await generateLLMResponseImpl({
            systemPrompt: node.data?.systemPrompt || '',
            userMessage: node.data?.userMessage || '',
            images: node.data?.connectedImages || [],
          });
          result = { nodeId, nodeType: node.type, status: 'success', output, duration: Date.now() - startTime };
        } else if (node.type === 'cropImage') {
          const output = await cropImageImpl({
            imageUrl: node.data?.imageUrl || '',
            xPercent: node.data?.xPercent || 0,
            yPercent: node.data?.yPercent || 0,
            widthPercent: node.data?.widthPercent || 100,
            heightPercent: node.data?.heightPercent || 100,
          });
          result = { nodeId, nodeType: node.type, status: 'success', output, duration: Date.now() - startTime };
        } else if (node.type === 'extractFrame') {
          const output = await extractFrameImpl({
            videoUrl: node.data?.videoUrl || '',
            timestamp: node.data?.timestamp || 0,
          });
          result = { nodeId, nodeType: node.type, status: 'success', output, duration: Date.now() - startTime };
        } else {
          throw new Error(`Node type ${node.type} not supported for direct execution`);
        }

        await prisma.nodeResult.create({
          data: {
            runId: run.id,
            nodeId: result.nodeId,
            nodeType: result.nodeType,
            status: result.status,
            output: result.output,
            duration: result.duration,
          },
        });

        await prisma.workflowRun.update({
          where: { id: run.id },
          data: { status: 'completed', endTime: new Date() },
        });

        return successResponse({
          runId: run.id,
          status: 'success',
          nodeResults: [result],
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Execution failed';
        result = { nodeId, nodeType: node.type, status: 'failed', errorMessage, duration: Date.now() - startTime };

        await prisma.nodeResult.create({
          data: {
            runId: run.id,
            nodeId: result.nodeId,
            nodeType: result.nodeType,
            status: result.status,
            errorMessage: result.errorMessage,
            duration: result.duration,
          },
        });

        await prisma.workflowRun.update({
          where: { id: run.id },
          data: { status: 'failed', endTime: new Date(), errorMessage },
        });

        return successResponse({
          runId: run.id,
          status: 'failed',
          nodeResults: [result],
        });
      }
    }

    // PARTIAL EXECUTION: Selected nodes + dependencies
    if (executeOpts.scope === 'partial' && executeOpts.nodeIds && executeOpts.nodeIds.length > 0) {
      console.log(`[Execute] Partial execution: ${executeOpts.nodeIds.length} nodes selected`);
      
      // Get all required nodes (selected + dependencies)
      const requiredNodeIds = getNodeDependencies(executeOpts.nodeIds, nodes, edges);
      
      console.log(`[Execute] Total nodes to execute (including dependencies): ${requiredNodeIds.size}`);
      
      // Create execution engine and filter levels
      const engine = new WorkflowExecutionEngine(nodes, edges);
      const executionLevels = engine['executionLevels'];

      const filteredLevels = executionLevels
        .map((level, idx) => ({
          level: idx + 1,
          nodes: level
            .filter((node: any) => requiredNodeIds.has(node.id))
            .map((node: any) => {
              const inputs = engine['resolveNodeInputs'](node, nodes, edges, new Map());
              return { nodeId: node.id, nodeType: node.type, inputs };
            }),
        }))
        .filter(level => level.nodes.length > 0);

      const handle = await executeWorkflow.trigger({
        workflowId,
        runId: run.id,
        executionLevels: filteredLevels,
      });

      return successResponse({
        runId: run.id,
        taskId: handle.id,
        status: 'running',
        message: `Executing ${requiredNodeIds.size} node(s) (${executeOpts.nodeIds.length} selected + ${requiredNodeIds.size - executeOpts.nodeIds.length} dependencies)`,
      });
    }

    // FULL WORKFLOW: Trigger.dev
    const engine = new WorkflowExecutionEngine(nodes, edges);
    const executionLevels = engine['executionLevels'];

    const levelsData = executionLevels.map((level, idx) => ({
      level: idx + 1,
      nodes: level.map(node => {
        const inputs = engine['resolveNodeInputs'](node, nodes, edges, new Map());
        return { nodeId: node.id, nodeType: node.type, inputs };
      }),
    }));

    const handle = await executeWorkflow.trigger({
      workflowId,
      runId: run.id,
      executionLevels: levelsData,
    });

    return successResponse({
      runId: run.id,
      taskId: handle.id,
      status: 'running',
    });
  } catch (error) {
    await prisma.workflowRun.update({
      where: { id: run.id },
      data: {
        status: 'failed',
        endTime: new Date(),
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    throw error;
  }
});

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:3000',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
