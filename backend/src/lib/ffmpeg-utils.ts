import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { promisify } from 'util';

// Set FFmpeg path at runtime (not at build time)
function initFFmpegPath() {
  try {
    // Try to find ffmpeg.exe in node_modules
    const nodeModulesPath = path.join(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
    if (fs.existsSync(nodeModulesPath)) {
      const normalizedPath = path.normalize(nodeModulesPath);
      console.log(`[FFmpeg] Found at: ${normalizedPath}`);
      ffmpeg.setFfmpegPath(normalizedPath);
      return;
    }
  } catch (e) {
    console.warn('[FFmpeg] Error checking node_modules path:', e);
  }
  
  // Fallback: try require.resolve at runtime
  try {
    const ffmpegStaticPath = require.resolve('ffmpeg-static');
    // Check if it's a valid string path
    if (typeof ffmpegStaticPath === 'string' && ffmpegStaticPath.length > 0) {
      const ffmpegExePath = ffmpegStaticPath.replace(/index\.js$/, 'ffmpeg.exe');
      if (fs.existsSync(ffmpegExePath)) {
        const normalizedPath = path.normalize(ffmpegExePath);
        console.log(`[FFmpeg] Found via require.resolve: ${normalizedPath}`);
        ffmpeg.setFfmpegPath(normalizedPath);
        return;
      }
    }
  } catch (e) {
    console.warn('[FFmpeg] Error with require.resolve:', e);
  }
  
  console.warn('[FFmpeg] Using system ffmpeg');
}

initFFmpegPath();

const mkdir = promisify(fs.mkdir);
const unlink = promisify(fs.unlink);
const stat = promisify(fs.stat);

/**
 * Download file from URL and save to disk
 */
export async function downloadFile(url: string, outputPath: string): Promise<void> {
  // Handle data: URLs (base64 encoded images)
  if (url.startsWith('data:')) {
    const matches = url.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      throw new Error('Invalid data URL format');
    }
    const buffer = Buffer.from(matches[2], 'base64');
    fs.writeFileSync(outputPath, buffer);
    return;
  }

  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;

    protocol.get(url, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        downloadFile(response.headers.location as string, outputPath)
          .then(resolve)
          .catch(reject);
        return;
      }

      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }

      const writeStream = fs.createWriteStream(outputPath);
      response.pipe(writeStream);
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    }).on('error', reject);
  });
}

/**
 * Crop image using FFmpeg
 */
export async function cropImage(
  inputPath: string,
  outputPath: string,
  xPercent: number = 0,
  yPercent: number = 0,
  widthPercent: number = 100,
  heightPercent: number = 100
): Promise<void> {
  return new Promise((resolve, reject) => {
    // Build crop filter with percentage-based expressions using iw/ih
    const cropFilter = `crop=w=iw*${widthPercent/100}:h=ih*${heightPercent/100}:x=iw*${xPercent/100}:y=ih*${yPercent/100}`;
    
    ffmpeg(inputPath)
      .on('start', function (commandLine) {
        console.log(`[FFmpeg] Crop command: ${commandLine}`);
      })
      .on('error', (err) => {
        console.error(`[FFmpeg] Crop error:`, err);
        reject(new Error(`FFmpeg crop failed: ${err.message}`));
      })
      .on('end', () => {
        console.log(`[FFmpeg] Crop completed`);
        resolve();
      })
      .output(outputPath)
      .videoFilter(cropFilter)
      .run();
  });
}

/**
 * Extract frame from video at specified timestamp
 */
export async function extractFrame(
  inputPath: string,
  outputPath: string,
  timestamp: string = '0'
): Promise<void> {
  // Parse timestamp: convert "50%" to actual seconds if needed
  let seekTime = timestamp;
  
  if (timestamp.includes('%')) {
    // Get video duration first, then calculate seek time
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(inputPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video duration: ${err.message}`));
          return;
        }

        const duration = metadata.format.duration || 0;
        const percentValue = parseInt(timestamp) / 100;
        const calculatedSeek = (duration * percentValue).toString();

        extractFrameWithTimestamp(inputPath, outputPath, calculatedSeek)
          .then(resolve)
          .catch(reject);
      });
    });
  } else {
    return extractFrameWithTimestamp(inputPath, outputPath, seekTime);
  }
}

/**
 * Helper to extract frame with numeric timestamp
 */
function extractFrameWithTimestamp(
  inputPath: string,
  outputPath: string,
  seekTime: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .on('start', function (commandLine) {
        console.log(`[FFmpeg] Extract frame command: ${commandLine}`);
      })
      .on('error', (err) => {
        console.error(`[FFmpeg] Extract frame error:`, err);
        reject(new Error(`FFmpeg extract frame failed: ${err.message}`));
      })
      .on('end', () => {
        console.log(`[FFmpeg] Frame extraction completed`);
        resolve();
      })
      .seek(seekTime)
      .frames(1)
      .output(outputPath)
      .run();
  });
}

/**
 * Ensure output directory exists (in frontend public folder)
 */
export async function ensureOutputDir(dirPath: string = 'public/media'): Promise<string> {
  // Save to frontend public folder instead of backend
  const frontendPath = path.join(process.cwd(), '..', 'frontend', dirPath);
  try {
    await stat(frontendPath);
  } catch {
    await mkdir(frontendPath, { recursive: true });
  }
  return frontendPath;
}

/**
 * Generate unique file path for output files (saves to frontend public folder)
 */
export function generateOutputFilePath(extension: string, prefix: string = 'media'): { filePath: string; url: string } {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const filename = `${prefix}-${timestamp}-${random}${extension}`;
  // Save to frontend public folder
  const filePath = path.join(process.cwd(), '..', 'frontend', 'public', 'media', filename);
  const url = `/media/${filename}`;
  return { filePath, url };
}

/**
 * Ensure temp directory exists (for intermediate files)
 */
export async function ensureTempDir(): Promise<string> {
  const tempDir = path.join(process.cwd(), 'tmp', 'media');
  try {
    await stat(tempDir);
  } catch {
    await mkdir(tempDir, { recursive: true });
  }
  return tempDir;
}

/**
 * Generate unique file path for temp files
 */
export function generateTempFilePath(extension: string): string {
  const tempDir = path.join(process.cwd(), 'tmp', 'media');
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return path.join(tempDir, `${timestamp}-${random}${extension}`);
}

/**
 * Clean up temp file
 */
export async function cleanupTempFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch (err) {
    console.warn(`[FFmpeg] Failed to cleanup temp file ${filePath}:`, err);
  }
}
