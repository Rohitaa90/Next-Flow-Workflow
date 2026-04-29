import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreateWorkflowSchema, UpdateWorkflowSchema } from '@/lib/schema';
import { successResponse, errorResponse, withAuthAndErrorHandling, parseRequestBody } from '@/lib/auth-helpers';
import { ValidationError, NotFoundError } from '@/lib/errors';

/**
 * OPTIONS /api/workflows
 * Handle CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:3000',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

/**
 * GET /api/workflows
 * List all workflows for authenticated user
 */
export const GET = withAuthAndErrorHandling(async (userId) => {
  // Find user by clerkId
  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    return successResponse([]);
  }

  const workflows = await prisma.workflow.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      name: true,
      description: true,
      tags: true,
      isPublic: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { runs: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return successResponse(workflows);
});

/**
 * POST /api/workflows
 * Create a new workflow
 */
export const POST = withAuthAndErrorHandling(async (userId, request) => {
  const body = await parseRequestBody(request);

  // Validate request
  const validated = CreateWorkflowSchema.parse(body);

  // Ensure user exists (auto-create if first time)
  await prisma.user.upsert({
    where: { clerkId: userId },
    update: {},
    create: { clerkId: userId },
  });

  // Find user by clerkId to get internal id
  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    throw new Error('Failed to create or find user');
  }

  const workflow = await prisma.workflow.create({
    data: {
      userId: user.id,
      name: validated.name,
      description: validated.description,
      nodes: validated.nodes,
      edges: validated.edges,
      tags: validated.tags,
    },
  });

  return successResponse(workflow, 201);
});
