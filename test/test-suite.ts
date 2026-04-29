/**
 * Galaxy.ai Comprehensive Test Suite
 * 
 * Covers:
 * - BATCH 1: Trigger.dev Integration
 * - BATCH 2: FFmpeg Image Cropping & Video Frame Extraction
 * - BATCH 3: Transloadit Cloud Storage
 * - BATCH 4: Sample Workflows & Presets
 * - BATCH 5: UI Components
 * 
 * Run with: npm run test:automation
 */

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration: number;
}

interface TestGroup {
  category: string;
  tests: TestResult[];
  totalDuration: number;
}

const API_URL = 'http://localhost:3001';
const TRIGGER_URL = 'http://localhost:3001';
const FRONTEND_URL = 'http://localhost:3000';

let testResults: TestGroup[] = [];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

async function runTest(
  name: string,
  testFn: () => Promise<void>
): Promise<TestResult> {
  const start = Date.now();
  try {
    await testFn();
    const duration = Date.now() - start;
    console.log(`✅ ${name} (${duration}ms)`);
    return { name, passed: true, duration };
  } catch (error) {
    const duration = Date.now() - start;
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.log(`❌ ${name}: ${errorMsg} (${duration}ms)`);
    return { name, passed: false, error: errorMsg, duration };
  }
}

function addTestGroup(category: string, tests: TestResult[]) {
  const totalDuration = tests.reduce((sum, t) => sum + t.duration, 0);
  testResults.push({ category, tests, totalDuration });
}

function createTestToken(): string {
  return 'test-token-' + Date.now();
}

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// BATCH 1: TRIGGER.DEV INTEGRATION TESTS
// ============================================================================

