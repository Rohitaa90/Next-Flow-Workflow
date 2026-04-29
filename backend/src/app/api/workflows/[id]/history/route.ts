import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, withAuthAndErrorHandling } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError } from '@/lib/errors';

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

  console.log(`[History] Loading history for workflow: ${workflowId}`);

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
      console.warn(`[History] User not found for clerkId: ${userId}`);
      throw new UnauthorizedError('User not found');
    }

    console.log(`[History] User found: ${user.id}`);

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
      console.warn(`[History] Workflow not found: ${workflowId}`);
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.userId !== user.id) {
      console.warn(
        `[History] Unauthorized: workflow.userId=${workflow.userId}, user.id=${user.id}`
      );
      throw new UnauthorizedError('You can only view history for your own workflows');
    }

    console.log(`[History] Workflow verified: ${workflowId}`);

    // Get pagination params
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    console.log(`[History] Fetching page ${page}, limit ${limit}, skip ${skip}`);

    // Get runs with retry - separate queries to handle partial failures
    let runs = [];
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

      console.log(`[History] Found ${runs.length} runs, total: ${total}`);
    } catch (error: any) {
      console.error('[History] Failed to fetch runs:', error.message);
      // Try to return at least partial data
      if (Array.isArray(runs) && runs.length > 0) {
        console.log('[History] Returning partial results');
        total = runs.length;
      } else {
        throw error;
      }
    }

    const response = successResponse({
      runs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

    console.log(`[History] Returning ${runs.length} runs with ${total} total`);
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
      'Access-Control-Allow-Origin': 'http://localhost:3000',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
