# Project Directory Structure

```
Galaxy.Ai/
│
├── frontend/                          # Next.js Frontend (React Flow UI)
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   └── workflow/
│   │   │       ├── FloatingToolbar.tsx
│   │   │       ├── FlowCanvas.tsx
│   │   │       ├── HistoryPanel.tsx
│   │   │       ├── NodeContextMenu.tsx
│   │   │       ├── NodeWrapper.tsx
│   │   │       ├── PresetsModal.tsx
│   │   │       ├── ShortcutsModal.tsx
│   │   │       ├── Sidebar.tsx
│   │   │       └── nodes/
│   │   │           ├── CropImageNode.tsx
│   │   │           ├── ExtractFrameNode.tsx
│   │   │           ├── RunLLMNode.tsx
│   │   │           ├── TextNode.tsx
│   │   │           ├── UploadImageNode.tsx
│   │   │           └── UploadVideoNode.tsx
│   │   └── lib/
│   │       └── utils.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.mjs
│   └── README.md
│
├── backend/                           # Next.js Backend (API + Execution Engine)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── api/
│   │   │       ├── workflows/
│   │   │       │   ├── route.ts              ← GET/POST workflows
│   │   │       │   └── [id]/
│   │   │       │       ├── route.ts          ← GET/PUT/DELETE workflow
│   │   │       │       ├── execute/
│   │   │       │       │   └── route.ts      ← POST execute
│   │   │       │       └── history/
│   │   │       │           └── route.ts      ← GET history
│   │   │       └── presets/
│   │   │           ├── route.ts              ← GET presets
│   │   │           └── [id]/
│   │   │               └── route.ts          ← GET preset
│   │   ├── lib/
│   │   │   ├── schema.ts                    ← Zod schemas (150 lines)
│   │   │   ├── prisma.ts                    ← DB singleton
│   │   │   ├── errors.ts                    ← Error handling
│   │   │   ├── dag-validator.ts             ← DAG validation (220 lines)
│   │   │   ├── workflow-engine.ts           ← Execution engine (260 lines)
│   │   │   └── auth-helpers.ts              ← Auth utilities
│   │   ├── trigger/
│   │   │   ├── llm.ts                       ← LLM task (Google Gemini)
│   │   │   ├── crop-image.ts                ← Crop image task (Transloadit)
│   │   │   └── extract-frame.ts             ← Extract frame task (FFmpeg)
│   │   └── middleware.ts                    ← Clerk middleware
│   ├── prisma/
│   │   ├── schema.prisma                    ← Database schema (150 lines)
│   │   └── seed.ts                          ← Database seeding (2 presets)
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── .env.example
│   ├── README.md                            ← Backend setup guide
│   └── (node_modules/)
│
├── BACKEND_SUMMARY.md                       ← Complete implementation overview
├── ARCHITECTURE.md                          ← System design and data flow
├── FRONTEND_INTEGRATION.md                  ← How to connect frontend to backend
├── SETUP_CHECKLIST.md                       ← Step-by-step setup guide
├── API_DOCS.md                              ← Complete API reference
├── CLAUDE.md
├── AGENTS.md
└── README.md                                ← Project root README

Total Backend Code: ~2,000+ lines (production quality)
Total Frontend Code: Already existing (500+ lines)
```

## Quick Reference

### Run Backend
```bash
cd backend
npm install
cp .env.example .env.local   # Add your API keys
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed           # Add sample presets
npm run dev                  # Runs on localhost:3001
```

### Run Frontend
```bash
cd frontend
npm install
npm run dev                  # Runs on localhost:3000
```

### Key Files by Purpose

**Database & ORM:**
- `backend/prisma/schema.prisma` - All tables defined

**Validation & Schemas:**
- `backend/src/lib/schema.ts` - All request/response types

**DAG Logic:**
- `backend/src/lib/dag-validator.ts` - Cycle detection, topological sort

**Execution:**
- `backend/src/lib/workflow-engine.ts` - Node orchestration
- `backend/src/trigger/*.ts` - Task implementations

**API Routes:**
- `backend/src/app/api/workflows/route.ts` - Workflow CRUD
- `backend/src/app/api/workflows/[id]/execute/route.ts` - Execution

**Authentication:**
- `backend/src/middleware.ts` - Clerk JWT verification
- `backend/src/lib/auth-helpers.ts` - Auth utilities

**Error Handling:**
- `backend/src/lib/errors.ts` - All error types

**Documentation:**
- `BACKEND_SUMMARY.md` - What was built
- `ARCHITECTURE.md` - How it works
- `API_DOCS.md` - API endpoints
- `FRONTEND_INTEGRATION.md` - How to connect
- `SETUP_CHECKLIST.md` - Setup steps

## File Size Summary

Backend Source Code:
```
dag-validator.ts        ~220 lines
workflow-engine.ts      ~260 lines
schema.ts              ~150 lines
API routes             ~300 lines (total)
Trigger tasks          ~240 lines (total)
Middleware/Auth        ~80 lines
Errors                 ~70 lines
Database seed          ~120 lines
─────────────────────────────────
Total:                 ~1,430+ lines
```

Documentation:
```
README.md              ~400 lines
API_DOCS.md            ~400 lines
ARCHITECTURE.md        ~350 lines
FRONTEND_INTEGRATION   ~300 lines
SETUP_CHECKLIST.md     ~150 lines
BACKEND_SUMMARY.md     ~300 lines
─────────────────────────────────
Total:                 ~1,900 lines
```

## Node Types Implemented

```
✅ Text Input Node
   - Input: User text
   - Output: Text

✅ Upload Image Node
   - Input: Image file
   - Output: Image URL

✅ Upload Video Node
   - Input: Video file
   - Output: Video URL

✅ Run LLM Node
   - Input: Text + Images
   - Output: LLM response text
   - Task: Google Gemini API

✅ Crop Image Node
   - Input: Image URL
   - Output: Cropped image URL
   - Task: Transloadit + FFmpeg

✅ Extract Frame Node
   - Input: Video URL
   - Output: Frame image URL
   - Task: Transloadit + FFmpeg
```

## API Endpoints Summary

```
Workflows:
  GET    /api/workflows              List user workflows
  POST   /api/workflows              Create workflow
  GET    /api/workflows/:id          Get workflow
  PUT    /api/workflows/:id          Update workflow
  DELETE /api/workflows/:id          Delete workflow
  POST   /api/workflows/:id/execute  Execute workflow
  GET    /api/workflows/:id/history  Get history

Presets:
  GET    /api/presets                List presets
  GET    /api/presets/:id            Get preset
```

## Two Sample Presets Included

**1. Product Marketing Kit Generator**
```
- 1 image upload
- 1 text input
- 2 LLM processing nodes (parallel)
- 2 image crop nodes
Total: 5 nodes, 4 edges, demonstrates parallelism
```

**2. Video Content Analyzer**
```
- 1 video upload
- 3 frame extraction nodes (at different timestamps)
- 1 LLM analysis node
Total: 5 nodes, 6 edges, demonstrates convergence
```

Both presets automatically seeded into database.

---

**Everything is ready. Next: Frontend Integration (see FRONTEND_INTEGRATION.md)**
