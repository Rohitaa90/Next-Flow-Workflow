import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed the database with sample data
 */
async function main() {
  console.log('🌱 Seeding database...');

  // Create sample preset: "Product Marketing Kit Generator"
  const presetProductKit = await prisma.preset.create({
    data: {
      name: 'Product Marketing Kit Generator',
      description: 'Generate complete marketing assets for your product in one workflow',
      category: 'templates',
      nodes: [
        {
          id: 'upload-1',
          type: 'uploadImage',
          position: { x: 100, y: 100 },
          data: { label: 'Upload Product Image' },
        },
        {
          id: 'text-1',
          type: 'textInput',
          position: { x: 100, y: 300 },
          data: { label: 'Product Description', value: 'Enter your product description' },
        },
        {
          id: 'llm-1',
          type: 'runLLM',
          position: { x: 400, y: 100 },
          data: {
            label: 'Generate Marketing Copy',
            model: 'GPT-4o Vision',
            systemPrompt:
              'You are a world-class marketing copywriter. Generate compelling marketing copy for the given product.',
          },
        },
        {
          id: 'llm-2',
          type: 'runLLM',
          position: { x: 400, y: 300 },
          data: {
            label: 'Generate Social Media Posts',
            model: 'GPT-4o Vision',
            systemPrompt: 'Generate 3 engaging social media posts for the product. Format: POST 1: ... POST 2: ...',
          },
        },
        {
          id: 'crop-1',
          type: 'cropImage',
          position: { x: 700, y: 100 },
          data: { label: 'Crop for Social Media', x: 0, y: 0, width: 1080, height: 1080 },
        },
        {
          id: 'crop-2',
          type: 'cropImage',
          position: { x: 700, y: 250 },
          data: { label: 'Crop for Blog', x: 0, y: 0, width: 1200, height: 630 },
        },
      ],
      edges: [
        { id: 'e1', source: 'upload-1', target: 'llm-1' },
        { id: 'e2', source: 'text-1', target: 'llm-2' },
        { id: 'e3', source: 'upload-1', target: 'crop-1' },
        { id: 'e4', source: 'upload-1', target: 'crop-2' },
      ],
    },
  });

  // Create another preset: "Video Content Analyzer"
  const presetVideoAnalyzer = await prisma.preset.create({
    data: {
      name: 'Video Content Analyzer',
      description: 'Extract key frames from video and analyze with AI',
      category: 'templates',
      nodes: [
        {
          id: 'video-1',
          type: 'uploadVideo',
          position: { x: 100, y: 100 },
          data: { label: 'Upload Video' },
        },
        {
          id: 'extract-1',
          type: 'extractFrame',
          position: { x: 350, y: 50 },
          data: { label: 'Extract Thumbnail', timestamp: '00:00:05' },
        },
        {
          id: 'extract-2',
          type: 'extractFrame',
          position: { x: 350, y: 150 },
          data: { label: 'Extract Middle Frame', timestamp: '50%' },
        },
        {
          id: 'extract-3',
          type: 'extractFrame',
          position: { x: 350, y: 250 },
          data: { label: 'Extract Final Frame', timestamp: '95%' },
        },
        {
          id: 'llm-3',
          type: 'runLLM',
          position: { x: 650, y: 150 },
          data: {
            label: 'Analyze Frames',
            model: 'GPT-4o Vision',
            systemPrompt:
              'Analyze these video frames and provide a comprehensive summary of the video content.',
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'video-1', target: 'extract-1' },
        { id: 'e2', source: 'video-1', target: 'extract-2' },
        { id: 'e3', source: 'video-1', target: 'extract-3' },
        { id: 'e4', source: 'extract-1', target: 'llm-3' },
        { id: 'e5', source: 'extract-2', target: 'llm-3' },
        { id: 'e6', source: 'extract-3', target: 'llm-3' },
      ],
    },
  });

  console.log('✅ Database seeded successfully');
  console.log(`📋 Created preset: ${presetProductKit.name}`);
  console.log(`📋 Created preset: ${presetVideoAnalyzer.name}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
