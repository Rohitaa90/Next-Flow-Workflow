# Frontend-Backend Integration Guide

## ✅ Setup Complete!

Frontend is now configured to connect with backend running on `localhost:3002`.

---

## Files Created/Updated

### 1. **Environment Configuration**
**File**: `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:3002
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### 2. **API Client Utilities**
**File**: `src/lib/api.ts`
- Generic `apiRequest()` function for all API calls
- `workflowsApi` - Workflows CRUD operations
- `presetsApi` - Presets CRUD operations
- Server-side API call handler

**File**: `src/lib/hooks.ts`
- `useApi()` - Generic hook for authenticated API calls
- `useWorkflows()` - Workflows-specific hook
- `usePresets()` - Presets-specific hook
- Handles Clerk authentication automatically

### 3. **Clerk Integration**
**File**: `src/app/layout.tsx`
- Added `ClerkProvider` wrapper around entire app
- Enables authentication for all components

### 4. **Dependencies Added**
- `@clerk/nextjs@^5.0.0` - Authentication
- `zod@^3.22.4` - Runtime validation

---

## Usage Examples

### Using Hooks (Client Components)
```tsx
'use client';

import { useWorkflows, usePresets } from '@/lib/hooks';
import { useEffect } from 'react';

export function MyComponent() {
  const { list: listWorkflows } = useWorkflows();
  const { list: listPresets } = usePresets();

  useEffect(() => {
    // Fetch workflows
    listWorkflows({
      onSuccess: (data) => console.log('Workflows:', data),
      onError: (error) => console.error('Error:', error),
    });

    // Fetch presets
    listPresets();
  }, []);

  return <div>Integrated!</div>;
}
```

### Creating Resources
```tsx
const { create } = useWorkflows();

create({
  name: 'My Workflow',
  description: 'Test workflow',
  nodes: [],
  edges: [],
}, {
  onSuccess: (data) => console.log('Created:', data),
});
```

### Executing Workflows
```tsx
const { execute } = useWorkflows();

execute('workflow-id', 'full', {
  onSuccess: (result) => console.log('Executed:', result),
});
```

---

## Backend Requirements

### ✅ Backend Status
- Server running on `localhost:3002`
- All 8 API endpoints implemented
- Clerk authentication active
- Database connected to Neon PostgreSQL

### API Endpoints Available
- `GET /api/workflows` - List user's workflows
- `POST /api/workflows` - Create workflow
- `GET /api/workflows/:id` - Get workflow details
- `PUT /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow
- `POST /api/workflows/:id/execute` - Execute workflow
- `GET /api/workflows/:id/history` - Get execution history
- `GET /api/presets` - List presets
- `GET /api/presets/:id` - Get preset details
- `POST /api/presets` - Create preset
- `DELETE /api/presets/:id` - Delete preset

---

## Frontend Startup

### Development
```bash
cd frontend
npm run dev
```
Frontend will start on `http://localhost:3000` and connect to backend at `http://localhost:3002`.

### Build
```bash
npm run build
npm start
```

---

## Authentication Flow

1. User visits frontend (localhost:3000)
2. Clerk authenticates user
3. User gets JWT token from Clerk
4. Frontend includes token in all API requests
5. Backend validates token with Clerk
6. API endpoints return user-specific data

**Test Credentials:**
- Published Key: `pk_test_Z2FtZS1zaGluZXItMjQuY2xlcmsuYWNjb3VudHMuZGV2JA`
- Secret Key: `sk_test_i5nOGONT5yAU0EX3kVmTLnOPj2qRS0C8HC7R2sS9Yu`

---

## Next Steps

1. **Start Frontend**: `npm run dev` in frontend folder
2. **Login with Clerk**: Create/login with test account
3. **Test Workflows**: Create, list, and execute workflows
4. **Test Presets**: View and use preset templates
5. **Monitor**: Check browser console for API responses

---

## Troubleshooting

### API calls returning 401 Unauthorized
- Check Clerk login status
- Verify tokens in `.env.local`
- Check browser DevTools > Network tab for token in Authorization header

### Backend connection refused
- Ensure backend is running: `npm run dev -p 3002` in backend folder
- Verify `NEXT_PUBLIC_API_URL` in `.env.local`

### CORS errors
- Backend middleware handles authentication, not CORS
- Frontend and backend on localhost should work fine

---

## Architecture

```
Frontend (localhost:3000)
  ├── ClerkProvider
  ├── Components using useWorkflows() / usePresets()
  └── Calls useApi() hooks
      └── Makes fetch requests with Clerk tokens
          └── Backend API (localhost:3002)
              ├── Validates Clerk tokens
              ├── Queries Prisma/Database
              └── Returns data
```

---

## Environment Variables Reference

### Frontend (.env.local)
- `NEXT_PUBLIC_API_URL` - Backend API base URL
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `CLERK_SECRET_KEY` - Clerk secret key (for server-side)

### Backend (.env.local)
- `DATABASE_URL` - PostgreSQL connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `CLERK_SECRET_KEY` - Clerk secret key
- `GOOGLE_GENERATIVE_AI_API_KEY` - Google Gemini API key
- `TRIGGER_API_KEY` - Trigger.dev API key

---

**Status**: ✅ Ready for testing!
