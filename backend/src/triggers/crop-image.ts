import { task } from "@trigger.dev/sdk";
import {
  downloadFile,
  cropImage,
  ensureTempDir,
  ensureOutputDir,
  generateTempFilePath,
  generateOutputFilePath,
  cleanupTempFile,
} from '@/lib/ffmpeg-utils';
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

  try {
    const {
      imageUrl,
      xPercent = 0,
      yPercent = 0,
      widthPercent = 100,
      heightPercent = 100,
    } = input;

    console.log(`[Crop Image] Input received:`, JSON.stringify(input));
    console.log(`[Crop Image] Starting crop: ${imageUrl}`);
    
    if (!imageUrl || imageUrl.trim() === '') {
      throw new Error('No image URL provided');
    }
    
    console.log(`[Crop Image] Crop params: x=${xPercent}% y=${yPercent}% w=${widthPercent}% h=${heightPercent}%`);

    // Ensure directories exist
    await ensureTempDir();
    await ensureOutputDir('/public/media');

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

    // Save to local storage
    const { filePath: finalPath, url } = generateOutputFilePath('.jpg', 'crop');
    console.log(`[Crop Image] Saving to local storage: ${finalPath}`);
    fs.copyFileSync(outputPath, finalPath);

    // Cleanup temp files
    await cleanupTempFile(inputPath);
    await cleanupTempFile(outputPath);

    console.log(`[Crop Image] Crop completed successfully: ${url}`);

    return {
      success: true,
      output: url,
      message: `Successfully cropped image at ${xPercent}%, ${yPercent}% with ${widthPercent}% width, ${heightPercent}% height`,
      croppingParams: { xPercent, yPercent, widthPercent, heightPercent },
      size: fileStats.size,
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
 * Trigger.dev v4 task
 */
export const cropImageTask = task({
  id: 'crop-image',
  run: async (payload: CropImageTaskInput) => {
    return cropImageImpl(payload);
  },
});
