# API Documentation

## Base URL

Development: `http://localhost:3001/api`

All endpoints require authentication (Clerk JWT token).

## Response Format

### Success Response

```json
{
  "success": true,
  "data": { /* ... */ },
  "statusCode": 200
}
```

### Error Response

```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Error description",
  "statusCode": 400
}
```

---

## Endpoints

### Workflows

#### GET /workflows

List all workflows for authenticated user.

**Query Parameters:**
- None

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "abc123",
      "name": "My Workflow",
      "description": "Description",
      "tags": ["tag1", "tag2"],
      "isPublic": false,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "_count": {
        "runs": 5
      }
    }
  ]
}
```

---

#### POST /workflows

Create a new workflow.

**Request Body:**

```json
{
  "name": "My Workflow",
  "description": "Optional description",
  "nodes": [
    {
      "id": "1",
      "type": "textInput",
      "position": { "x": 100, "y": 100 },
      "data": { "label": "Text Input", "value": "" }
    },
    {
      "id": "2",
      "type": "runLLM",
      "position": { "x": 300, "y": 100 },
      "data": {
        "label": "Run LLM",
        "model": "GPT-4o Vision",
        "systemPrompt": "You are helpful"
      }
    }
  ],
  "edges": [
    { "id": "e1-2", "source": "1", "target": "2" }
  ],
  "tags": ["marketing", "ai"]
}
```

**Response:** (201 Created)

```json
{
  "success": true,
  "data": {
    "id": "abc123",
    "userId": "user_123",
    "name": "My Workflow",
    "description": "Optional description",
    "nodes": [ /* ... */ ],
    "edges": [ /* ... */ ],
    "tags": ["marketing", "ai"],
    "isPublic": false,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

**Validation:**
- `name`: Required, max 100 chars
- `nodes`: Array of valid Node objects
- `edges`: Array of valid Edge objects
- Type compatibility enforced

---

#### GET /workflows/:id

Get specific workflow details.

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "abc123",
    "name": "My Workflow",
    "description": "Description",
    "nodes": [ /* ... */ ],
    "edges": [ /* ... */ ],
    "tags": ["tag1"],
    "isPublic": false,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z",
    "_count": {
      "runs": 5
    }
  }
}
```

---

#### PUT /workflows/:id

Update an existing workflow.

**Request Body:** (Same as POST, all fields optional)

```json
{
  "name": "Updated Name",
  "nodes": [ /* ... */ ],
  "edges": [ /* ... */ ]
}
```

**Response:** Updated workflow object

---

#### DELETE /workflows/:id

Delete a workflow.

**Response:**

```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Workflow deleted"
  }
}
```

---

#### POST /workflows/:id/execute

Execute a workflow.

**Request Body:**

```json
{
  "scope": "full",
  "nodeIds": []
}
```

**Scope Options:**
- `"full"` - Execute entire workflow (default)
- `"partial"` - Execute only specified nodes (requires nodeIds)
- `"single"` - Execute single node (nodeIds array with 1 element)

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "run_123",
    "workflowId": "abc123",
    "userId": "user_123",
    "status": "success",
    "scope": "full",
    "startTime": "2024-01-01T00:00:00Z",
    "endTime": "2024-01-01T00:00:05Z",
    "duration": 5000,
    "errorMessage": null,
    "nodeResults": [
      {
        "nodeId": "1",
        "nodeType": "textInput",
        "status": "success",
        "duration": 100,
        "inputs": {},
        "output": "Hello world",
        "errorMessage": null
      },
      {
        "nodeId": "2",
        "nodeType": "runLLM",
        "status": "success",
        "duration": 2500,
        "inputs": {
          "systemPrompt": "You are helpful",
          "userMessage": "Hello world"
        },
        "output": "LLM response here",
        "errorMessage": null
      }
    ]
  }
}
```

**Status Values:**
- `running` - Execution in progress
- `success` - All nodes succeeded
- `failed` - One or more nodes failed
- `partial` - Some nodes succeeded, some failed

---

#### GET /workflows/:id/history

Get execution history for a workflow.

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Results per page (default: 10)

**Response:**

```json
{
  "success": true,
  "data": {
    "runs": [
      {
        "id": "run_123",
        "workflowId": "abc123",
        "userId": "user_123",
        "status": "success",
        "scope": "full",
        "startTime": "2024-01-01T00:00:00Z",
        "endTime": "2024-01-01T00:00:05Z",
        "duration": 5000,
        "nodeResults": [
          {
            "nodeId": "1",
            "nodeType": "textInput",
            "status": "success",
            "duration": 100,
            "errorMessage": null
          }
        ]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 42,
      "pages": 5
    }
  }
}
```

