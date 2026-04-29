import { task } from '@trigger.dev/sdk/v3';
import {
  downloadFile,
  extractFrame,
  ensureTempDir,
  ensureOutputDir,
  generateTempFilePath,
  generateOutputFilePath,
  cleanupTempFile,
} from '@/lib/ffmpeg-utils';
import {
  uploadExtractedFrame,
  verifyTransloaditConnection,
} from '@/lib/transloadit-utils';
import fs from 'fs';

interface ExtractFrameTaskInput {
  videoUrl: string;
  timestamp?: string; // seconds or percentage like "50%"
}

/**
 * EXPORTED: Actual extract frame implementation
 * Can be called directly or via Trigger.dev task
 */
export async function extractFrameImpl(input: ExtractFrameTaskInput) {
  let inputPath: string | null = null;
  let outputPath: string | null = null;
  // Transloadit fallback check
  const useTransloadit = !!(process.env.TRANSLOADIT_KEY);
  if (!process.env.TRANSLOADIT_KEY) {
    console.log('[Extract Frame] Using local fallback storage at /public/media');
  }

  try {
    const { videoUrl, timestamp = '0' } = input;

    console.log(`[Extract Frame] Starting frame extraction: ${videoUrl}`);
    console.log(`[Extract Frame] Timestamp: ${timestamp}`);
    console.log(`[Extract Frame] Storage: ${useTransloadit ? 'Transloadit' : 'Local'}`);

    // Ensure directories exist
    await ensureTempDir();
    if (!useTransloadit) {
      // Use /public/media for local file storage
      await ensureOutputDir('/public/media');
    }

    // Download video to temp location
    inputPath = generateTempFilePath('.mp4');
    console.log(`[Extract Frame] Downloading video to ${inputPath}`);
    await downloadFile(videoUrl, inputPath);

    // Extract frame to temp location
    outputPath = generateTempFilePath('.jpg');
    console.log(`[Extract Frame] Extracting frame to ${outputPath}`);
    await extractFrame(inputPath, outputPath, timestamp);

    // Get file stats
    const fileStats = fs.statSync(outputPath);

    // Upload to cloud or keep local
    let finalUrl: string;
    if (useTransloadit) {
      console.log(`[Extract Frame] Uploading to Transloadit...`);
      finalUrl = await uploadExtractedFrame(outputPath, 'frame');
    } else {
      // Save to public/media for local serving
      const { filePath: finalPath, url } = generateOutputFilePath('.jpg', 'frame');
      console.log(`[Extract Frame] Moving to ${finalPath}`);
      fs.copyFileSync(outputPath, finalPath);
      finalUrl = url;
    }

    // Cleanup temp files
    await cleanupTempFile(inputPath);
    await cleanupTempFile(outputPath);

    console.log(`[Extract Frame] Frame extraction completed successfully: ${finalUrl}`);

    return {
      success: true,
      output: finalUrl,
      message: `Successfully extracted frame at timestamp: ${timestamp}`,
      timestamp,
      size: fileStats.size,
      storage: useTransloadit ? 'cloud' : 'local',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Frame extraction failed';
    console.error(`[Extract Frame] Error:`, errorMessage);

    // Cleanup on error
    if (inputPath) await cleanupTempFile(inputPath);
    if (outputPath) {
      try {
        fs.unlinkSync(outputPath);
      } catch {
        // Already deleted or doesn't exist
      }
    }

    return {
      success: false,
      error: errorMessage,
      output: null,
    };
  }
}

/**
 * Trigger.dev task wrapper
 * Use for async queueing via Trigger.dev
 */
export const extractFrameTask = task({
  id: 'extract-frame',
  run: async (input: ExtractFrameTaskInput) => {
    return extractFrameImpl(input);
  },
});
