# NextFlow Backend API

Complete backend implementation for the NextFlow AI Workflow Builder.

## Overview

This is a production-grade backend for the NextFlow AI workflow engine, built with:

- **Next.js 16** - App Router for API routes
- **TypeScript** - Full type safety
- **PostgreSQL (Neon)** - Database with Prisma ORM
- **Clerk** - Authentication
- **Trigger.dev** - Serverless task execution
- **Google Gemini API** - LLM processing
- **Transloadit** - File upload and media processing
- **Zod** - Request validation

## Key Features

### ✅ Complete

- **DAG Validation** - Prevents cycles, validates node connections
- **Type-Safe Workflows** - Enforces input/output type compatibility
- **Parallel Execution** - Independent nodes execute in parallel
- **Workflow History** - Full execution tracking with node-level details
- **Sample Presets** - Two ready-to-use workflow templates
- **Authentication** - Clerk integration for user management
- **Error Handling** - Comprehensive, user-friendly error responses
- **API Documentation** - Fully documented endpoints

### 🔄 Trigger.dev Tasks

All node execution runs as Trigger.dev tasks:

1. **LLM Node** - Google Gemini API with multi-image support
2. **Crop Image Node** - FFmpeg-based image cropping via Transloadit
3. **Extract Frame Node** - FFmpeg-based video frame extraction via Transloadit

### 📊 Data Model

- **User** - Clerk-managed user profiles
- **Workflow** - DAG structure (nodes + edges)
- **WorkflowRun** - Execution instance with results
- **NodeResult** - Per-node execution details
- **Preset** - Reusable workflow templates

## Project Structure

```
backend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── api/
│   │       ├── workflows/
│   │       │   ├── route.ts           # GET/POST workflows
│   │       │   └── [id]/
│   │       │       ├── route.ts       # GET/PUT/DELETE specific workflow
│   │       │       ├── execute/       # POST to execute
│   │       │       └── history/       # GET execution history
│   │       └── presets/
│   │           ├── route.ts           # GET presets
│   │           └── [id]/              # GET specific preset
│   ├── lib/
│   │   ├── schema.ts                  # Zod validation schemas
│   │   ├── prisma.ts                  # Prisma client singleton
│   │   ├── errors.ts                  # Error types & helpers
│   │   ├── dag-validator.ts           # DAG validation logic
│   │   ├── workflow-engine.ts         # Execution orchestrator
│   │   └── auth-helpers.ts            # Auth & response helpers
│   ├── trigger/
│   │   ├── llm.ts                     # LLM task
│   │   ├── crop-image.ts              # Crop image task
│   │   └── extract-frame.ts           # Extract frame task
│   └── middleware.ts                  # Clerk middleware
├── prisma/
│   ├── schema.prisma                  # Database schema
│   └── seed.ts                        # Database seeding
├── package.json
├── tsconfig.json
├── next.config.ts
├── .env.example
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon recommended)
- Clerk account with keys
- Google Generative AI API key
- Trigger.dev account with API key
- Transloadit account with keys

### Installation

1. **Clone and install dependencies**

```bash
cd backend
npm install
```

2. **Configure environment variables**

```bash
cp .env.example .env.local
```

Fill in all required values:

```
DATABASE_URL=postgresql://...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
GOOGLE_GENERATIVE_AI_API_KEY=...
TRIGGER_SECRET_KEY=...
TRANSLOADIT_KEY=...
TRANSLOADIT_SECRET=...
```

3. **Setup database**

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database with presets
npx prisma db seed
```

4. **Start development server**

```bash
npm run dev
```

Backend will run on `http://localhost:3001`

## API Endpoints

### Workflows

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workflows` | List user's workflows |
| POST | `/api/workflows` | Create new workflow |
| GET | `/api/workflows/[id]` | Get workflow details |
| PUT | `/api/workflows/[id]` | Update workflow |
| DELETE | `/api/workflows/[id]` | Delete workflow |
| POST | `/api/workflows/[id]/execute` | Execute workflow |
| GET | `/api/workflows/[id]/history` | Get execution history |

### Presets

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/presets` | List all presets |
| GET | `/api/presets/[id]` | Get preset details |

## API Usage Examples

### Create Workflow

