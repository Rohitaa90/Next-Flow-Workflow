import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, withAuthAndErrorHandling, getAllowedOrigins } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError } from '@/lib/errors';

/**
 * Format node results into tree structure for display
 */
function formatNodeResultsTree(nodeResults: any[]): any[] {
  return nodeResults.map((result) => {
    const statusIcon = 
      result.status === 'success' ? '✓' : 
      result.status === 'failed' ? '✗' : 
      result.status === 'running' ? '⟳' : '○';
    
    const durationText = result.duration 
      ? `${(result.duration / 1000).toFixed(1)}s` 
      : '-';

    // Format output preview (truncate if too long)
    let outputPreview = '';
    if (result.output) {
      if (typeof result.output === 'string') {
        outputPreview = result.output.length > 100 
          ? result.output.substring(0, 100) + '...' 
          : result.output;
      } else if (result.output.output) {
        // Handle nested output object
        const text = typeof result.output.output === 'string' 
          ? result.output.output 
          : JSON.stringify(result.output.output);
        outputPreview = text.length > 100 
          ? text.substring(0, 100) + '...' 
          : text;
      } else {
        outputPreview = JSON.stringify(result.output).substring(0, 100);
      }
    }

    return {
      nodeId: result.nodeId,
      nodeType: result.nodeType,
      status: result.status,
      statusIcon,
      duration: result.duration,
      durationText,
      outputPreview,
      fullOutput: result.output,
      errorMessage: result.errorMessage,
      executionLevel: result.executionLevel,
    };
  });
}

/**
 * Retry logic for database connection issues
 */
async function withDatabaseRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  label = 'Database Operation'
): Promise<T> {
  let lastError: any;

  for (let i = 0; i < retries; i++) {
    try {
      console.log(`[${label}] Attempt ${i + 1}/${retries}`);
      return await fn();
    } catch (error: any) {
      lastError = error;
      // Only retry on connection errors (P1001)
      if (error.code === 'P1001' || error.message?.includes('database server')) {
        console.warn(`[${label}] Connection error: ${error.message}, retrying...`);
        if (i < retries - 1) {
          // Exponential backoff: 500ms, 1s, 2s
          const delayMs = 500 * Math.pow(2, i);
          console.log(`[${label}] Waiting ${delayMs}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
          continue;
        }
      } else {
        // Non-connection errors should fail immediately
        throw error;
      }
    }
  }
  throw lastError;
}

/**
 * GET /api/workflows/[id]/history
 * Get execution history for a workflow
 */
export const GET = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  const sanitizeId = (val: string) => String(val).replace(/[\n\r]/g, ' ');
  console.log(`[History] Loading history for workflow: ${sanitizeId(workflowId)}`);

  try {
    // Get user by clerkId with retry
    const user = await withDatabaseRetry(
      () =>
        prisma.user.findUnique({
          where: { clerkId: userId },
        }),
      3,
      'FindUser'
    );

    if (!user) {
      const sanitizeUserId = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.warn(`[History] User not found for clerkId: ${sanitizeUserId(userId)}`);
      throw new UnauthorizedError('User not found');
    }

    const sanitizeUserId2 = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[History] User found: ${sanitizeUserId2(user.id)}`);

    // Verify workflow ownership with retry
    const workflow = await withDatabaseRetry(
      () =>
        prisma.workflow.findUnique({
          where: { id: workflowId },
        }),
      3,
      'FindWorkflow'
    );

    if (!workflow) {
      const sanitizeWfId = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.warn(`[History] Workflow not found: ${sanitizeWfId(workflowId)}`);
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.userId !== user.id) {
      const sanitizeWfUserId = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      const sanitizeUId = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.warn(
        `[History] Unauthorized: workflow.userId=${sanitizeWfUserId(workflow.userId)}, user.id=${sanitizeUId(user.id)}`
      );
      throw new UnauthorizedError('You can only view history for your own workflows');
    }

    const sanitizeWfId2 = (val: string) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[History] Workflow verified: ${sanitizeWfId2(workflowId)}`);

    // Get pagination params
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const sanitizePage = (val: number) => String(val).replace(/[\n\r]/g, ' ');
    const sanitizeLimit = (val: number) => String(val).replace(/[\n\r]/g, ' ');
    const sanitizeSkip = (val: number) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[History] Fetching page ${sanitizePage(page)}, limit ${sanitizeLimit(limit)}, skip ${sanitizeSkip(skip)}`);

    // Get runs with retry - separate queries to handle partial failures
    let runs: any[] = [];
    let total = 0;

    try {
      [runs, total] = await withDatabaseRetry(
        () =>
          Promise.all([
            prisma.workflowRun.findMany({
              where: { workflowId },
              include: {
                nodeResults: {
                  select: {
                    nodeId: true,
                    nodeType: true,
                    status: true,
                    duration: true,
                    output: true,
                    errorMessage: true,
                    // TODO: Add executionLevel after migration
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              skip,
              take: limit,
            }),
            prisma.workflowRun.count({
              where: { workflowId },
            }),
          ]),
        3,
        'FetchHistory'
      );

      const sanitizeRunsLen = (val: number) => String(val).replace(/[\n\r]/g, ' ');
      const sanitizeTotal = (val: number) => String(val).replace(/[\n\r]/g, ' ');
      console.log(`[History] Found ${sanitizeRunsLen(runs.length)} runs, total: ${sanitizeTotal(total)}`);
    } catch (error: any) {
      const sanitizeErrMsg = (val: string) => String(val).replace(/[\n\r]/g, ' ');
      console.error(`[History] Failed to fetch runs: ${sanitizeErrMsg(error.message)}`);
      // Try to return at least partial data
      if (Array.isArray(runs) && runs.length > 0) {
        console.log('[History] Returning partial results');
        total = runs.length;
      } else {
        throw error;
      }
    }

    // Format runs with tree structure for node results
    const formattedRuns = runs.map((run: any) => ({
      id: run.id,
      workflowId: run.workflowId,
      scope: run.scope,
      nodeIds: run.nodeIds,
      status: run.status,
      startTime: run.startTime,
      endTime: run.endTime,
      duration: run.duration,
      errorMessage: run.errorMessage,
      createdAt: run.createdAt,
      // Format node results with tree structure
      nodeResults: formatNodeResultsTree(run.nodeResults || []),
      // Add summary stats
      summary: {
        totalNodes: run.nodeResults?.length || 0,
        successCount: run.nodeResults?.filter((n: any) => n.status === 'success').length || 0,
        failedCount: run.nodeResults?.filter((n: any) => n.status === 'failed').length || 0,
        totalDuration: run.duration || 0,
      },
    }));

    const response = successResponse({
      runs: formattedRuns,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

    const sanitizeRunsLen2 = (val: number) => String(val).replace(/[\n\r]/g, ' ');
    const sanitizeTotal2 = (val: number) => String(val).replace(/[\n\r]/g, ' ');
    console.log(`[History] Returning ${sanitizeRunsLen2(runs.length)} runs with ${sanitizeTotal2(total)} total`);
    return response;
  } catch (error: any) {
    console.error('[History] Error:', error);

    // Return user-friendly error message for database issues
    if (error.code === 'P1001' || error.message?.includes('database server')) {
      console.error('[History] Database connection failed after retries');
      return NextResponse.json(
        {
          success: false,
          error:
            'Database temporarily unavailable. Please try again in a moment. Server will continue trying to reconnect.',
        },
        { status: 503 }
      );
    }

    throw error;
  }
});

/**
 * OPTIONS /api/workflows/[id]/history
 * CORS preflight
 */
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
