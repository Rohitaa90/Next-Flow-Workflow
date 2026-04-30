import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, withAuthAndErrorHandling, getAllowedOrigins } from '@/lib/auth-helpers';
import { NotFoundError } from '@/lib/errors';

// Default presets
const DEFAULT_PRESETS: Record<string, any> = {
  'default-product-marketing-kit-generator': {
    id: 'default-product-marketing-kit-generator',
    name: 'Product Marketing Kit Generator',
    description: 'Complete workflow demonstrating all node types with parallel execution and convergence point',
    category: 'templates',
    nodes: [
      // Branch A: Image Processing + Product Description
      {
        id: '1',
        type: 'uploadImage',
        position: { x: 50, y: 50 },
        data: { label: 'Upload Image' },
      },
      {
        id: '2',
        type: 'cropImage',
        position: { x: 50, y: 200 },
        data: { label: 'Crop Image', x_percent: 10, y_percent: 10, width_percent: 80, height_percent: 80 },
      },
      {
        id: '3',
        type: 'textInput',
        position: { x: 350, y: 50 },
        data: { label: 'System Prompt', text: 'You are a professional marketing copywriter. Generate a compelling one-paragraph product description.' },
      },
      {
        id: '4',
        type: 'textInput',
        position: { x: 350, y: 180 },
        data: { label: 'Product Details', text: 'Product: Wireless Bluetooth Headphones. Features: Noise cancellation; 30-hour battery; foldable design.' },
      },
      {
        id: '5',
        type: 'runLLM',
        position: { x: 650, y: 100 },
        data: { label: 'LLM Node #1 - Description' },
      },
      
      // Branch B: Video Frame Extraction
      {
        id: '6',
        type: 'uploadVideo',
        position: { x: 50, y: 400 },
        data: { label: 'Upload Video' },
      },
      {
        id: '7',
        type: 'extractFrame',
        position: { x: 350, y: 400 },
        data: { label: 'Extract Frame', timestamp: '50%' },
      },
      
      // Convergence: Final Marketing Summary
      {
        id: '8',
        type: 'textInput',
        position: { x: 650, y: 350 },
        data: { label: 'Social Media Prompt', text: 'You are a social media manager. Create a tweet-length marketing post based on the product image and video frame.' },
      },
      {
        id: '9',
        type: 'runLLM',
        position: { x: 950, y: 250 },
        data: { label: 'LLM Node #2 - Final Post' },
      },
    ],
    edges: [
      // Branch A connections
      { id: 'e1-2', source: '1', target: '2', sourceHandle: 'image_output', targetHandle: 'image_uri' },
      { id: 'e3-5', source: '3', target: '5', sourceHandle: 'text_output', targetHandle: 'system_prompt' },
      { id: 'e4-5', source: '4', target: '5', sourceHandle: 'text_output', targetHandle: 'user_message' },
      { id: 'e2-5', source: '2', target: '5', sourceHandle: 'output', targetHandle: 'images' },
      
      // Branch B connections
      { id: 'e6-7', source: '6', target: '7', sourceHandle: 'video_output', targetHandle: 'video_uri' },
      
      // Convergence connections
      { id: 'e8-9', source: '8', target: '9', sourceHandle: 'text_output', targetHandle: 'system_prompt' },
      { id: 'e5-9', source: '5', target: '9', sourceHandle: 'output', targetHandle: 'user_message' },
      { id: 'e2-9-1', source: '2', target: '9', sourceHandle: 'output', targetHandle: 'images' },
      { id: 'e7-9', source: '7', target: '9', sourceHandle: 'output', targetHandle: 'images' },
    ],
  },
};

/**
 * GET /api/presets/[id]
 * Get a specific preset workflow
 */
export const GET = withAuthAndErrorHandling(async (userId, request, context: any) => {
  const presetId = context?.params?.id || (request.nextUrl.pathname.split('/').pop() as string);

  // Check for default presets first (direct lookup by id)
  const defaultPreset = DEFAULT_PRESETS[presetId];

  if (defaultPreset) {
    return successResponse(defaultPreset);
  }

  throw new NotFoundError('Preset not found');
});

/**
 * OPTIONS /api/presets/[id]
 * Handle CORS preflight requests
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': getAllowedOrigins(),
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
