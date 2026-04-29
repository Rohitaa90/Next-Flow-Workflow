import { task } from '@trigger.dev/sdk/v3';
import {
  downloadFile,
  cropImage,
  ensureTempDir,
  ensureOutputDir,
  generateTempFilePath,
  generateOutputFilePath,
  cleanupTempFile,
} from '@/lib/ffmpeg-utils';
import {
  uploadProcessedImage,
  verifyTransloaditConnection,
} from '@/lib/transloadit-utils';
import fs from 'fs';

interface CropImageTaskInput {
  imageUrl: string;
  xPercent?: number; // 0-100
  yPercent?: number; // 0-100
  widthPercent?: number; // 0-100
  heightPercent?: number; // 0-100
}

/**
 * EXPORTED: Actual crop image implementation
 * Can be called directly or via Trigger.dev task
 */
export async function cropImageImpl(input: CropImageTaskInput) {
  let inputPath: string | null = null;
  let outputPath: string | null = null;
  // Transloadit fallback check
  const useTransloadit = !!(process.env.TRANSLOADIT_KEY);
  if (!process.env.TRANSLOADIT_KEY) {
    console.log('[Crop Image] Using local fallback storage at /public/media');
  }

  try {
    const {
      imageUrl,
      xPercent = 0,
      yPercent = 0,
      widthPercent = 100,
      heightPercent = 100,
    } = input;

    console.log(`[Crop Image] Starting crop: ${imageUrl}`);
    console.log(`[Crop Image] Crop params: x=${xPercent}% y=${yPercent}% w=${widthPercent}% h=${heightPercent}%`);
    console.log(`[Crop Image] Storage: ${useTransloadit ? 'Transloadit' : 'Local'}`);

    // Ensure directories exist
    await ensureTempDir();
    if (!useTransloadit) {
      // Use /public/media for local file storage
      await ensureOutputDir('/public/media');
    }

    // Download image to temp location
    inputPath = generateTempFilePath('.jpg');
    console.log(`[Crop Image] Downloading image to ${inputPath}`);
    await downloadFile(imageUrl, inputPath);

    // Crop image to temp location
    outputPath = generateTempFilePath('.jpg');
    console.log(`[Crop Image] Cropping image to ${outputPath}`);
    await cropImage(inputPath, outputPath, xPercent, yPercent, widthPercent, heightPercent);

    // Get file stats
    const fileStats = fs.statSync(outputPath);

    // Upload to cloud or keep local
    let finalUrl: string;
    if (useTransloadit) {
      console.log(`[Crop Image] Uploading to Transloadit...`);
      finalUrl = await uploadProcessedImage(outputPath, 'crop');
    } else {
      // Save to public/media for local serving
      const { filePath: finalPath, url } = generateOutputFilePath('.jpg', 'crop');
      console.log(`[Crop Image] Moving to ${finalPath}`);
      fs.copyFileSync(outputPath, finalPath);
      finalUrl = url;
    }

    // Cleanup temp files
    await cleanupTempFile(inputPath);
    await cleanupTempFile(outputPath);

    console.log(`[Crop Image] Crop completed successfully: ${finalUrl}`);

    return {
      success: true,
      output: finalUrl,
      message: `Successfully cropped image at ${xPercent}%, ${yPercent}% with ${widthPercent}% width, ${heightPercent}% height`,
      croppingParams: { xPercent, yPercent, widthPercent, heightPercent },
      size: fileStats.size,
      storage: useTransloadit ? 'cloud' : 'local',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Crop failed';
    console.error(`[Crop Image] Error:`, errorMessage);

    // Cleanup on error
    if (inputPath) await cleanupTempFile(inputPath);
    if (outputPath) await cleanupTempFile(outputPath);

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
export const cropImageTask = task({
  id: 'crop-image',
  run: async (input: CropImageTaskInput) => {
    return cropImageImpl(input);
  },
});
