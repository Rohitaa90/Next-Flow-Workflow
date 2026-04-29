/**
 * Manual Testing Checklist for Galaxy.ai
 * 
 * Use this after automation tests pass
 * Check off each item as you test
 */

# BATCH 1: TRIGGER.DEV INTEGRATION - Manual Testing

## Task Queue System
- [ ] Create a workflow with multiple nodes
- [ ] Run workflow and verify tasks appear in Trigger.dev dashboard
- [ ] Check task execution logs
- [ ] Verify task retry mechanism works (intentionally fail a task)
- [ ] Check fallback mechanism when Trigger.dev is offline

## LLM Task Execution
- [ ] Run TextInput + RunLLM workflow
- [ ] Verify response appears in real-time
- [ ] Check response quality and relevance
- [ ] Test with different system prompts
- [ ] Verify timeout handling for long responses

---

# BATCH 2: FFMPEG IMPLEMENTATION - Manual Testing

## Image Cropping
- [ ] Upload a test image (JPG/PNG)
- [ ] Apply crop node with different percentage values
- [ ] Verify cropped image dimensions are correct
- [ ] Test edge cases (100% crop, 0% crop)
- [ ] Check output image quality
- [ ] Verify temp files are cleaned up after operation

## Video Frame Extraction
- [ ] Upload a test video (MP4/WebM)
- [ ] Extract frame at different timestamps (absolute seconds)
- [ ] Extract frame at percentage-based timestamps (50%)
- [ ] Verify extracted frame quality
- [ ] Test with different video formats
- [ ] Check video duration calculation is correct

## File Management
- [ ] Verify /backend/tmp/media directory cleans up temporary files
- [ ] Check /backend/public/media directory contains processed files
- [ ] Monitor disk space usage during file processing
- [ ] Test cleanup on error scenarios

---

# BATCH 3: TRANSLOADIT INTEGRATION - Manual Testing

## Cloud Upload Configuration
- [ ] Set TRANSLOADIT_KEY and TRANSLOADIT_SECRET in .env
- [ ] Run health check: GET /api/health/transloadit
- [ ] Verify "connected: true" response
- [ ] Check Transloadit dashboard for uploaded files

## Hybrid Storage Testing
- [ ] Test WITH Transloadit configured:
  - [ ] Upload image via CropImage node
  - [ ] Verify file uploaded to Transloadit
  - [ ] Check response includes cloud URL
  - [ ] Download file from cloud URL
- [ ] Test WITHOUT Transloadit configured:
  - [ ] Remove TRANSLOADIT_KEY from .env
  - [ ] Upload image via CropImage node
  - [ ] Verify file stored locally in /public/media
  - [ ] Check response includes local URL

## Error Handling
- [ ] Test with invalid TRANSLOADIT credentials
- [ ] Verify fallback to local storage works
- [ ] Check error messages are user-friendly
- [ ] Test recovery after credential update

---

# BATCH 4: PRESETS & SAMPLE WORKFLOWS - Manual Testing

## Database Seeding
- [ ] Run: npx prisma db seed
- [ ] Verify "Product Marketing Kit Generator" appears in presets
- [ ] Verify "Video Content Analyzer" appears in presets
- [ ] Check preset nodes are correctly structured
- [ ] Verify edges connect nodes properly

## Presets API
- [ ] GET /api/presets returns list of presets
- [ ] GET /api/presets/[id] returns full preset details
- [ ] Load preset into canvas without errors
- [ ] Verify all nodes appear in correct positions
- [ ] Check all edges connect correctly

## Preset Loading in UI
- [ ] Click "Templates" button in toolbar
- [ ] Wait for presets to load in modal
- [ ] See loading spinner during fetch
- [ ] Click on a preset template
- [ ] Verify nodes appear in canvas
- [ ] Verify workflow is editable after loading

---

# BATCH 5: UI COMPONENTS - Manual Testing

## PresetsModal
- [ ] Modal opens with smooth animation
- [ ] All presets load and display
- [ ] Cards have proper gradient backgrounds
- [ ] Hover effects work smoothly
- [ ] Click preset loads it into canvas
- [ ] Close button works
- [ ] Clicking outside modal closes it
- [ ] Error state displays correctly

## FloatingToolbar
- [ ] Select tool is visible and clickable
- [ ] Pan tool works correctly
- [ ] Templates button opens PresetsModal
- [ ] "More Tools" button expands/collapses
- [ ] Undo/Redo buttons visible in expanded menu
- [ ] All tools have tooltips with keyboard shortcuts
- [ ] Toolbar is always visible and accessible

## Sidebar
- [ ] Sidebar collapses/expands smoothly
- [ ] Node types display with color-coded icons
- [ ] Search filter works
- [ ] Dragging nodes to canvas works
- [ ] Clicking nodes adds them to canvas
- [ ] Profile section shows user info
- [ ] Animations are smooth and not jarring

