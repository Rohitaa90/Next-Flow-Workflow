import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UpdateWorkflowSchema } from '@/lib/schema';
import { successResponse, errorResponse, withAuthAndErrorHandling, parseRequestBody, getAllowedOrigins } from '@/lib/auth-helpers';
import { NotFoundError, UnauthorizedError } from '@/lib/errors';

/**
 * OPTIONS /api/workflows/[id]
 * Handle CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': getAllowedOrigins(),
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

/**
 * GET /api/workflows/[id]
 * Get a specific workflow
 */
export const GET = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  // Find user by clerkId to get internal database id
  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    include: {
      _count: {
        select: { runs: true },
      },
    },
  });

  if (!workflow) {
    throw new NotFoundError('Workflow not found');
  }

  // Compare with internal database id, not clerkId
  if (workflow.userId !== user.id && !workflow.isPublic) {
    throw new UnauthorizedError('You do not have access to this workflow');
  }

  return successResponse(workflow);
});

/**
 * PUT /api/workflows/[id]
 * Update a workflow
 */
export const PUT = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  // Find user by clerkId to get internal database id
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

  // Compare with internal database id, not clerkId
  if (workflow.userId !== user.id) {
    throw new UnauthorizedError('You can only update your own workflows');
  }

  const body = await parseRequestBody(request);
  const validated = UpdateWorkflowSchema.parse(body);

  const updated = await prisma.workflow.update({
    where: { id: workflowId },
    data: {
      name: validated.name,
      description: validated.description,
      nodes: validated.nodes,
      edges: validated.edges,
      tags: validated.tags,
    },
  });

  return successResponse(updated);
});

/**
 * DELETE /api/workflows/[id]
 * Delete a workflow
 */
export const DELETE = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const workflowId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  // Find user by clerkId to get internal database id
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

  // Compare with internal database id, not clerkId
  if (workflow.userId !== user.id) {
    throw new UnauthorizedError('You can only delete your own workflows');
  }

  await prisma.workflow.delete({
    where: { id: workflowId },
  });

  return successResponse({ success: true, message: 'Workflow deleted' });
});