```bash
POST /api/workflows
Content-Type: application/json

{
  "name": "My Workflow",
  "description": "Processing pipeline",
  "nodes": [
    {
      "id": "1",
      "type": "textInput",
      "position": { "x": 100, "y": 100 },
      "data": { "label": "Text Input", "value": "Hello" }
    },
    {
      "id": "2",
      "type": "runLLM",
      "position": { "x": 300, "y": 100 },
      "data": {
        "label": "Process with LLM",
        "systemPrompt": "You are helpful"
      }
    }
  ],
  "edges": [
    { "id": "e1-2", "source": "1", "target": "2" }
  ]
}
```

### Execute Workflow

```bash
POST /api/workflows/abc123/execute
Content-Type: application/json

{
  "scope": "full"
}
```

Or execute specific nodes:

```bash
POST /api/workflows/abc123/execute
Content-Type: application/json

{
  "scope": "partial",
  "nodeIds": ["1", "2"]
}
```

### Get Execution History

```bash
GET /api/workflows/abc123/history?page=1&limit=10
```

Response includes:
- All execution runs
- Per-node status and results
- Duration and timestamps
- Error messages if any

## Type System

The workflow enforces strict type compatibility:

| Node Type | Output | Accepts |
|-----------|--------|---------|
| textInput | text | - |
| uploadImage | image | - |
| uploadVideo | video | - |
| runLLM | text | text, image |
| cropImage | image | image |
| extractFrame | image | video |

You cannot connect a text node to an image-only processor.

## Execution Model

### Full Workflow Execution

1. Validates DAG structure
2. Determines execution levels (parallel groups)
3. Executes each level sequentially (nodes in same level run in parallel)
4. Tracks per-node status and results
5. Returns aggregated results

### Node Dependencies

- Nodes wait only for their direct dependencies
- Outputs automatically flow to dependent nodes
- Type mismatches caught before execution

### Status Tracking

Each run has status: `running | success | failed | partial`

- **success** - All nodes succeeded
- **failed** - One or more nodes failed
- **partial** - Some nodes succeeded, some failed

## Error Handling

All errors follow consistent format:

```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Human-readable message",
  "statusCode": 400
}
```

Error codes:
- `VALIDATION_ERROR` - Invalid request
- `NOT_FOUND` - Workflow/preset not found
- `UNAUTHORIZED` - Auth required or permission denied
- `DAG_VALIDATION_ERROR` - Invalid workflow structure
- `TYPE_MISMATCH` - Connection type incompatibility
- `EXECUTION_ERROR` - Node execution failure

## Transloadit Setup (Optional)

For image cropping and video frame extraction:

1. Get Transloadit credentials from [transloadit.com](https://transloadit.com)
2. Add to `.env.local`:
   ```
   TRANSLOADIT_KEY=your_key
   TRANSLOADIT_SECRET=your_secret
   ```
3. Implement assembly instructions in `src/trigger/crop-image.ts` and `src/trigger/extract-frame.ts`

## Frontend Integration

The frontend connects to this backend:

1. **Authentication** - Uses Clerk (same keys)
2. **Workflow Management** - CRUD operations via API
3. **Execution** - POST to execute endpoint
4. **History** - GET history endpoint
5. **Real-time Updates** - Use WebSocket or polling on history endpoint

## Sample Presets

Two production-ready presets are included:

### 1. Product Marketing Kit Generator

Multi-node workflow demonstrating:
- Parallel LLM processing branches
- Image cropping for different formats
- Complex dependencies and convergence

### 2. Video Content Analyzer

Video processing workflow demonstrating:
- Multiple frame extractions at different timestamps
- Aggregating results for analysis
- Image-to-LLM pipeline

## Development

### Run TypeScript checks

```bash
npm run lint
```

### View database

```bash
npm run prisma:studio
```

### Run Trigger.dev locally

```bash
npm run trigger:dev
```

## Deployment

### Environment Setup

Set production environment variables on your deployment platform.

### Database

Use Neon PostgreSQL or similar managed service.

### Clerk

Configure production Clerk keys.

### Trigger.dev

Deploy tasks with:
```bash
npx trigger.dev deploy
```

## Next Steps

1. ✅ Implement Transloadit integration for media processing
2. ✅ Add WebSocket support for real-time execution updates
3. ✅ Implement workflow versioning
4. ✅ Add performance monitoring and analytics
5. ✅ Create public workflow sharing
6. ✅ Add workflow scheduling/automation

## Support

For issues or questions:
- Check API documentation below
- Review error codes and messages
- Check Clerk, Trigger.dev, and Gemini API docs

---

**Built with ❤️ for the AI workflow generation**
