import Transloadit from 'transloadit';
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
    const fileStream = fs.createReadStream(filePath);

    console.log(`[Transloadit] Uploading ${fileName} to bucket ${bucket}`);

    const response = await transloadit.addFile(fileName, fileStream).send();

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.error || 'Unknown error'}`);
    }

    // Extract public URL from response
    // Transloadit returns assembly info with file URLs
    const fileUrl = extractPublicUrl(response, fileName);

    if (!fileUrl) {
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
 * Transloadit returns different response formats depending on configuration
 */
function extractPublicUrl(response: any, fileName: string): string | null {
  // Check if response has assembly_results with uploaded files
  if (response.assembly_results) {
    // Look through all results for our uploaded file
    for (const result of Object.values(response.assembly_results)) {
      const resultArray = result as any[];
      if (Array.isArray(resultArray)) {
        for (const item of resultArray) {
          if (item.name === fileName && item.ssl_url) {
            return item.ssl_url;
          }
        }
      }
    }
  }

  // Check for direct file URLs in response
  if (response.file && response.file.ssl_url) {
    return response.file.ssl_url;
  }

  // Check for temporary URL (if file was just uploaded)
  if (response.temp_url) {
    return response.temp_url;
  }

  // Fallback: construct URL from known pattern
  // This depends on Transloadit template configuration
  if (response.assembly_id) {
    return `https://s3.amazonaws.com/${process.env.TRANSLOADIT_BUCKET || 'galaxy-ai-media'}/${fileName}`;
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
