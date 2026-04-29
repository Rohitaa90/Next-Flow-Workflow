import { z } from 'zod';

// ============ NODE TYPES ============
export const NodeType = z.enum([
  'textInput',
  'uploadImage',
  'uploadVideo',
  'runLLM',
  'cropImage',
  'extractFrame',
]);

export type NodeType = z.infer<typeof NodeType>;

// ============ POSITION ============
export const Position = z.object({
  x: z.number(),
  y: z.number(),
});

// ============ NODE DATA TYPES ============

export const TextInputNodeData = z.object({
  label: z.string(),
  value: z.string().optional(),
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

export const UploadImageNodeData = z.object({
  label: z.string(),
  value: z.string().url().optional(), // URL to uploaded image
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

export const UploadVideoNodeData = z.object({
  label: z.string(),
  value: z.string().url().optional(), // URL to uploaded video
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

export const RunLLMNodeData = z.object({
  label: z.string(),
  model: z.string().default('GPT-4o Vision'),
  systemPrompt: z.string().optional(),
  userMessage: z.string().optional(),
  images: z.array(z.string().url()).default([]),
  output: z.string().optional(), // Store LLM response inline
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

export const CropImageNodeData = z.object({
  label: z.string(),
  x: z.number().default(0),
  y: z.number().default(0),
  width: z.number().default(512),
  height: z.number().default(512),
  output: z.string().url().optional(), // Cropped image URL
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

export const ExtractFrameNodeData = z.object({
  label: z.string(),
  timestamp: z.string().default('00:00:01'),
  output: z.string().url().optional(), // Extracted frame URL
  executionStatus: z.enum(['idle', 'running', 'success', 'error']).optional(),
});

// Union of all node data types
export const NodeData = z.union([
  TextInputNodeData,
  UploadImageNodeData,
  UploadVideoNodeData,
  RunLLMNodeData,
  CropImageNodeData,
  ExtractFrameNodeData,
]);

// ============ NODE ============
export const Node = z.object({
  id: z.string(),
  type: NodeType,
  position: Position,
  data: NodeData,
  selected: z.boolean().optional(),
});

export type Node = z.infer<typeof Node>;

// ============ EDGE ============
export const Edge = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  selected: z.boolean().optional(),
});

export type Edge = z.infer<typeof Edge>;

// ============ WORKFLOW ============
export const CreateWorkflowSchema = z.object({
  name: z.string().min(1, 'Workflow name is required').max(100),
  description: z.string().max(500).optional(),
  nodes: z.array(Node),
  edges: z.array(Edge),
  tags: z.array(z.string()).default([]),
});

export const UpdateWorkflowSchema = CreateWorkflowSchema.partial();

export type CreateWorkflow = z.infer<typeof CreateWorkflowSchema>;
export type UpdateWorkflow = z.infer<typeof UpdateWorkflowSchema>;

// ============ WORKFLOW EXECUTION ============
export const ExecuteWorkflowSchema = z.object({
  scope: z.enum(['full', 'partial', 'single']).default('full'),
  nodeIds: z.array(z.string()).default([]), // For partial/single execution
});

export type ExecuteWorkflow = z.infer<typeof ExecuteWorkflowSchema>;

// ============ NODE RESULT ============
export const NodeExecutionResult = z.object({
  nodeId: z.string(),
  nodeType: NodeType,
  status: z.enum(['idle', 'running', 'success', 'failed']),
  duration: z.number().optional(),
  inputs: z.record(z.any()).optional(),
  output: z.any().optional(),
  errorMessage: z.string().optional(),
  executionLevel: z.number().optional(), // Which parallel level (0-indexed)
  startTime: z.date().optional(),
  endTime: z.date().optional(),
});

export type NodeExecutionResult = z.infer<typeof NodeExecutionResult>;

// ============ WORKFLOW RUN RESPONSE ============
export const WorkflowRunResponse = z.object({
  id: z.string(),
  workflowId: z.string(),
  status: z.enum(['running', 'success', 'failed', 'partial']),
  scope: z.enum(['full', 'partial', 'single']),
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional(),
  duration: z.number().optional(),
  nodeResults: z.array(NodeExecutionResult),
  errorMessage: z.string().optional(),
});

export type WorkflowRunResponse = z.infer<typeof WorkflowRunResponse>;

// ============ TYPE SYSTEM ============
// Define which node types produce which output types
export const NODE_OUTPUT_TYPES: Record<NodeType, string> = {
  textInput: 'text',
  uploadImage: 'image',
  uploadVideo: 'video',
  runLLM: 'text',
  cropImage: 'image',
  extractFrame: 'image',
};

// Define which node types accept which input types
export const NODE_INPUT_TYPES: Record<NodeType, string[]> = {
  textInput: [],
  uploadImage: [],
  uploadVideo: [],
  runLLM: ['text', 'image'],
  cropImage: ['image'],
  extractFrame: ['video'],
};