## HistoryPanel
- [ ] History panel opens from toolbar (if available)
- [ ] Past workflow runs display
- [ ] Click run to see details
- [ ] Status indicators show correct colors
- [ ] Duration displays correctly
- [ ] Retry button works for failed runs
- [ ] Node results display when clicked

## Visual Polish
- [ ] Dark theme is consistent across all components
- [ ] Gradients render smoothly
- [ ] No visual glitches on hover/interaction
- [ ] Text is readable on all backgrounds
- [ ] Animations don't cause lag

---

# WORKFLOW EXECUTION - Manual Testing

## Single Node Execution
- [ ] Run single TextInput node
- [ ] Run single CropImage node
- [ ] Run single RunLLM node
- [ ] Verify node status updates correctly
- [ ] Check output in node details

## Partial Execution
- [ ] Create workflow with 5+ nodes
- [ ] Select 2-3 nodes
- [ ] Execute selected nodes only
- [ ] Verify only selected nodes run
- [ ] Other nodes remain unchanged

## Full Workflow Execution
- [ ] Create complete workflow: Image → Crop → LLM → Output
- [ ] Execute entire workflow
- [ ] Wait for all nodes to complete
- [ ] Verify results are correct
- [ ] Check execution time
- [ ] Verify history records the run

## Parallel Execution
- [ ] Create workflow with two independent branches
- [ ] Both branches should execute simultaneously
- [ ] Check execution logs for timing
- [ ] Verify both results are correct
- [ ] Monitor CPU/memory usage

---

# ERROR HANDLING - Manual Testing

## Network Errors
- [ ] Simulate network disconnect during file upload
- [ ] Verify graceful error message
- [ ] Check retry mechanism works
- [ ] Ensure UI doesn't freeze

## Invalid Input
- [ ] Upload unsupported file format
- [ ] Verify error message is clear
- [ ] Set invalid crop percentages (negative values)
- [ ] Verify validation catches it

## API Failures
- [ ] Trigger.dev offline: workflow should fallback to local execution
- [ ] Transloadit offline: should fallback to local storage
- [ ] Database connection lost: should show error state
- [ ] Authentication failure: should redirect to login

## Resource Limits
- [ ] Upload very large file (>500MB)
- [ ] Verify timeout or rejection with message
- [ ] Test with many workflows in history
- [ ] Ensure pagination works

---

# PERFORMANCE - Manual Testing

## File Processing Speed
- [ ] Time crop operation on 1MB image: should be <5s
- [ ] Time frame extraction on 10MB video: should be <10s
- [ ] Time LLM response: should be <30s
- [ ] Monitor memory during operations

## UI Responsiveness
- [ ] Add 100+ nodes to canvas
- [ ] Pan and zoom still smooth
- [ ] No UI freezing
- [ ] History panel loads quickly

## Concurrent Operations
- [ ] Run multiple workflows simultaneously
- [ ] Run multiple nodes in same workflow
- [ ] Check queue management in Trigger.dev
- [ ] Verify no race conditions

---

# AUTHENTICATION & SECURITY - Manual Testing

## Clerk Authentication
- [ ] Sign in with test account
- [ ] Verify JWT token obtained
- [ ] Make API calls with token
- [ ] Verify token in Authorization header
- [ ] Sign out and verify access denied

## Protected Routes
- [ ] Try accessing /api/presets without token: should fail
- [ ] Try accessing /api/workflows without token: should fail
- [ ] Verify only authenticated users see presets

## Token Expiration
- [ ] Test with expired token
- [ ] Verify refresh mechanism works
- [ ] Check error handling for invalid tokens

---

# CROSS-BROWSER TESTING

- [ ] **Chrome**: All features work
- [ ] **Firefox**: All features work
- [ ] **Safari**: All features work
- [ ] **Edge**: All features work
- [ ] **Mobile Chrome**: Touch interactions work
- [ ] **Mobile Safari**: Touch interactions work

---

# MOBILE RESPONSIVENESS

- [ ] Sidebar collapses on mobile
- [ ] Toolbar adapts to mobile screen
- [ ] Modal is touch-friendly
- [ ] Canvas zooms properly on touch
- [ ] No horizontal scrolling
- [ ] Text is readable on small screens

---

# FINAL VALIDATION CHECKLIST

- [ ] All automation tests pass
- [ ] All manual test items checked
- [ ] No console errors in browser
- [ ] No errors in backend logs
- [ ] Performance meets expectations
- [ ] UI is polished and professional
- [ ] Documentation is accurate
- [ ] Ready for production deployment

---

**Testing Date:** __________
**Tester Name:** __________
**Browser/Device:** __________
**Overall Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________________________________________________
_______________________________________________________________________________
_______________________________________________________________________________
