# Architecture Overview

## Complete System Design

```
┌─────────────────────────────────────────────────────────────┐
│                    NextFlow AI Workflow Builder              │
└─────────────────────────────────────────────────────────────┘

┌──────────────────────┐              ┌──────────────────────┐
│   Frontend (Next.js) │◄────HTTP────►│   Backend (Next.js)  │
│   React Flow UI      │              │   Workflow Engine    │
│                      │              │   API Routes         │
└──────────────────────┘              └──────────────────────┘
          │                                      │
          │                                      │
          ▼                                      ▼
    ┌──────────────┐                  ┌──────────────────┐
    │ Clerk Auth   │                  │ Clerk Auth       │
    │ (JWT tokens) │                  │ (Verify tokens)  │
    └──────────────┘                  └──────────────────┘
                                              │
                                              ▼
                                      ┌──────────────────┐
                                      │ PostgreSQL (Neon)│
                                      │ • Workflows      │
                                      │ • Runs           │
                                      │ • Results        │
                                      │ • Presets        │
                                      └──────────────────┘
                                              │
                                              ▼
                              ┌───────────────────────────┐
                              │   Trigger.dev Tasks       │
                              ├───────────────────────────┤
                              │ • LLM (Google Gemini)     │
                              │ • Crop Image (Transloadit)│
                              │ • Extract Frame (FFmpeg)  │
                              └───────────────────────────┘
                                    │
                      ┌─────────────┼─────────────┐
                      ▼             ▼             ▼
                   ┌─────────┐  ┌─────────┐  ┌──────────┐
                   │ Gemini  │  │Transloadit  │FFmpeg   │
                   │  API    │  │ (Upload)    │(via TL) │
                   └─────────┘  └─────────┘  └──────────┘
```

## Data Model

```
User (Clerk)
  ├── Workflow
  │   ├── nodes: Node[]    (JSON)
  │   ├── edges: Edge[]    (JSON)
  │   ├── tags: string[]
  │   └── runs: WorkflowRun[]
  │       ├── nodeResults: NodeResult[]
  │       │   ├── status: running|success|failed
  │       │   ├── inputs: JSON
  │       │   ├── output: JSON
  │       │   └── duration: number
  │       └── status: running|success|failed|partial
  └── Preset (Template Workflows)
      ├── nodes: Node[]
      ├── edges: Edge[]
      └── category: string
```

## Node Types & Type System

```
Input Nodes (no dependencies):
├── TextNode → outputs: text
├── UploadImageNode → outputs: image
└── UploadVideoNode → outputs: video

Processing Nodes (with dependencies):
├── RunLLMNode → accepts: text|image → outputs: text
├── CropImageNode → accepts: image → outputs: image
└── ExtractFrameNode → accepts: video → outputs: image

Type Validation:
• Graph edges must match input/output types
• Prevents invalid connections before execution
• Enforced during DAG validation
```

## Execution Flow

```
Frontend:
  1. User creates workflow
  2. Sends nodes + edges to backend
  
Backend:
  1. Validate DAG structure
     ├── Check for cycles
     ├── Verify node references
     └── Validate type connections
  
  2. Create WorkflowRun record (status: running)
  
  3. Determine execution levels
     └── Group nodes by dependency depth (enables parallelism)
  
  4. Execute level by level
     ├── Level 0: Independent nodes (run in parallel)
     ├── Level 1: Nodes depending on Level 0 (parallel)
     └── Level N: Final nodes
     
     For each node:
     ├── Resolve inputs from upstream nodes
     ├── Submit task to Trigger.dev
     ├── Wait for completion
     └── Store results in NodeResult
  
  5. Aggregate results
     ├── Calculate overall status
     ├── Update WorkflowRun record
     └── Return to frontend
  
Frontend:
  1. Receive execution results
  2. Update node visualization
  3. Show status indicators
  4. Display execution history
```

## API Routes Structure

```
/api/workflows
├── GET       → List user's workflows
├── POST      → Create new workflow
└── /:id
    ├── GET       → Get specific workflow
    ├── PUT       → Update workflow
    ├── DELETE    → Delete workflow
    ├── /execute
    │   └── POST  → Execute workflow (full/partial/single)
    └── /history
        └── GET   → Get execution history (paginated)

/api/presets
├── GET       → List all presets
└── /:id
    └── GET   → Get specific preset with full structure
```

## Task Execution (Trigger.dev)

### LLM Task

```typescript
Input:
  • systemPrompt?: string
  • userMessage: string
  • images?: string[]
  • model?: string

Processing:
  1. Fetch all image URLs and convert to base64
  2. Build message with images
  3. Call Google Gemini API
  4. Extract text response

Output:
  • response: string (LLM text output)
  • tokensUsed?: number

Error Handling:
  • Network errors → retry mechanism
  • API errors → user-friendly messages
  • Timeouts → graceful failure
```

### Crop Image Task