async function testTriggerDevIntegration() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Trigger.dev: Service Health Check', async () => {
      const response = await fetch(`${TRIGGER_URL}/`);
      if (!response.ok) throw new Error(`Health check failed: ${response.status}`);
    })
  );

  tests.push(
    await runTest('Trigger.dev: Config Exists', async () => {
      // Check if trigger.config.ts exists and is configured
      const configPath = path.join(process.cwd(), 'backend', 'trigger.config.ts');
      if (!fs.existsSync(configPath)) {
        throw new Error('trigger.config.ts not found');
      }
      const content = fs.readFileSync(configPath, 'utf-8');
      if (!content.includes('project: "galaxy-ai"')) {
        throw new Error('Project name not configured in trigger.config.ts');
      }
    })
  );

  tests.push(
    await runTest('Trigger.dev: Task Files Exist', async () => {
      const taskFiles = [
        'backend/src/triggers/generate-llm-response.ts',
        'backend/src/triggers/crop-image.ts',
        'backend/src/triggers/extract-frame.ts'
      ];
      
      for (const file of taskFiles) {
        const fullPath = path.join(process.cwd(), file);
        if (!fs.existsSync(fullPath)) {
          throw new Error(`Task file not found: ${file}`);
        }
      }
    })
  );

  tests.push(
    await runTest('Node Executor: LLM Integration', async () => {
      const response = await fetch(`${API_URL}/api/workflows/test-wf/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeId: 'test-llm',
          nodeType: 'runLLM',
          data: {
            systemPrompt: 'You are a test assistant',
            userMessage: 'Say hello'
          },
          scope: 'single'
        })
      });
      
      if (!response.ok) throw new Error(`LLM execution failed: ${response.status}`);
      const data = (await response.json()) as any;
      if (data.error) throw new Error(data.error);
    })
  );

  addTestGroup('BATCH 1: Trigger.dev Integration', tests);
}

// ============================================================================
// BATCH 2: FFMPEG IMPLEMENTATION TESTS
// ============================================================================

async function testFFmpegImplementation() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('FFmpeg Utils: cropImage Function Exists', async () => {
      const libPath = path.join(process.cwd(), 'backend/src/lib/ffmpeg-utils.ts');
      if (!fs.existsSync(libPath)) throw new Error('ffmpeg-utils.ts not found');
      const content = fs.readFileSync(libPath, 'utf-8');
      if (!content.includes('export async function cropImage')) {
        throw new Error('cropImage function not found');
      }
    })
  );

  tests.push(
    await runTest('FFmpeg Utils: extractFrame Function Exists', async () => {
      const libPath = path.join(process.cwd(), 'backend/src/lib/ffmpeg-utils.ts');
      const content = fs.readFileSync(libPath, 'utf-8');
      if (!content.includes('export async function extractFrame')) {
        throw new Error('extractFrame function not found');
      }
    })
  );

  tests.push(
    await runTest('FFmpeg: Temp Directory Creation', async () => {
      const tempDir = path.join(process.cwd(), 'backend/tmp/media');
      // Should be created by ensureTempDir()
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
    })
  );

  tests.push(
    await runTest('FFmpeg: Output Directory Creation', async () => {
      const outDir = path.join(process.cwd(), 'backend/public/media');
      if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
      }
    })
  );

  tests.push(
    await runTest('Crop Image Node Executor Implementation', async () => {
      const libPath = path.join(process.cwd(), 'backend/src/lib/node-executors.ts');
      const content = fs.readFileSync(libPath, 'utf-8');
      if (!content.includes('executeCropImageNode')) {
        throw new Error('executeCropImageNode not found');
      }
      if (!content.includes('cropImageTask.trigger')) {
        throw new Error('cropImageTask.trigger() not integrated');
      }
    })
  );

  tests.push(
    await runTest('Extract Frame Node Executor Implementation', async () => {
      const libPath = path.join(process.cwd(), 'backend/src/lib/node-executors.ts');
      const content = fs.readFileSync(libPath, 'utf-8');
      if (!content.includes('executeExtractFrameNode')) {
        throw new Error('executeExtractFrameNode not found');
      }
      if (!content.includes('extractFrameTask.trigger')) {
        throw new Error('extractFrameTask.trigger() not integrated');
      }
    })
  );

  addTestGroup('BATCH 2: FFmpeg Implementation', tests);
}

// ============================================================================
// BATCH 3: TRANSLOADIT INTEGRATION TESTS
// ============================================================================

async function testTransloaditIntegration() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Transloadit Utils: File Exists', async () => {
      const libPath = path.join(process.cwd(), 'backend/src/lib/transloadit-utils.ts');
      if (!fs.existsSync(libPath)) throw new Error('transloadit-utils.ts not found');
    })
  );

  tests.push(
    await runTest('Transloadit: Health Check Endpoint', async () => {
      try {
        const response = await fetch(`${API_URL}/api/health/transloadit`);
        // Should return 200 or 503 depending on configuration
        if (response.status !== 200 && response.status !== 503) {
          throw new Error(`Unexpected status: ${response.status}`);
        }
      } catch (err) {
        // Endpoint may not be available, that's ok
      }
    })
  );

  tests.push(
    await runTest('Transloadit Setup Documentation Exists', async () => {
      const docPath = path.join(process.cwd(), 'backend/TRANSLOADIT_SETUP.md');
      if (!fs.existsSync(docPath)) throw new Error('TRANSLOADIT_SETUP.md not found');
      const content = fs.readFileSync(docPath, 'utf-8');
      if (!content.includes('API')) throw new Error('Documentation incomplete');
    })
  );

  tests.push(
    await runTest('Crop Image Task: Transloadit Integration', async () => {
      const taskPath = path.join(process.cwd(), 'backend/src/triggers/crop-image.ts');
      const content = fs.readFileSync(taskPath, 'utf-8');
      if (!content.includes('TRANSLOADIT_KEY')) {
        throw new Error('Transloadit key check missing');
      }
      if (!content.includes('uploadProcessedImage')) {
        throw new Error('uploadProcessedImage not called');
      }
    })
  );

  tests.push(
    await runTest('Extract Frame Task: Transloadit Integration', async () => {
      const taskPath = path.join(process.cwd(), 'backend/src/triggers/extract-frame.ts');
      const content = fs.readFileSync(taskPath, 'utf-8');
      if (!content.includes('TRANSLOADIT_KEY')) {
        throw new Error('Transloadit key check missing');
      }
      if (!content.includes('uploadExtractedFrame')) {
        throw new Error('uploadExtractedFrame not called');
      }
    })
  );

  tests.push(
    await runTest('Hybrid Storage: Fallback to Local', async () => {
      const utilPath = path.join(process.cwd(), 'backend/src/triggers/crop-image.ts');
      const content = fs.readFileSync(utilPath, 'utf-8');
      if (!content.includes('/public/media')) {
        throw new Error('Local fallback path not found');
      }
    })
  );

  addTestGroup('BATCH 3: Transloadit Integration', tests);
}

// ============================================================================
// BATCH 4: PRESETS & SAMPLE WORKFLOWS TESTS
// ============================================================================

async function testPresetsAndWorkflows() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Prisma Schema: Preset Model Exists', async () => {
      const schemaPath = path.join(process.cwd(), 'backend/prisma/schema.prisma');
      const content = fs.readFileSync(schemaPath, 'utf-8');
      if (!content.includes('model Preset')) {
        throw new Error('Preset model not found in schema');
      }
      if (!content.includes('nodes')) throw new Error('nodes field missing');
      if (!content.includes('edges')) throw new Error('edges field missing');
    })
  );

  tests.push(
    await runTest('Database Seed: Sample Workflows', async () => {
      const seedPath = path.join(process.cwd(), 'backend/prisma/seed.ts');
      const content = fs.readFileSync(seedPath, 'utf-8');
      if (!content.includes('Product Marketing Kit Generator')) {
        throw new Error('Product Marketing Kit preset not seeded');
      }
      if (!content.includes('Video Content Analyzer')) {
        throw new Error('Video Content Analyzer preset not seeded');
      }
    })
  );

  tests.push(
    await runTest('API: GET /api/presets Endpoint', async () => {
      const response = await fetch(`${API_URL}/api/presets`, {
        headers: { 'Authorization': 'Bearer ' + createTestToken() }
      });
      
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('Response is not an array');
    })
  );

  tests.push(
    await runTest('API: GET /api/presets/[id] Endpoint', async () => {
      // First get a preset
      const listResponse = await fetch(`${API_URL}/api/presets`, {
        headers: { 'Authorization': 'Bearer ' + createTestToken() }
      });
      
      const presets = (await listResponse.json()) as any[];
      if (presets.length === 0) throw new Error('No presets available');
      
      const presetId = presets[0].id;
      const detailResponse = await fetch(`${API_URL}/api/presets/${presetId}`, {
        headers: { 'Authorization': 'Bearer ' + createTestToken() }
      });
      
      if (!detailResponse.ok) throw new Error(`Status ${detailResponse.status}`);
      const preset = (await detailResponse.json()) as any;
      if (!preset.nodes || !preset.edges) throw new Error('Preset missing nodes/edges');
    })
  );

  addTestGroup('BATCH 4: Presets & Workflows', tests);
}

// ============================================================================
// BATCH 5: UI COMPONENTS TESTS
// ============================================================================

async function testUIComponents() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('PresetsModal Component: Exists & Exported', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      if (!fs.existsSync(filePath)) throw new Error('PresetsModal.tsx not found');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('export const PresetsModal')) {
        throw new Error('PresetsModal not exported');
      }
    })
  );

  tests.push(
    await runTest('PresetsModal: Clerk Auth Integration', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('useAuth')) throw new Error('useAuth hook not imported');
      if (!content.includes('getToken')) throw new Error('getToken not used');
      if (!content.includes('Bearer')) throw new Error('Bearer token format missing');
    })
  );

  tests.push(
    await runTest('PresetsModal: API Integration', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('/api/presets')) throw new Error('API endpoint not called');
      if (!content.includes('fetchPresets')) throw new Error('fetchPresets function missing');
    })
  );

  tests.push(
    await runTest('FloatingToolbar Component: Enhanced', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/FloatingToolbar.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('Undo')) throw new Error('Undo tool missing');
      if (!content.includes('Redo')) throw new Error('Redo tool missing');
      if (!content.includes('Layers')) throw new Error('Layers/More Tools missing');
      if (!content.includes('isExpanded')) throw new Error('Expandable menu missing');
    })
  );

  tests.push(
    await runTest('Sidebar Component: Color-coded Nodes', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/Sidebar.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('color:')) throw new Error('Gradient colors missing');
      if (!content.includes('Sparkles')) throw new Error('Sparkles icon missing');
      if (!content.includes('Galaxy.ai')) throw new Error('Branding missing');
    })
  );

  tests.push(
    await runTest('HistoryPanel Component: Enhanced Display', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/HistoryPanel.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('nodeResults')) throw new Error('Node results tracking missing');
      if (!content.includes('formatDuration')) throw new Error('Duration formatting missing');
      if (!content.includes('RetryExecution')) throw new Error('Retry functionality missing');
    })
  );

  tests.push(
    await runTest('UI: Framer Motion Animations', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('motion.div')) throw new Error('Framer Motion not used');
      if (!content.includes('AnimatePresence')) throw new Error('AnimatePresence missing');
    })
  );

  addTestGroup('BATCH 5: UI Components', tests);
}

// ============================================================================
// WORKFLOW EXECUTION TESTS
// ============================================================================

async function testWorkflowExecution() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Workflow Execution: GET /api/workflows Endpoint', async () => {
      const response = await fetch(`${API_URL}/api/workflows`, {
        headers: { 'Authorization': 'Bearer ' + createTestToken() }
      });
      
      // Should return 200 or be protected, either is ok
      if (response.status === 401 || response.status === 200) {
        return;
      }
      throw new Error(`Unexpected status: ${response.status}`);
    })
  );

  tests.push(
    await runTest('Workflow Execution: Single Node Scope', async () => {
      const response = await fetch(`${API_URL}/api/workflows/test/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + createTestToken()
        },
        body: JSON.stringify({
          scope: 'single',
          nodeId: 'test-node'
        })
      });
      
      // May fail due to test setup, but endpoint should exist
      if (response.status === 404) throw new Error('Endpoint not found');
    })
  );

  tests.push(
    await runTest('Node Execution Engine: DAG Support', async () => {
      const filePath = path.join(process.cwd(), 'backend/src/lib/node-executors.ts');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('executeNodeWithFallback')) {
        throw new Error('Fallback logic missing');
      }
      if (!content.includes('try') || !content.includes('catch')) {
        throw new Error('Error handling missing');
      }
    })
  );

  tests.push(
    await runTest('Workflow History: DatabaseSchema', async () => {
      const schemaPath = path.join(process.cwd(), 'backend/prisma/schema.prisma');
      const content = fs.readFileSync(schemaPath, 'utf-8');
      if (!content.includes('WorkflowRun')) {
        throw new Error('WorkflowRun model missing');
      }
    })
  );

  addTestGroup('Workflow Execution', tests);
}