---

### Presets

#### GET /presets

Get all available workflow presets.

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "preset_1",
      "name": "Product Marketing Kit Generator",
      "description": "Generate complete marketing assets",
      "category": "templates",
      "createdAt": "2024-01-01T00:00:00Z"
    },
    {
      "id": "preset_2",
      "name": "Video Content Analyzer",
      "description": "Extract and analyze video frames",
      "category": "templates",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

#### GET /presets/:id

Get specific preset with full workflow structure.

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "preset_1",
    "name": "Product Marketing Kit Generator",
    "description": "Generate complete marketing assets",
    "category": "templates",
    "nodes": [ /* ... */ ],
    "edges": [ /* ... */ ],
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

---

## Node Types

### textInput

**Data:**
```json
{
  "label": "Text Input",
  "value": "Initial text content"
}
```

**Output:** text

---

### uploadImage

**Data:**
```json
{
  "label": "Upload Image",
  "value": "https://example.com/image.jpg"
}
```

**Output:** image URL

---

### uploadVideo

**Data:**
```json
{
  "label": "Upload Video",
  "value": "https://example.com/video.mp4"
}
```

**Output:** video URL

---

### runLLM

**Data:**
```json
{
  "label": "Run LLM",
  "model": "GPT-4o Vision",
  "systemPrompt": "You are a helpful assistant",
  "userMessage": "User query here",
  "images": [
    "https://example.com/image1.jpg",
    "https://example.com/image2.jpg"
  ]
}
```

**Inputs (from connected nodes):**
- `images`: From uploadImage or cropImage nodes
- `userMessage`: From textInput nodes (overrides node value)

**Output:** text response from LLM

---

### cropImage

**Data:**
```json
{
  "label": "Crop Image",
  "x": 0,
  "y": 0,
  "width": 512,
  "height": 512
}
```

**Inputs (from connected nodes):**
- `imageUrl`: From uploadImage or cropImage nodes

**Output:** cropped image URL

**Note:** Requires Transloadit setup

---

### extractFrame

**Data:**
```json
{
  "label": "Extract Frame",
  "timestamp": "00:00:05"
}
```

**Inputs (from connected nodes):**
- `videoUrl`: From uploadVideo nodes

**Output:** extracted frame image URL

**Timestamp Formats:**
- `HH:MM:SS` - Hour:Minute:Second
- `MM:SS` - Minute:Second
- `50%` - Percentage through video

**Note:** Requires Transloadit setup

---

## Error Codes

| Code | Status | Description |
|------|--------|-------------|
| VALIDATION_ERROR | 400 | Invalid request body or parameters |
| NOT_FOUND | 404 | Workflow or preset not found |
| UNAUTHORIZED | 401 | Authentication required or insufficient permissions |
| DAG_VALIDATION_ERROR | 400 | Workflow contains cycles or invalid structure |
| TYPE_MISMATCH | 400 | Incompatible node connections |
| EXECUTION_ERROR | 500 | Node execution failed |
| INTERNAL_ERROR | 500 | Server error |

---

## Rate Limiting

- No rate limiting in development
- Production may implement rate limiting

---

## Authentication

All endpoints require Clerk authentication. Include the JWT token in the `Authorization` header:

```
Authorization: Bearer <clerk_jwt_token>
```

The frontend automatically handles this with Clerk's middleware.

---

## Workflow Execution Examples

### Example 1: Simple Text Processing

```bash
curl -X POST http://localhost:3001/api/workflows \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Text Processor",
    "nodes": [
      {
        "id": "1",
        "type": "textInput",
        "position": { "x": 100, "y": 100 },
        "data": { "label": "Text", "value": "Hello world" }
      },
      {
        "id": "2",
        "type": "runLLM",
        "position": { "x": 300, "y": 100 },
        "data": {
          "label": "Summarize",
          "systemPrompt": "Summarize the following text in one sentence"
        }
      }
    ],
    "edges": [
      { "id": "e1-2", "source": "1", "target": "2" }
    ]
  }'
```

### Example 2: Image Analysis

```bash
curl -X POST http://localhost:3001/api/workflows/abc123/execute \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "scope": "full"
  }'
```

Response will include LLM analysis of the uploaded image.

---

## Performance Considerations

- Workflows with many parallel nodes execute faster
- LLM calls are the main bottleneck (2-5 seconds typical)
- Image processing adds 1-2 seconds
- History queries paginated for performance

---

Last updated: January 2024
