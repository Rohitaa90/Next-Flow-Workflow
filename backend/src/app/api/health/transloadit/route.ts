import { NextRequest, NextResponse } from 'next/server';
import { verifyTransloaditConnection } from '@/lib/transloadit-utils';
import { withAuthAndErrorHandling, successResponse, errorResponse, getAllowedOrigins } from '@/lib/auth-helpers';

/**
 * GET /api/health/transloadit
 * Check Transloadit connection and configuration
 */
export const GET = withAuthAndErrorHandling(async (userId) => {
  try {
    const hasKeys = !!(process.env.TRANSLOADIT_KEY && process.env.TRANSLOADIT_SECRET);

    if (!hasKeys) {
      return successResponse({
        status: 'unconfigured',
        message: 'Transloadit not configured (TRANSLOADIT_KEY and TRANSLOADIT_SECRET missing)',
        fallback: 'local',
        configured: false,
      });
    }

    const isConnected = await verifyTransloaditConnection();

    return successResponse({
      status: isConnected ? 'connected' : 'error',
      message: isConnected ? 'Transloadit is connected and working' : 'Transloadit connection failed',
      fallback: 'local',
      configured: true,
      connected: isConnected,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return successResponse({
      status: 'error',
      message: `Error checking Transloadit: ${errorMessage}`,
      fallback: 'local',
      configured: false,
      connected: false,
    });
  }
});

/**
 * OPTIONS /api/health/transloadit
 * Handle CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': getAllowedOrigins(),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
