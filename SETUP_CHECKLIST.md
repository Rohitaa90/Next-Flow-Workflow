# Backend Setup Checklist

Complete this checklist to get the NextFlow backend running.

## Prerequisites ✓

- [ ] Node.js 18+ installed
- [ ] npm or yarn installed
- [ ] PostgreSQL database available (local or cloud)
- [ ] Text editor or IDE

## Accounts & API Keys ✓

- [ ] Clerk account created at [clerk.com](https://clerk.com)
  - [ ] Clerk Publishable Key copied
  - [ ] Clerk Secret Key copied
- [ ] PostgreSQL database URL (Neon recommended)
- [ ] Google Generative AI API key from [console.cloud.google.com](https://console.cloud.google.com)
- [ ] Trigger.dev account (optional, for task execution)
- [ ] Transloadit account (optional, for media processing)

## Installation ✓

```bash
# 1. Navigate to backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Copy environment template
cp .env.example .env.local

# 4. Edit .env.local with your credentials
```

## Configuration ✓

### .env.local

Edit these values:

```
DATABASE_URL=postgresql://username:password@host:5432/nextflow_db
CLERK_SECRET_KEY=sk_test_your_secret_key
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_public_key
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
TRIGGER_SECRET_KEY=optional_trigger_key
TRANSLOADIT_KEY=optional_transloadit_key
TRANSLOADIT_SECRET=optional_transloadit_secret
```

## Database Setup ✓

```bash
# 1. Generate Prisma client
npm run prisma:generate

# 2. Run database migrations
npm run prisma:migrate

# 3. Seed database with sample presets
npx prisma db seed
```

## Start Development Server ✓

```bash
# Start backend on http://localhost:3001
npm run dev
```

## Test API ✓

```bash
# 1. List workflows (should return empty array)
curl http://localhost:3001/api/workflows

# 2. Get presets (should return 2 sample presets)
curl http://localhost:3001/api/presets

# 3. Create a test workflow
curl -X POST http://localhost:3001/api/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Workflow",
    "nodes": [
      {
        "id": "1",
        "type": "textInput",
        "position": { "x": 100, "y": 100 },
        "data": { "label": "Text", "value": "Hello" }
      }
    ],
    "edges": []
  }'
```

## Optional: Advanced Setup ✓

### Trigger.dev Local Development

```bash
npm run trigger:dev
```

This allows testing serverless tasks locally.

### Database Studio

```bash
npm run prisma:studio
```

Opens visual database browser at [localhost:5555](http://localhost:5555)

### TypeScript Type Checking

```bash
npm run lint
```

## Integration with Frontend ✓

See [FRONTEND_INTEGRATION.md](../FRONTEND_INTEGRATION.md) for connecting the frontend.

## Deployment ✓

### Vercel

```bash
# Deploy backend to Vercel
vercel deploy
```

Set environment variables in Vercel dashboard.

### Other Platforms

1. Set all .env.local variables as environment variables
2. Run `npm run build`
3. Start with `npm run start`

## Troubleshooting ✓

### "Database connection failed"

```
✓ Verify DATABASE_URL is correct
✓ Ensure PostgreSQL is running
✓ Check firewall/network access
```

### "Prisma migration error"

```bash
# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

### "Module not found" errors

```bash
# Regenerate Prisma client
npm run prisma:generate
```

### "Unauthorized" on API calls

```
✓ Verify CLERK_SECRET_KEY is set
✓ Check Clerk application is active
✓ Ensure JWT token is valid
```

### Ports already in use

```bash
# Run on different port
PORT=3002 npm run dev
```

## Next Steps ✓

1. [ ] Backend running successfully
2. [ ] Can call API endpoints
3. [ ] Database contains sample presets
4. [ ] Set up frontend integration
5. [ ] Test workflow execution

## Support ✓

- API Documentation: See [API_DOCS.md](./backend/API_DOCS.md)
- Backend README: See [backend/README.md](./backend/README.md)
- Frontend Integration: See [FRONTEND_INTEGRATION.md](./FRONTEND_INTEGRATION.md)

---

Once complete, proceed to [Frontend Setup](../frontend/README.md)
