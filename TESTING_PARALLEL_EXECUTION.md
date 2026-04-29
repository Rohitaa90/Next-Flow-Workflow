# Phase 5 Parallel Execution - Testing Guide

## ⚡ Quick Start (5 minutes)

### Prerequisites
- Backend running on port 3001: `npm run dev`
- Frontend running on port 3000: `npm run dev`
- Groq/Gemini/Grok API keys configured

### Step 1: Load Test Workflow
1. Open http://localhost:3000/canvas
2. Click **Presets** button (top right)
3. Select **"Parallel Execution Test"** card
4. You should see 3 nodes appear:
   - TextNode: "Hello World"
   - UploadImageNode: with sample image URL
   - RunLLMNode: empty (will receive inputs)

### Step 2: Run Workflow
1. Click **Run Workflow** button
2. First execution will auto-save the workflow
3. Watch backend terminal for execution logs

### Step 3: Verify Parallel Execution

**Expected Backend Logs:**
```
[Workflow Engine] Starting execution with 2 parallel levels
[Workflow Engine] Execution levels: Level 1: textInput, uploadImage | Level 2: runLLM
[Workflow Engine] 🔄 Executing Level 1 (2 nodes in parallel): textInput(...), uploadImage(...)
  ├─ Starting: textInput(...)
  ├─ Starting: uploadImage(...)
[Workflow Engine] ✅ Level 1 completed in ~50ms
[Workflow Engine] 🔄 Executing Level 2 (1 node in parallel): runLLM(...)
  ├─ Starting: runLLM(...)
[Workflow Engine] ✅ Level 2 completed in ~5000ms
[Workflow Engine] 🎯 Workflow execution complete - Total computed time: 5050ms
```

**Expected Frontend:**
1. Nodes will show execution status (green checkmark when done)
2. **History** panel will show:
   ```
   ⚡ Level 1 (2 nodes in parallel)
   ├─ textInput = success (10ms)
   ├─ uploadImage = success (50ms)
   
   ⚡ Level 2 (1 node in parallel)
   ├─ runLLM = success (5000ms)
   │  Output: [LLM response text...]
   ```

## 📊 Performance Verification

### How to Tell Parallelization Works

**Check Timing:**
- If Level 1 took ~50ms (not 60ms), parallelization is working
- If Level 2 took ~5000ms, that's correct (LLM is slow)
- Total time should be ~5050ms, not 5110ms

**Backend Logs Show:**
- Both nodes starting in same level
- Level completing quickly (time of longest node)
- Proper sequencing to next level

### Manual Test: Create Complex DAG

Try this workflow to clearly see parallel benefit:

```
1. Add TextNode "message"
2. Add UploadImageNode with URL
3. Add UploadVideoNode with URL
4. Add RunLLMNode (depends on text + image)
5. Add CropImageNode (depends on image)
6. Connect:
   - text → LLM
   - image → LLM
   - image → Crop (same image, different path)
   - video → Crop (for timestamp)
```

Expected execution:
```
Level 0: TextNode, UploadImageNode, UploadVideoNode (3 parallel)
Level 1: RunLLMNode, CropImageNode (2 parallel)
         - LLM gets text + image
         - Crop gets image + video
```

**Timing expectation:**
- Level 0: ~50ms (slowest of 3)
- Level 1: ~5000ms (slowest of 2, LLM dominates)
- Total: ~5050ms (not 5060+ms if all sequential)

## 🔍 Debugging

### If Logs Don't Show Parallel Levels
1. Check backend terminal is running
2. Ensure `console.log` isn't being suppressed
3. Check `AI_PROVIDER` environment variable is set
4. Verify at least 2 nodes exist at Level 0

### If History Doesn't Show Execution Levels
1. Check database migration: `npx prisma migrate status`
2. If "sync needed", run: `npx prisma migrate dev`
3. Verify `executionLevel` column exists: 
   ```sql
   \d "NodeResult"
   ```

### If Workflow Won't Execute
1. Check that workflow has at least 1 node
2. Verify API token is valid (check Clerk auth)
3. Look for errors in backend logs
4. Check network tab in browser DevTools

## 📋 Test Cases

### ✅ Test 1: Basic Parallel (Preset)
- Workflow: Text + Image → LLM
- Expected: 2 nodes in Level 0
- Pass if: Both start in parallel, results show Level 0 and 1

### ✅ Test 2: Linear Chain
- Workflow: Text → LLM → (nothing)
- Expected: Levels 0 → 1
- Pass if: No parallelization, sequential execution

### ✅ Test 3: Diamond Dependency
- Workflow: A → B & C → D
- Expected: Level 0 (A) → Level 1 (B, C) → Level 2 (D)
- Pass if: B and C run in parallel after A completes

### ✅ Test 4: Multiple Inputs
- Workflow: A, B → C
- Expected: A and B in Level 0, C in Level 1
- Pass if: A and B start simultaneously

## 🎯 Success Criteria

- ✅ Backend logs show execution levels
- ✅ Parallel nodes execute without waiting
- ✅ History panel displays results grouped by level
- ✅ Workflow completes without errors
- ✅ Database stores executionLevel for results

## 📱 UI Elements to Verify

### Presets Modal
- [ ] "Parallel Execution Test" card appears first
- [ ] Card shows ⚡ icon
- [ ] Clicking loads 3-node workflow

### History Panel
- [ ] Opens by clicking History button
- [ ] Shows past runs in reverse chronological order
- [ ] Results grouped by "⚡ Level N" headers
- [ ] Each level shows node count: "(X nodes in parallel)"
- [ ] Nodes display status, duration, and output
- [ ] Purple left border on level groups

### Execution
- [ ] Run Workflow button shows loading state
- [ ] Toast notifications show progress
- [ ] Nodes show green check when complete
- [ ] Red X if any node fails

## 🚀 Optimization Tips

To test with more parallelization benefit:

1. **Add more independent nodes** at Level 0
2. **Use slower operations** (LLM calls, video processing)
3. **Avoid deep chains** (A→B→C→D)
4. **Favor wide DAGs** (many parallel branches)

Example high-parallelization workflow:
```
Text1 + Text2 + Image1 + Image2 + Video1 → 
LLM1 + Crop1 + Extract1 →
LLM2
```

Expected speedup: 2-3x faster than sequential

## 📞 Troubleshooting Checklist

- [ ] Backend running with `npm run dev`
- [ ] Frontend running with `npm run dev`
- [ ] Presets showing in modal
- [ ] Clicking preset loads workflow
- [ ] Run button works
- [ ] Backend logs appear
- [ ] History panel shows results
- [ ] Database has executionLevel data

## 🎉 You Know It's Working When

1. **Backend console shows:**
   ```
   [Workflow Engine] 🔄 Executing Level N (X nodes in parallel)
   ```

2. **History panel shows:**
   ```
   ⚡ Level 1 (2 nodes in parallel)
   ├─ node1 = success
   ├─ node2 = success
   ```

3. **Total execution time** is close to longest node time, not sum

4. **Logs show levels completing in order**, with multiple nodes per level
