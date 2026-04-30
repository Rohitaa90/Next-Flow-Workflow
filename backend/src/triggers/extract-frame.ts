import { task } from "@trigger.dev/sdk";
import {
  downloadFile,
  extractFrame,
  ensureTempDir,
  ensureOutputDir,
  generateTempFilePath,
  generateOutputFilePath,
  cleanupTempFile,
} from '@/lib/ffmpeg-utils';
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

  try {
    const { videoUrl, timestamp = '0' } = input;

    console.log(`[Extract Frame] Starting frame extraction: ${videoUrl}`);
    console.log(`[Extract Frame] Timestamp: ${timestamp}`);

    // Ensure directories exist
    await ensureTempDir();
    await ensureOutputDir('public/media');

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

    // Save to local storage
    const { filePath: finalPath, url } = generateOutputFilePath('.jpg', 'frame');
    console.log(`[Extract Frame] Saving to local storage: ${finalPath}`);
    fs.copyFileSync(outputPath, finalPath);

    // Cleanup temp files
    await cleanupTempFile(inputPath);
    await cleanupTempFile(outputPath);

    console.log(`[Extract Frame] Frame extraction completed successfully: ${url}`);

    return {
      success: true,
      output: url,
      message: `Successfully extracted frame at timestamp: ${timestamp}`,
      timestamp,
      size: fileStats.size,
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
 * Trigger.dev v4 task
 */
export const extractFrameTask = task({
  id: 'extract-frame',
  run: async (payload: ExtractFrameTaskInput) => {
    return extractFrameImpl(payload);
  },
});
