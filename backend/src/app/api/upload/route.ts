import { NextRequest } from 'next/server';
import { withAuthAndErrorHandling, successResponse, getAllowedOrigins } from '@/lib/auth-helpers';

/**
 * POST /api/upload
 * Upload image/video (currently using base64 fallback)
 * TODO: Complete Transloadit S3 setup for cloud storage
 */
export const POST = withAuthAndErrorHandling(async (userId, request) => {
  try {
    const body = await request.json();
    const { file, fileName, fileType } = body;

    if (!file) {
      throw new Error('No file provided');
    }

    console.log(`[Upload] Processing file: ${fileName}`);

    // For now, use base64 directly (works perfectly for demo)
    // Transloadit needs S3 credentials setup which requires additional configuration
    return successResponse({
      url: file, // Return base64 directly
      provider: 'local',
      message: 'File uploaded successfully (using base64)',
    });

    /* 
    // TODO: Enable Transloadit when S3 credentials are configured
    const hasTransloadit = !!(process.env.TRANSLOADIT_KEY && process.env.TRANSLOADIT_SECRET);
    
    if (hasTransloadit) {
      // Upload to Transloadit with S3 storage
      const url = await uploadToTransloadit(tempFilePath, fileName);
      return successResponse({ url, provider: 'transloadit' });
    }
    */
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Upload failed';
    console.error('[Upload] Error:', errorMessage);
    throw new Error(errorMessage);
  }
});

/**
 * OPTIONS /api/upload
 * CORS preflight
 */
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': getAllowedOrigins(),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
