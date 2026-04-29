import { clerkMiddleware } from '@clerk/nextjs/server';

/**
 * Clerk middleware - runs on all routes
 * CORS is handled in auth-helpers.ts and individual routes
 */
export const middleware = clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};

/**
 * Helper to get authenticated user or throw error
 */
export async function getAuthenticatedUser() {
  const { userId, sessionId } = await auth();

  if (!userId) {
    throw new Error('Unauthorized: User not authenticated');
  }

  return { userId, sessionId };
}

/**
 * Middleware for protected API routes
 */
export async function withAuth(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  return userId;
}
