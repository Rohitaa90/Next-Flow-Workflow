# Frontend Integration Guide

This document explains how to integrate the NextFlow frontend with the backend.

## Backend Setup (First)

Follow the [Backend README](./backend/README.md) setup instructions first:

1. Install dependencies
2. Configure `.env.local`
3. Setup database
4. Start backend on port 3001

## Frontend Configuration

### 1. Update API Endpoint

In `frontend/src/lib/utils.ts`, add:

```typescript
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
```

### 2. Create API Client

Create `frontend/src/lib/api.ts`:

```typescript
import { API_BASE_URL } from './utils';

async function apiCall(
  endpoint: string,
  options: RequestInit = {},
) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!data.success) {
    throw new Error(data.message || 'API error');
  }

  return data.data;
}

export const workflowAPI = {
  // List workflows
  getWorkflows: () => 
    apiCall('/workflows'),

  // Create workflow
  createWorkflow: (payload: any) =>
    apiCall('/workflows', { method: 'POST', body: JSON.stringify(payload) }),

  // Get specific workflow
  getWorkflow: (id: string) =>
    apiCall(`/workflows/${id}`),

  // Update workflow
  updateWorkflow: (id: string, payload: any) =>
    apiCall(`/workflows/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Delete workflow
  deleteWorkflow: (id: string) =>
    apiCall(`/workflows/${id}`, { method: 'DELETE' }),

  // Execute workflow
  executeWorkflow: (id: string, scope: 'full' | 'partial' | 'single', nodeIds?: string[]) =>
    apiCall(`/workflows/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ scope, nodeIds }),
    }),

  // Get execution history
  getWorkflowHistory: (id: string, page = 1, limit = 10) =>
    apiCall(`/workflows/${id}/history?page=${page}&limit=${limit}`),
};

export const presetAPI = {
  // List all presets
  getPresets: () =>
    apiCall('/presets'),

  // Get specific preset
  getPreset: (id: string) =>
    apiCall(`/presets/${id}`),
};
```

### 3. Update FlowCanvas Component

In `frontend/src/components/workflow/FlowCanvas.tsx`, add execution support:

```typescript
import { workflowAPI } from '@/lib/api';

// In FlowCanvas component:

const handleExecuteWorkflow = async () => {
  setIsRunning(true);
  try {
    // Save workflow first
    const savedWorkflow = await workflowAPI.createWorkflow({
      name: 'Current Workflow',
      nodes: nodes,
      edges: edges,
    });

    // Execute it
    const result = await workflowAPI.executeWorkflow(savedWorkflow.id, 'full');
    
    // Update UI with results
    console.log('Execution result:', result);
    
    // Update node statuses based on results
    const nodeResults = new Map(result.nodeResults.map((r) => [r.nodeId, r]));
    
    setNodes(prevNodes => 
      prevNodes.map(node => ({
        ...node,
        data: {
          ...node.data,
          status: nodeResults.get(node.id)?.status || 'idle',
          output: nodeResults.get(node.id)?.output,
        },
      }))
    );
  } catch (error) {
    console.error('Execution failed:', error);
  } finally {
    setIsRunning(false);
  }
};

// Hook this to Ctrl+Enter keyboard shortcut (already in code)
```

### 4. Add Preset Loading

Create `frontend/src/components/workflow/PresetsModal.tsx` integration:

```typescript
import { useEffect, useState } from 'react';
import { presetAPI } from '@/lib/api';

export const PresetsModal = ({ isOpen, onClose, onSelectPreset }) => {
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      presetAPI.getPresets().then(setPresets).catch(console.error).finally(() => setLoading(false));
    }
  }, [isOpen]);

  const handleSelectPreset = async (presetId) => {
    const preset = await presetAPI.getPreset(presetId);
    onSelectPreset(preset.nodes, preset.edges);
    onClose();
  };

  // Render preset list...
};
```

### 5. Update History Panel

In `frontend/src/components/workflow/HistoryPanel.tsx`:

```typescript
import { workflowAPI } from '@/lib/api';

export const HistoryPanel = ({ workflowId }) => {
  const [history, setHistory] = useState([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (workflowId) {
      workflowAPI.getWorkflowHistory(workflowId, page).then(data => {
        setHistory(data.runs);
      });
    }
  }, [workflowId, page]);

  // Render history...
};
```

## Clerk Setup (Shared)

Both frontend and backend use Clerk:

### 1. Create Clerk Application

Visit [clerk.com](https://clerk.com):
1. Create new application
2. Copy Publishable Key and Secret Key

### 2. Frontend Configuration

In `frontend/.env.local`:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_***
```

In `frontend/src/app/layout.tsx`:

```typescript
import { ClerkProvider } from '@clerk/nextjs';

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
```

### 3. Backend Configuration

In `backend/.env.local`:

```
CLERK_SECRET_KEY=sk_test_***
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_***
```

The middleware will automatically protect all API routes.

## Environment Variables Summary

### Frontend (.env.local)

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_***
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Backend (.env.local)

```
DATABASE_URL=postgresql://user:pass@localhost/nextflow
CLERK_SECRET_KEY=sk_test_***
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_***
GOOGLE_GENERATIVE_AI_API_KEY=***
TRIGGER_SECRET_KEY=***
TRANSLOADIT_KEY=***
TRANSLOADIT_SECRET=***
```

## Running Both Together

### Terminal 1: Backend

```bash
cd backend
npm run dev
# Runs on http://localhost:3001
```

### Terminal 2: Frontend

```bash
cd frontend
npm run dev
# Runs on http://localhost:3000
```

## Data Flow

1. **User creates workflow** → Frontend saves via `POST /api/workflows`
2. **User edits nodes** → Frontend updates via `PUT /api/workflows/:id`
3. **User executes** → Frontend calls `POST /api/workflows/:id/execute`
4. **Backend orchestrates execution**:
   - Validates DAG
   - Determines execution order
   - Executes nodes via Trigger.dev tasks
   - Returns node results
5. **Frontend receives results** and updates node visualization

## WebSocket Support (Future)

For real-time execution updates, implement WebSocket:

```typescript
// backend/src/app/api/ws/route.ts
import { WebSocketHandler } from '@trigger.dev/sdk';

// frontend
const ws = new WebSocket('ws://localhost:3001/api/ws');
ws.onmessage = (event) => {
  const { nodeId, status, output } = JSON.parse(event.data);
  // Update node in real-time
};
```

## Testing the Integration

1. Start both servers
2. Sign in with Clerk
3. Create a workflow
4. Add nodes and connect them
5. Click execute (or press Ctrl+Enter)
6. Watch execution progress
7. View results in History panel

## Troubleshooting

### "Unauthorized" Error

- Verify Clerk token is being sent
- Check CLERK_SECRET_KEY in backend

### "Workflow not found"

- Verify frontend saves workflow first
- Check workflowId is correct

### "Type mismatch" Error

- Ensure node connections match type system
- Text → Text, Image → Image, Video → Video

### Execution Hangs

- Check Trigger.dev is running (`npm run trigger:dev`)
- Verify Google Gemini API key is set
- Check Transloadit credentials for media nodes

---

See [API Documentation](./backend/API_DOCS.md) for complete endpoint reference.
