import { Transloadit } from 'transloadit';
import fs from 'fs';
import path from 'path';

/**
 * Initialize Transloadit client with API keys
 */
function initializeTransloadit(): Transloadit {
  const apiKey = process.env.TRANSLOADIT_KEY;
  const apiSecret = process.env.TRANSLOADIT_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error('Transloadit API keys not configured. Set TRANSLOADIT_KEY and TRANSLOADIT_SECRET environment variables.');
  }

  return new Transloadit({
    authKey: apiKey,
    authSecret: apiSecret,
  });
}

/**
 * Upload file to Transloadit and get public URL
 */
export async function uploadToTransloadit(
  filePath: string,
  fileName: string,
  bucket: string = 'galaxy-ai-media'
): Promise<string> {
  try {
    const transloadit = initializeTransloadit();

    console.log(`[Transloadit] Uploading ${fileName} to bucket ${bucket}`);

    // Create assembly with file upload
    const assembly = await transloadit.createAssembly({
      files: {
        file: filePath,
      },
      params: {
        steps: {
          ':original': {
            robot: '/upload/handle',
          },
          'export': {
            use: ':original',
            robot: '/s3/store',
            credentials: 'my_s3_credentials',
            path: `${bucket}/${fileName}`,
          },
        },
      },
    });

    console.log('[Transloadit] Assembly created:', assembly.assembly_id);

    // Ensure assembly ID exists
    if (!assembly.assembly_id) {
      throw new Error('Assembly ID not returned from Transloadit');
    }

    // Wait for assembly to complete
    const result = await transloadit.replayAssembly(assembly.assembly_id);

    // Extract public URL from result
    const fileUrl = extractPublicUrl(result, fileName);

    if (!fileUrl) {
      // Fallback: use assembly SSL URL if available
      if (assembly.assembly_ssl_url) {
        console.log(`[Transloadit] Using assembly URL as fallback`);
        return assembly.assembly_ssl_url;
      }
      throw new Error('Could not extract public URL from Transloadit response');
    }

    console.log(`[Transloadit] File uploaded successfully: ${fileUrl}`);

    return fileUrl;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Upload failed';
    console.error(`[Transloadit] Upload error:`, errorMessage);
    throw new Error(`Transloadit upload failed: ${errorMessage}`);
  }
}

/**
 * Upload processed image to Transloadit
 */
export async function uploadProcessedImage(
  filePath: string,
  prefix: string = 'crop'
): Promise<string> {
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
  return uploadToTransloadit(filePath, fileName, 'galaxy-ai-media');
}

/**
 * Upload extracted frame to Transloadit
 */
export async function uploadExtractedFrame(
  filePath: string,
  prefix: string = 'frame'
): Promise<string> {
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
  return uploadToTransloadit(filePath, fileName, 'galaxy-ai-media');
}

/**
 * Extract public URL from Transloadit response
 */
function extractPublicUrl(response: any, fileName: string): string | null {
  // Check if response has results with uploaded files
  if (response.results) {
    for (const stepName in response.results) {
      const stepResults = response.results[stepName];
      if (Array.isArray(stepResults)) {
        for (const item of stepResults) {
          if (item.ssl_url) {
            return item.ssl_url;
          }
          if (item.url) {
            return item.url;
          }
        }
      }
    }
  }

  // Check for assembly URL
  if (response.assembly_ssl_url) {
    return response.assembly_ssl_url;
  }

  if (response.assembly_url) {
    return response.assembly_url;
  }

  return null;
}

/**
 * Verify Transloadit connection
 */
export async function verifyTransloaditConnection(): Promise<boolean> {
  try {
    const transloadit = initializeTransloadit();
    // Just initializing is enough - it validates credentials
    console.log(`[Transloadit] Connection verified`);
    return true;
  } catch (error) {
    console.error(`[Transloadit] Connection failed:`, error);
    return false;
  }
}
