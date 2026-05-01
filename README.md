# NextFlow - AI Workflow Builder

A visual, node-based workflow builder for creating and executing AI-powered automation pipelines.

## 🚀 Overview

NextFlow is a full-stack application that allows users to create complex AI workflows using a visual drag-and-drop interface. Connect different nodes (text inputs, image uploads, LLM processing, media manipulation) to build powerful automation pipelines.

### Key Features

- 🎨 **Visual Workflow Builder** - Intuitive drag-and-drop interface
- 🤖 **AI Integration** - Google Gemini API for text generation and vision
- 📊 **DAG Validation** - Prevents cycles and validates connections
- ⚡ **Parallel Execution** - Independent nodes run simultaneously
- 📝 **Execution History** - Track all workflow runs with detailed results
- 🔐 **Authentication** - Secure user management with Clerk
- 🎬 **Media Processing** - Image cropping and video frame extraction
- 💾 **Workflow Management** - Save, load, and reuse workflows

## 🏗️ Architecture

```
NextFlow/
├── frontend/          # Next.js 16 + React Flow UI
├── backend/           # Next.js 16 API + Prisma ORM
└── README.md          # This file
```

### Tech Stack

**Frontend:**
- Next.js 16 (App Router)
- React Flow (Visual workflow canvas)
- TypeScript
- Tailwind CSS
- Clerk (Authentication)

**Backend:**
- Next.js 16 (API Routes)
- PostgreSQL + Prisma ORM
- Trigger.dev (Serverless task execution)
- Google Gemini API
- Clerk (Authentication)
- Zod (Validation)

## 📦 Installation

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon recommended)
- Clerk account
- Google Gemini API key
- Trigger.dev account

### Quick Start

1. **Clone the repository**

```bash
git clone https://github.com/yourusername/nextflow.git
cd nextflow
```

2. **Setup Backend**

```bash
cd backend
npm install
cp .env.example .env.local
# Fill in environment variables
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

Backend runs on `http://localhost:3001`

3. **Setup Frontend**

```bash
cd frontend
npm install
cp .env.example .env.local
# Fill in environment variables
npm run dev
```

Frontend runs on `http://localhost:3000`

4. **Setup Trigger.dev** (for async task execution)

```bash
cd backend
npm run trigger:dev
```

See detailed setup instructions in:
- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)

## 🎯 Usage

### Creating Your First Workflow

1. Navigate to `http://localhost:3000/canvas`
2. Drag nodes from the sidebar:
   - **Text Input** - Static text values
   - **Upload Image** - Image file uploads
   - **Run LLM** - AI text generation
   - **Crop Image** - Image manipulation
   - **Extract Frame** - Video frame extraction
3. Connect nodes by dragging from output to input handles
4. Configure each node's parameters
5. Click "Run Workflow" to execute

### Example Workflows

#### Simple AI Chat
```
Text Input → Run LLM
```

#### Image Analysis
```
Upload Image → Run LLM (with vision)
```

#### Video Processing Pipeline
```
Upload Video → Extract Frame → Crop Image → Run LLM
```

## 📚 Documentation

- [Backend API Documentation](./backend/README.md)
- [Frontend Documentation](./frontend/README.md)
- [API Endpoints](#api-endpoints)
- [Node Types](#node-types)

## 🔌 API Endpoints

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

## 🎨 Node Types

### Input Nodes
- **Text Input** - Static text values
- **Upload Image** - Image file uploads
- **Upload Video** - Video file uploads

### Processing Nodes
- **Run LLM** - AI text generation with Google Gemini
  - Supports text and image inputs
  - Configurable system prompts
  - Multi-modal vision capabilities

### Media Nodes
- **Crop Image** - Crop images with pixel coordinates
- **Extract Frame** - Extract frames from videos at specific timestamps

## 🚀 Deployment

### Frontend (Vercel)

```bash
cd frontend
vercel deploy
```

### Backend (Vercel)

```bash
cd backend
vercel deploy
```

### Environment Variables

Set these in your deployment platform:

**Frontend:**
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

**Backend:**
- `DATABASE_URL`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `TRIGGER_SECRET_KEY`
- `TRANSLOADIT_KEY` (optional)
- `TRANSLOADIT_SECRET` (optional)

### Trigger.dev Deployment

```bash
cd backend
npx trigger.dev deploy
```

Don't forget to add environment variables in Trigger.dev dashboard:
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `DATABASE_URL`

## 🛠️ Development

### Run Tests

```bash
# Backend
cd backend
npm run lint

# Frontend
cd frontend
npm run lint
```

### Database Management

```bash
cd backend
npm run prisma:studio  # Open Prisma Studio
npm run prisma:migrate # Run migrations
```

## 🐛 Troubleshooting

### Common Issues

**Workflow not executing:**
- Check Trigger.dev environment variables
- Verify Prisma binary targets include `debian-openssl-3.0.x`
- Check backend logs for errors

**Authentication errors:**
- Verify Clerk keys match between frontend and backend
- Clear browser cookies and try again

**Database connection issues:**
- Check `DATABASE_URL` is correct
- Verify Neon database is accessible
- Run `npm run prisma:generate`

## 📝 License

MIT

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📧 Support

For issues and questions:
- Open an issue on GitHub
- Check existing documentation
- Review error messages in browser console

---

**Built with ❤️ for visual AI workflow automation**
