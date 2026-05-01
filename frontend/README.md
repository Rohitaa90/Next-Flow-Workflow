# NextFlow Frontend

Visual workflow builder interface for the NextFlow AI Workflow Engine.

## Overview

This is the frontend application for NextFlow, built with:

- **Next.js 16** - React framework with App Router
- **TypeScript** - Full type safety
- **React Flow** - Visual workflow canvas
- **Tailwind CSS** - Styling
- **Clerk** - Authentication
- **Framer Motion** - Animations

## Features

### ✅ Implemented

- **Visual Workflow Builder** - Drag-and-drop node-based interface
- **Real-time Execution** - Live status updates during workflow execution
- **Node Types**:
  - Text Input - Static text values
  - Upload Image - Image file uploads
  - Upload Video - Video file uploads
  - Run LLM - AI text generation with Gemini
  - Crop Image - Image cropping with coordinates
  - Extract Frame - Video frame extraction
- **Workflow Management** - Save, load, and manage workflows
- **Execution History** - View past workflow runs with results
- **Authentication** - Secure user authentication with Clerk
- **Responsive Design** - Works on desktop and tablet

## Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── canvas/              # Main workflow canvas page
│   │   ├── login/               # Login page
│   │   ├── signup/              # Signup page
│   │   ├── layout.tsx           # Root layout
│   │   ├── page.tsx             # Landing page
│   │   └── globals.css          # Global styles
│   ├── components/
│   │   ├── landing/             # Landing page components
│   │   ├── workflow/            # Workflow canvas components
│   │   │   ├── FlowCanvas.tsx   # Main canvas component
│   │   │   ├── nodes/           # Custom node components
│   │   │   ├── FloatingToolbar.tsx
│   │   │   ├── HistoryPanel.tsx
│   │   │   └── LoadWorkflowModal.tsx
│   │   └── common/              # Shared components
│   ├── hooks/
│   │   ├── useWorkflowExecution.ts
│   │   ├── useWorkflowManager.ts
│   │   └── useSingleNodeExecution.ts
│   ├── lib/
│   │   └── api.ts               # API client
│   └── context/
│       └── ToastContext.tsx     # Toast notifications
├── public/
│   └── media/                   # Uploaded media files
├── middleware.ts                # Clerk auth middleware
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- Backend API running (see `backend/README.md`)
- Clerk account with keys

### Installation

1. **Install dependencies**

```bash
cd frontend
npm install
```

2. **Configure environment variables**

```bash
cp .env.example .env.local
```

Fill in required values:

```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

3. **Start development server**

```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## Usage

### Creating a Workflow

1. Navigate to `/canvas`
2. Drag nodes from the left sidebar onto the canvas
3. Connect nodes by dragging from output handles to input handles
4. Configure node parameters by clicking on them
5. Click "Save" to save your workflow
6. Click "Run Workflow" to execute

### Node Configuration

#### Text Input Node
- **Value**: Enter static text

#### Upload Image Node
- **Upload**: Select image file from your computer
- **Output**: Image URL for downstream nodes

#### Upload Video Node
- **Upload**: Select video file from your computer
- **Output**: Video URL for downstream nodes

#### Run LLM Node
- **System Prompt** (optional): Set AI behavior
- **User Message**: Your prompt to the AI
- **Images** (optional): Connect image nodes for vision capabilities
- **Output**: AI-generated text response

#### Crop Image Node
- **Image URL**: Connect from upload image node
- **X, Y**: Top-left corner coordinates (pixels)
- **Width, Height**: Crop dimensions (pixels)
- **Output**: Cropped image URL

#### Extract Frame Node
- **Video URL**: Connect from upload video node
- **Timestamp**: Time in format HH:MM:SS (e.g., 00:00:05)
- **Output**: Extracted frame image URL

### Execution Modes

- **Full Workflow**: Execute all nodes in the workflow
- **Partial Execution**: Select specific nodes and execute them with dependencies
- **Single Node**: Execute a single node independently

### Viewing Results

- **Real-time Status**: Nodes show running/success/error status during execution
- **Output Display**: Results appear directly in the node
- **History Panel**: View past executions with timestamps and results

## API Integration

The frontend communicates with the backend API:

```typescript
// Example: Execute workflow
const response = await workflowsApi.execute(
  workflowId,
  'full',
  getToken
);

// Example: Get workflow history
const history = await workflowsApi.history(
  workflowId,
  page,
  limit,
  token
);
```

## Development

### Run linter

```bash
npm run lint
```

### Build for production

```bash
npm run build
```

### Type checking

TypeScript is checked automatically during build.

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Set environment variables:
   - `NEXT_PUBLIC_API_URL`
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
4. Deploy

### Other Platforms

Build the app:
```bash
npm run build
npm start
```

## Troubleshooting

### Authentication Issues
- Verify Clerk keys are correct
- Check that backend uses same Clerk keys
- Clear browser cookies and try again

### Workflow Not Executing
- Check browser console for errors
- Verify backend API is running
- Check network tab for failed requests

### Nodes Not Connecting
- Ensure output type matches input type
- Text outputs can only connect to text inputs
- Image outputs can only connect to image inputs

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

MIT

---

**Built with ❤️ for visual AI workflow creation**