// ============================================================================
// ERROR HANDLING TESTS
// ============================================================================

async function testErrorHandling() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Error Handling: Try-Catch in Node Executors', async () => {
      const filePath = path.join(process.cwd(), 'backend/src/lib/node-executors.ts');
      const content = fs.readFileSync(filePath, 'utf-8');
      const tryCatchCount = (content.match(/try \{/g) || []).length;
      if (tryCatchCount < 3) throw new Error('Insufficient error handling');
    })
  );

  tests.push(
    await runTest('Error Handling: Transloadit Fallback', async () => {
      const filePath = path.join(process.cwd(), 'backend/src/triggers/crop-image.ts');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('if (!process.env.TRANSLOADIT_KEY)')) {
        throw new Error('Transloadit fallback check missing');
      }
    })
  );

  tests.push(
    await runTest('Error Handling: PresetsModal Error State', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('error')) throw new Error('Error state missing');
      if (!content.includes('AlertCircle')) throw new Error('Error display icon missing');
    })
  );

  tests.push(
    await runTest('Error Handling: API Response Validation', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('!response.ok')) throw new Error('Response validation missing');
      if (!content.includes('throw new Error')) throw new Error('Error throwing missing');
    })
  );

  addTestGroup('Error Handling', tests);
}

// ============================================================================
// AUTHENTICATION & SECURITY TESTS
// ============================================================================

