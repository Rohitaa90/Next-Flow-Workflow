import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@clerk/nextjs/server';
import { createErrorResponse, createSuccessResponse, WorkflowError } from '@/lib/errors';

/**
 * Add CORS headers to response
 */
function addCORSHeaders(response: NextResponse) {
  // Get allowed origins from environment variable or use wildcard
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS 
    : '*'; // Allow all in production if not configured
  
  const CORS_HEADERS = {
    'Access-Control-Allow-Origin': allowedOrigins,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
  };
  Object.entries(CORS_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

/**
 * Async route handler wrapper with auth and error handling
 * Uses Clerk's getAuth to extract userId from Bearer token in Authorization header
 * Supports test tokens for automated testing (tokens starting with "test-token-")
 */
export function withAuthAndErrorHandling(
  handler: (userId: string, request: NextRequest, context?: any) => Promise<NextResponse>,
) {
  return async (request: NextRequest, context?: any) => {
    // Handle OPTIONS preflight requests (needed for CORS)
    if (request.method === 'OPTIONS') {
      const allowedOrigins = process.env.ALLOWED_ORIGINS 
        ? process.env.ALLOWED_ORIGINS 
        : '*'; // Allow all if not configured
      
      const response = new NextResponse(null, { status: 200 });
      response.headers.set('Access-Control-Allow-Origin', allowedOrigins);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
      return response;
    }

    try {
      let userId: string | null = null;

      // Get Authorization header
      const authHeader = request.headers.get('authorization');
      console.log('[Auth] Authorization header present:', !!authHeader);
      if (authHeader) {
        console.log('[Auth] Auth header preview:', authHeader.substring(0, 50) + '...');
      }
      
      // Check for test token (used in automated tests)
      if (authHeader?.startsWith('Bearer test-token-')) {
        // Test tokens are allowed without Clerk validation
        const testToken = authHeader.substring(7); // Remove "Bearer "
        userId = `test-user-${testToken.substring(11)}`; // Extract test ID from token
        console.log('[Auth] Test token detected - using userId:', userId);
      } else if (authHeader?.startsWith('Bearer ')) {
        // Production: Validate with Clerk
        try {
          console.log('[Auth] Attempting Clerk validation...');
          const { userId: clerkUserId } = await getAuth(request);
          console.log('[Auth] Clerk validation result - userId:', clerkUserId);
          userId = clerkUserId;
          if (!userId) {
            console.warn('[Auth] Clerk returned no userId');
          }
        } catch (clerkError) {
          console.error('[Auth] Clerk validation failed:', clerkError instanceof Error ? clerkError.message : clerkError);
        }
      } else {
        console.warn('[Auth] No Bearer token found in Authorization header');
      }

      if (!userId) {
        console.error('[Auth] Authentication failed - no userId');
        const response = NextResponse.json(createErrorResponse(new WorkflowError('UNAUTHORIZED', 'Unauthorized', 401)), {
          status: 401,
        });
        return addCORSHeaders(response);
      }

      console.log('[Auth] User authenticated:', userId);

      // Handle Next.js 15 awaitable params - only await if it's a Promise
      if (context?.params && typeof context.params === 'object' && 'then' in context.params) {
        context.params = await context.params;
      }

      const handlerResponse = await handler(userId, request, context);
      return addCORSHeaders(handlerResponse);
    } catch (error) {
      console.error('[Auth] Error:', error);
      const errorResponse = createErrorResponse(error);

      const response = NextResponse.json(errorResponse, {
        status: (errorResponse as any).statusCode || 500,
      });
      return addCORSHeaders(response);
    }
  };
}

/**
 * Helper to parse JSON with validation
 */
export async function parseRequestBody<T>(
  request: NextRequest,
  validator?: (data: any) => T,
): Promise<T> {
  try {
    const body = await request.json();

    if (validator) {
      return validator(body);
    }

    return body;
  } catch (error) {
    throw new WorkflowError('INVALID_JSON', 'Invalid request body');
  }
}

/**
 * Success response helper
 */
export function successResponse<T>(data: T, statusCode: number = 200): NextResponse {
  return NextResponse.json(createSuccessResponse(data, statusCode), { status: statusCode });
}

/**
 * Helper to create OPTIONS response with proper CORS
 */
export function createOptionsResponse(): NextResponse {
  const allowedOrigins = process.env.ALLOWED_ORIGINS || '*';
  
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigins,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Credentials': 'true',
    },
  });
}

/**
 * Get allowed origins from environment variable
 */
export function getAllowedOrigins(): string {
  return process.env.ALLOWED_ORIGINS || '*';
}

/**
 * Error response helper
 */
export function errorResponse(error: unknown): NextResponse {
  const response = createErrorResponse(error);
  return NextResponse.json(response, { status: (response as any).statusCode || 500 });
}
