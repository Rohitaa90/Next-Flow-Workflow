import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ExecuteWorkflowSchema } from '@/lib/schema';
import { WorkflowExecutionEngine } from '@/lib/workflow-engine';
import { successResponse, errorResponse, withAuthAndErrorHandling, parseRequestBody, getAllowedOrigins } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError, ExecutionError } from '@/lib/errors';
import { executeWorkflow } from '@/triggers/workflow-execution';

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
 * GET /api/workflows/[id]/execute
 * Fetch workflow run results
 */
export const GET = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);
  const runId = request.nextUrl.searchParams.get('runId');

  if (!runId) {
    throw new Error('runId query parameter required');
  }

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  const run = await prisma.workflowRun.findUnique({
    where: { id: runId },
  });

  if (!run) {
    throw new NotFoundError('Workflow run not found');
  }

  if (run.userId !== user.id) {
    throw new UnauthorizedError('You can only view your own workflow runs');
  }

  // Fetch all node results for this run
  const nodeResults = await prisma.nodeResult.findMany({
    where: { runId },
    orderBy: { executionLevel: 'asc' },
  });

  return successResponse({
    runId: run.id,
    workflowId: run.workflowId,
    status: run.status,
    startTime: run.startTime,
    endTime: run.endTime,
    duration: run.duration,
    errorMessage: run.errorMessage,
    nodeResults: nodeResults.map(nr => ({
      nodeId: nr.nodeId,
      nodeType: nr.nodeType,
      status: nr.status,
      output: nr.output,
      errorMessage: nr.errorMessage,
      duration: nr.duration,
      executionLevel: nr.executionLevel,
    })),
  });
});

/**
 * POST /api/workflows/[id]/execute
 * Execute a workflow via Trigger.dev (ALL executions go through Trigger.dev)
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
    const nodes = (Array.isArray(workflow.nodes) ? workflow.nodes : []) as any[];
    const edges = (Array.isArray(workflow.edges) ? workflow.edges : []) as any[];

    const sanitizeNodes = (nodes: any[]) => nodes.map((n: any) => `${String(n.type).replace(/[\n\r]/g, ' ')}(${String(n.id).replace(/[\n\r]/g, ' ')})`).join(', ');
    const sanitizeEdges = (edges: any[]) => edges.map((e: any) => `${String(e.source).replace(/[\n\r]/g, ' ')}->${String(e.target).replace(/[\n\r]/g, ' ')}`).join(', ');
    console.log(`[Execute] Workflow nodes: ${sanitizeNodes(nodes)}`);
    console.log(`[Execute] Workflow edges: ${sanitizeEdges(edges)}`);
    
    // Log node data for debugging
    nodes.forEach((node: any) => {
      if (node.type === 'runLLM') {
        console.log(`[Execute] LLM Node ${node.id} data:`, {
          systemPrompt: node.data?.systemPrompt,
          userMessage: node.data?.userMessage,
          images: node.data?.images
        });
      }
    });

    // Create execution engine
    const engine = new WorkflowExecutionEngine(nodes, edges);
    const executionLevels = engine['executionLevels'];

    console.log(`[Execute] Execution levels:`, executionLevels.map((level, idx) => ({
      level: idx + 1,
      nodes: level.map((n: any) => `${String(n.type).replace(/[\n\r]/g, ' ')}(${String(n.id).replace(/[\n\r]/g, ' ')})`),
    })));

    // SINGLE NODE: Still use Trigger.dev
    if (executeOpts.scope === 'single' && executeOpts.nodeIds?.length === 1) {
      const sanitizeSingleNodeId = String(executeOpts.nodeIds[0]).replace(/[\n\r]/g, ' ');
      console.log(`[Execute] Single node execution via Trigger.dev: ${sanitizeSingleNodeId}`);
      
      const filteredLevels = executionLevels
        .map((level, idx) => ({
          level: idx + 1,
          nodes: level
            .filter((node: any) => String(node.id) === String(executeOpts.nodeIds[0]))
            .map((node: any) => ({
              nodeId: node.id,
              nodeType: node.type,
              nodeData: node.data,
            })),
        }))
        .filter(level => level.nodes.length > 0);

      const handle = await executeWorkflow.trigger({
        workflowId,
        runId: run.id,
        executionLevels: filteredLevels,
        nodes,
        edges,
      });

      return successResponse({
        runId: run.id,
        taskId: handle.id,
        status: 'running',
      });
    }

    // PARTIAL EXECUTION: Selected nodes + dependencies
    if (executeOpts.scope === 'partial' && executeOpts.nodeIds && executeOpts.nodeIds.length > 0) {
      const sanitizePartialLen = String(executeOpts.nodeIds.length).replace(/[\n\r]/g, ' ');
      console.log(`[Execute] Partial execution: ${sanitizePartialLen} nodes selected`);
      
      // Get all required nodes (selected + dependencies)
      const requiredNodeIds = getNodeDependencies(executeOpts.nodeIds, nodes, edges);
      
      const sanitizeReqSize = String(requiredNodeIds.size).replace(/[\n\r]/g, ' ');
      console.log(`[Execute] Total nodes to execute (including dependencies): ${sanitizeReqSize}`);

      const filteredLevels = executionLevels
        .map((level, idx) => ({
          level: idx + 1,
          nodes: level
            .filter((node: any) => requiredNodeIds.has(node.id))
            .map((node: any) => ({
              nodeId: node.id,
              nodeType: node.type,
              nodeData: node.data,
            })),
        }))
        .filter(level => level.nodes.length > 0);

      console.log(`[Execute] Filtered levels:`, filteredLevels.map(l => ({
        level: l.level,
        nodes: l.nodes.map(n => `${String(n.nodeType).replace(/[\n\r]/g, ' ')}(${String(n.nodeId).replace(/[\n\r]/g, ' ')})`),
      })));

      const handle = await executeWorkflow.trigger({
        workflowId,
        runId: run.id,
        executionLevels: filteredLevels,
        nodes,
        edges,
      });

      const sanitizeReqSize2 = String(requiredNodeIds.size).replace(/[\n\r]/g, ' ');
      const sanitizeSelectedLen = String(executeOpts.nodeIds.length).replace(/[\n\r]/g, ' ');
      const sanitizeDeps = String(requiredNodeIds.size - executeOpts.nodeIds.length).replace(/[\n\r]/g, ' ');
      return successResponse({
        runId: run.id,
        taskId: handle.id,
        status: 'running',
        message: `Executing ${sanitizeReqSize2} node(s) (${sanitizeSelectedLen} selected + ${sanitizeDeps} dependencies)`,
      });
    }

    // FULL WORKFLOW: Trigger.dev
    console.log('[Execute] Full workflow execution via Trigger.dev');

    const levelsData = executionLevels.map((level, idx) => ({
      level: idx + 1,
      nodes: level.map(node => ({
        nodeId: node.id,
        nodeType: node.type,
        nodeData: node.data,
      })),
    }));

    const handle = await executeWorkflow.trigger({
      workflowId,
      runId: run.id,
      executionLevels: levelsData,
      nodes,
      edges,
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
      'Access-Control-Allow-Origin': getAllowedOrigins(),
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
