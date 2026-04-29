import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ExecuteWorkflowSchema } from '@/lib/schema';
import { WorkflowExecutionEngine } from '@/lib/workflow-engine';
import { successResponse, errorResponse, withAuthAndErrorHandling, parseRequestBody } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError, ExecutionError } from '@/lib/errors';

/**
 * POST /api/workflows/[id]/execute
 * Execute a workflow
 */
export const POST = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  // Get user by clerkId
  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  // Get workflow
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
  });

  if (!workflow) {
    throw new NotFoundError('Workflow not found');
  }

  if (workflow.userId !== user.id) {
    throw new UnauthorizedError('You can only execute your own workflows');
  }

  // Parse execution options
  const body = await request.json().catch(() => ({}));
  const executeOpts = ExecuteWorkflowSchema.parse(body);

  // Create workflow run record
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
    // Parse workflow structure
    const nodes = Array.isArray(workflow.nodes) ? workflow.nodes : [];
    const edges = Array.isArray(workflow.edges) ? workflow.edges : [];

    // Create execution engine
    const engine = new WorkflowExecutionEngine(nodes, edges);

    // Execute based on scope
    let results;
    if (executeOpts.scope === 'full') {
      results = await engine.executeFullWorkflow();
    } else if (executeOpts.scope === 'single' && executeOpts.nodeIds.length > 0) {
      results = [await engine.executeSingleNode(executeOpts.nodeIds[0])];
    } else if (executeOpts.scope === 'partial') {
      results = await engine.executePartialWorkflow(executeOpts.nodeIds);
    } else {
      results = await engine.executeFullWorkflow();
    }

    // Store node results
    const startTime = new Date();
    for (const result of results) {
      await prisma.nodeResult.create({
        data: {
          runId: run.id,
          nodeId: result.nodeId,
          nodeType: result.nodeType,
          status: result.status,
          inputs: result.inputs,
          output: result.output,
          errorMessage: result.errorMessage,
          duration: result.duration,
          // TODO: Add executionLevel after migration: executionLevel: result.executionLevel,
          startTime: new Date(Date.now() - (result.duration || 0)),
          endTime: new Date(),
        },
      });
    }

    // Update run status
    const overallStatus = engine.getOverallStatus();
    const endTime = new Date();
    const duration = endTime.getTime() - startTime.getTime();

    const updatedRun = await prisma.workflowRun.update({
      where: { id: run.id },
      data: {
        status: overallStatus,
        endTime,
        duration,
        errorMessage: engine.hasFailures() ? 'One or more nodes failed' : null,
      },
      include: {
        nodeResults: true,
      },
    });

    return successResponse(updatedRun);
  } catch (error) {
    // Update run with error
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

/**
 * OPTIONS /api/workflows/[id]/execute
 * CORS preflight
 */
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