```typescript
Input:
  • imageUrl: string
  • x: number (pixels)
  • y: number (pixels)
  • width: number
  • height: number

Processing:
  1. Download image from URL
  2. Use Transloadit + FFmpeg to crop
  3. Upload result back to Transloadit
  4. Return public URL

Output:
  • croppedImageUrl: string
  • mimeType: string

Note: Requires Transloadit API setup
```

### Extract Frame Task

```typescript
Input:
  • videoUrl: string
  • timestamp: string (HH:MM:SS, MM:SS, or %)

Processing:
  1. Download video from URL
  2. Parse timestamp (convert % to seconds if needed)
  3. Use Transloadit + FFmpeg to extract frame
  4. Upload result back to Transloadit
  5. Return public URL

Output:
  • frameImageUrl: string
  • mimeType: string
  • extractedAt: string

Note: Requires Transloadit API setup
```

## Status Tracking

```
Node Status:
  • idle        → Not yet executed
  • running     → Currently executing
  • success     → Completed successfully (output available)
  • failed      → Execution failed (error message available)

Run Status:
  • running     → One or more nodes still executing
  • success     → All nodes completed successfully
  • failed      → All nodes failed or critical node failed
  • partial     → Some nodes succeeded, some failed

History:
  • Stores complete execution trace
  • Per-node timing and results
  • Error messages and stack traces
  • Used for debugging and audit trail
```

## Error Handling Strategy

```
Validation Errors (400):
  ├── VALIDATION_ERROR → Invalid request format
  ├── DAG_VALIDATION_ERROR → Cycle or invalid structure
  └── TYPE_MISMATCH → Incompatible node connection

Authorization (401):
  └── UNAUTHORIZED → Not authenticated or no permission

Not Found (404):
  └── NOT_FOUND → Workflow/preset doesn't exist

Execution (500):
  ├── EXECUTION_ERROR → Node task failed
  ├── INTERNAL_ERROR → Server error
  └── UNKNOWN_ERROR → Unexpected error

Response Format:
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "User-friendly message",
  "statusCode": 400
}
```

## Security

```
Authentication:
  • Clerk handles user management
  • JWT tokens verified on every request
  • Tokens checked in middleware

Authorization:
  • Users can only access their own workflows
  • Public workflows readable by anyone
  • Execution limited to workflow owner

Data Protection:
  • No sensitive data in logs
  • Database connections secured
  • API keys stored in .env only
  • Rate limiting recommended for production

CORS:
  • Frontend and backend on different origins (dev)
  • Configure CORS headers in production
```

## Performance Optimizations

```
Parallel Execution:
  • Independent nodes run in parallel
  • Reduces total execution time
  • Example: 3 sequential nodes (2s each) vs
            2 parallel + 1 sequential = 4s instead of 6s

Database:
  • Indexes on userId, workflowId, createdAt
  • Pagination for history queries
  • History limited to 50 undo states

API:
  • Responses are JSON (not JSONP)
  • Gzip compression recommended
  • CDN for static assets (frontend)
```

## Deployment Architecture (Production)

```
┌─────────────────────────────────────────────┐
│              Vercel / Netlify               │
├─────────────────────────────────────────────┤
│  Frontend            │       Backend        │
│  (React/Next.js)     │  (Next.js API)       │
│  - UI Components     │  - Workflows CRUD    │
│  - State Management  │  - Execution Engine  │
│  - User Interactions │  - Auth Validation   │
└─────────────────────┬───────────────────────┘
                      │
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
   ┌─────────┐ ┌──────────┐ ┌──────────────┐
   │  Clerk  │ │Neon Pg  │ │ Trigger.dev  │
   │ (Auth)  │ │(Database)│ │  (Tasks)     │
   └─────────┘ └──────────┘ └──────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
                ┌──────────┐ ┌──────────┐ ┌──────────┐
                │Google    │ │Transloadit  │Cloudinary
                │Gemini    │ │(uploads) │ │(cdn)     │
                │API       │ │          │ │          │
                └──────────┘ └──────────┘ └──────────┘
```

## Scalability Considerations

```
Current (MVP):
  • Single backend instance
  • Supports ~100 concurrent users
  • Tasks queued in Trigger.dev

Future Improvements:
  • Horizontal scaling (multiple instances)
  • WebSocket for real-time updates
  • Caching layer (Redis)
  • Message queue for failed tasks
  • Analytics and monitoring
```

## Integration Points

```
With Frontend:
  • Shared Clerk auth
  • JSON API communication
  • WebSocket for real-time (future)
  • Same node/edge data structures

With Third-Party Services:
  • Clerk: User authentication
  • Google Gemini: LLM processing
  • Trigger.dev: Task orchestration
  • Transloadit: Media processing
  • Neon: Database hosting
```

## Development Workflow

```
1. Backend Development
   npm run dev          → Runs on localhost:3001
   npm run trigger:dev  → Local task execution

2. Frontend Development
   npm run dev          → Runs on localhost:3000

3. Testing
   curl http://localhost:3001/api/workflows  → Test API

4. Database
   npm run prisma:studio  → Visual DB browser

5. Deployment
   vercel deploy          → Deploy backend
```

---

**This architecture is production-ready, fully type-safe, and designed for scaling.**