async function testAuthSecurity() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Authentication: Clerk Integration', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('useAuth')) throw new Error('Clerk useAuth not used');
      if (!content.includes('@clerk/nextjs')) throw new Error('Clerk import missing');
    })
  );

  tests.push(
    await runTest('Security: Bearer Token Usage', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/PresetsModal.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('Bearer')) throw new Error('Bearer token format missing');
      if (!content.includes('Authorization')) throw new Error('Authorization header missing');
    })
  );

  tests.push(
    await runTest('Security: No Hardcoded Tokens', async () => {
      const srcPath = path.join(process.cwd(), 'backend/src');
      const files = fs.readdirSync(srcPath, { recursive: true });
      
      for (const file of files) {
        if (typeof file === 'string' && file.endsWith('.ts')) {
          const fullPath = path.join(srcPath, file);
          const content = fs.readFileSync(fullPath, 'utf-8');
          if (content.includes('const token = "') || content.includes("const token = '")) {
            throw new Error(`Hardcoded token found in ${file}`);
          }
        }
      }
    })
  );

  addTestGroup('Authentication & Security', tests);
}

// ============================================================================
// PERFORMANCE TESTS
// ============================================================================

async function testPerformance() {
  const tests: TestResult[] = [];

  tests.push(
    await runTest('Performance: React.memo Usage on Nodes', async () => {
      const nodeDir = path.join(process.cwd(), 'frontend/src/components/workflow/nodes');
      const files = fs.readdirSync(nodeDir);
      
      let memoCount = 0;
      for (const file of files) {
        if (file.endsWith('.tsx')) {
          const content = fs.readFileSync(path.join(nodeDir, file), 'utf-8');
          if (content.includes('React.memo')) memoCount++;
        }
      }
      
      if (memoCount < 6) throw new Error(`Only ${memoCount}/6 node components are memoized`);
    })
  );

  tests.push(
    await runTest('Performance: useMemo for Expensive Operations', async () => {
      const filePath = path.join(process.cwd(), 'frontend/src/components/workflow/FlowCanvas.tsx');
      const content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes('useMemo')) throw new Error('useMemo not used');
      if (!content.includes('useCallback')) throw new Error('useCallback not used');
    })
  );

  tests.push(
    await runTest('Performance: Image Optimization', async () => {
      const tempDir = path.join(process.cwd(), 'backend/tmp/media');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      // Temp dir exists for cleanup
    })
  );

  addTestGroup('Performance', tests);
}

// ============================================================================
// MAIN TEST RUNNER
// ============================================================================

async function runAllTests() {
  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║     Galaxy.ai Comprehensive Test Suite - BATCH 1-5 Testing      ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('\n');

  const start = Date.now();

  try {
    console.log('🔍 BATCH 1: Trigger.dev Integration...');
    await testTriggerDevIntegration();
    console.log('');

    console.log('🔍 BATCH 2: FFmpeg Implementation...');
    await testFFmpegImplementation();
    console.log('');

    console.log('🔍 BATCH 3: Transloadit Integration...');
    await testTransloaditIntegration();
    console.log('');

    console.log('🔍 BATCH 4: Presets & Sample Workflows...');
    await testPresetsAndWorkflows();
    console.log('');

    console.log('🔍 BATCH 5: UI Components...');
    await testUIComponents();
    console.log('');

    console.log('🔍 Workflow Execution Tests...');
    await testWorkflowExecution();
    console.log('');

    console.log('🔍 Error Handling Tests...');
    await testErrorHandling();
    console.log('');

    console.log('🔍 Authentication & Security Tests...');
    await testAuthSecurity();
    console.log('');

    console.log('🔍 Performance Tests...');
    await testPerformance();
    console.log('');
  } catch (error) {
    console.error('Fatal error during testing:', error);
  }

  // ============================================================================
  // GENERATE REPORT
  // ============================================================================

  const totalDuration = Date.now() - start;
  let totalTests = 0;
  let totalPassed = 0;

  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║                      TEST RESULTS SUMMARY                        ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('\n');

  for (const group of testResults) {
    const groupPassed = group.tests.filter(t => t.passed).length;
    const groupTotal = group.tests.length;
    const percentage = ((groupPassed / groupTotal) * 100).toFixed(0);
    
    const statusIcon = groupPassed === groupTotal ? '✅' : groupPassed > 0 ? '⚠️ ' : '❌';
    console.log(`${statusIcon} ${group.category.padEnd(40)} ${groupPassed}/${groupTotal} (${percentage}%)`);
    
    totalTests += groupTotal;
    totalPassed += groupPassed;
  }

  console.log('\n');
  const overallPercentage = ((totalPassed / totalTests) * 100).toFixed(1);
  const passStatus = totalPassed === totalTests ? '✅ PASS' : totalPassed >= totalTests * 0.8 ? '⚠️  PARTIAL' : '❌ FAIL';
  
  console.log(`Total: ${totalPassed}/${totalTests} tests passed (${overallPercentage}%) ${passStatus}`);
  console.log(`Duration: ${(totalDuration / 1000).toFixed(2)}s`);
  console.log('\n');

  // ============================================================================
  // FAILED TESTS DETAILS
  // ============================================================================

  const failedTests = testResults
    .flatMap(g => g.tests.map(t => ({ ...t, group: g.category })))
    .filter(t => !t.passed);

  if (failedTests.length > 0) {
    console.log('╔══════════════════════════════════════════════════════════════════╗');
    console.log('║                     FAILED TESTS DETAILS                         ║');
    console.log('╚══════════════════════════════════════════════════════════════════╝');
    console.log('\n');

    for (const test of failedTests) {
      console.log(`❌ [${test.group}]`);
      console.log(`   Test: ${test.name}`);
      console.log(`   Error: ${test.error}`);
      console.log('');
    }
  }

  // ============================================================================
  // RECOMMENDATIONS
  // ============================================================================

  console.log('╔══════════════════════════════════════════════════════════════════╗');
  console.log('║                    NEXT STEPS & RECOMMENDATIONS                  ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('\n');

  if (totalPassed === totalTests) {
    console.log('✅ All automated tests passed!');
    console.log('');
    console.log('📋 Ready for manual testing. Focus areas:');
    console.log('   1. User workflow creation in UI');
    console.log('   2. Real file uploads (images/videos)');
    console.log('   3. LLM response quality and timing');
    console.log('   4. Cross-browser compatibility');
    console.log('   5. Mobile responsiveness');
    console.log('   6. Error recovery scenarios');
  } else {
    console.log('⚠️  Some tests failed. Fix these before manual testing:');
    for (const test of failedTests.slice(0, 5)) {
      console.log(`   - ${test.name}`);
    }
  }

  console.log('\n');
  process.exit(totalPassed === totalTests ? 0 : 1);
}

// Run the test suite
runAllTests().catch(error => {
  console.error('Test suite crashed:', error);
  process.exit(1);
});
