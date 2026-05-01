import { DAGValidator } from './dag-validator';
import { Node, Edge, NodeExecutionResult, NODE_OUTPUT_TYPES } from './schema';
import { ExecutionError } from './errors';
import { executeLLMNode, executeCropImageNode, executeExtractFrameNode } from './node-executors';

/**
 * Workflow Execution Engine
 * Orchestrates node execution, handles dependencies, and manages state
 */
export class WorkflowExecutionEngine {
  private nodes: Node[];
  private edges: Edge[];
  private nodeResults: Map<string, NodeExecutionResult> = new Map();
  private executionLevels: Node[][];
  private validator: DAGValidator;

  constructor(nodes: Node[], edges: Edge[]) {
    this.nodes = nodes;
    this.edges = edges;
    this.validator = new DAGValidator(nodes, edges);

    // Validate DAG structure
    this.validator.validate();

    // Get execution levels for parallel execution
    this.executionLevels = this.validator.getExecutionLevels();
  }

  /**
   * Execute entire workflow
   */
  async executeFullWorkflow(): Promise<NodeExecutionResult[]> {
    const allResults: NodeExecutionResult[] = [];

    console.log(`[Workflow Engine] Starting execution with ${this.executionLevels.length} parallel levels`);
    console.log(
      `[Workflow Engine] Execution levels: ${this.executionLevels
        .map((level, idx) => `Level ${idx + 1}: ${level.map((n) => n.type).join(', ')}`)
        .join(' | ')}`
    );

    // Execute level by level (allows parallel execution within each level)
    for (let levelIdx = 0; levelIdx < this.executionLevels.length; levelIdx++) {
      const level = this.executionLevels[levelIdx];
      console.log(
        `[Workflow Engine] 🔄 Executing Level ${levelIdx + 1} (${level.length} nodes in parallel): ${level
          .map((n) => `${n.type}(${n.id})`)
          .join(', ')}`
      );

      const levelStartTime = Date.now();

      // Execute all nodes in this level in parallel
      const levelResults = await Promise.all(
        level.map((node) => {
          console.log(`  ├─ Starting: ${node.type}(${node.id})`);
          return this.executeNode(node, this.nodes, this.edges, this.nodeResults);
        }),
      );

      const levelDuration = Date.now() - levelStartTime;
      console.log(
        `[Workflow Engine] ✅ Level ${levelIdx + 1} completed in ${levelDuration}ms - Results: ${levelResults
          .map((r) => `${r.nodeType}=${r.status}`)
          .join(', ')}`
      );

      // Add execution level to results
      for (const result of levelResults) {
        result.executionLevel = levelIdx;
      }

      allResults.push(...levelResults);

      // Store results for dependency resolution
      for (const result of levelResults) {
        this.nodeResults.set(result.nodeId, result);
      }
    }

    const totalDuration = allResults.reduce((sum, r) => sum + (r.duration || 0), 0);
    console.log(`[Workflow Engine] 🎯 Workflow execution complete - Total computed time: ${totalDuration}ms`);
    return allResults;
  }

  /**
   * Execute single node
   */
  async executeSingleNode(nodeId: string): Promise<NodeExecutionResult> {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) {
      throw new ExecutionError(`Node ${nodeId} not found`);
    }

    const result = await this.executeNode(node, this.nodes, this.edges, this.nodeResults);
    this.nodeResults.set(nodeId, result);
    return result;
  }

  /**
   * Execute partial workflow (subset of nodes)
   */
  async executePartialWorkflow(nodeIds: string[]): Promise<NodeExecutionResult[]> {
    // Validate that all node IDs exist
    for (const id of nodeIds) {
      if (!this.nodes.find((n) => n.id === id)) {
        throw new ExecutionError(`Node ${id} not found`);
      }
    }

    const nodesToExecute = new Set(nodeIds);
    const allResults: NodeExecutionResult[] = [];

    // Execute in topological order but only requested nodes
    for (const level of this.executionLevels) {
      const levelNodes = level.filter((n) => nodesToExecute.has(n.id));

      if (levelNodes.length === 0) continue;

      const levelResults = await Promise.all(
        levelNodes.map((node) => this.executeNode(node, this.nodes, this.edges, this.nodeResults)),
      );

      allResults.push(...levelResults);

      for (const result of levelResults) {
        this.nodeResults.set(result.nodeId, result);
      }
    }

    return allResults;
  }

  /**
   * Execute a single node with dependency resolution
   */
  private async executeNode(
    node: Node,
    allNodes: Node[],
    edges: Edge[],
    previousResults: Map<string, NodeExecutionResult>,
  ): Promise<NodeExecutionResult> {
    const startTime = Date.now();

    try {
      // Get input values from connected nodes or node data
      const inputs = this.resolveNodeInputs(node, allNodes, edges, previousResults);

      let result: NodeExecutionResult;

      switch (node.type) {
        case 'textInput':
          result = this.executeTextInputNode(node, inputs);
          break;

        case 'uploadImage':
          result = this.executeUploadImageNode(node, inputs);
          break;

        case 'uploadVideo':
          result = this.executeUploadVideoNode(node, inputs);
          break;

        case 'runLLM':
          result = await executeLLMNode(node.id, inputs);
          break;

        case 'cropImage':
          result = await executeCropImageNode(node.id, inputs);
          break;

        case 'extractFrame':
          result = await executeExtractFrameNode(node.id, inputs);
          break;

        default:
          throw new ExecutionError(`Unknown node type: ${node.type}`);
      }

      // Add execution timing if not already set
      if (!result.duration) {
        result.duration = Date.now() - startTime;
      }

      return result;
    } catch (error) {
      return {
        nodeId: node.id,
        nodeType: node.type,
        status: 'failed',
        duration: Date.now() - startTime,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Resolve inputs for a node from connected upstream nodes
   */
  public resolveNodeInputs(
    node: Node,
    allNodes: Node[],
    edges: Edge[],
    previousResults: Map<string, NodeExecutionResult>,
  ): Record<string, any> {
    // Start with node's own data values as defaults
    const inputs: Record<string, any> = { ...node.data };
    const connectedInputs: Record<string, any> = {};

    // Get all incoming edges (dependencies)
    const incomingEdges = edges.filter((e) => e.target === node.id);

    // Resolve each dependency
    for (const edge of incomingEdges) {
      const sourceNode = allNodes.find((n) => n.id === edge.source);
      if (!sourceNode) continue;

      const sourceResult = previousResults.get(edge.source);
      if (sourceResult && sourceResult.status === 'success' && sourceResult.output) {
        // Get the output type based on source node type
        const outputType = NODE_OUTPUT_TYPES[sourceNode.type];
        const targetHandle = (edge as any).targetHandle;

        // Store output with appropriate key based on target handle or output type
        if (outputType === 'image') {
          // For LLM node, use 'images' handle
          if (targetHandle === 'images' || node.type === 'runLLM') {
            connectedInputs.images = connectedInputs.images || [];
            if (typeof sourceResult.output === 'string') {
              connectedInputs.images.push(sourceResult.output);
            } else if (sourceResult.output.url) {
              connectedInputs.images.push(sourceResult.output.url);
            }
          } else if (targetHandle === 'imageUrl' || node.type === 'cropImage') {
            connectedInputs.imageUrl = typeof sourceResult.output === 'string' 
              ? sourceResult.output 
              : sourceResult.output.url;
          }
        } else if (outputType === 'text') {
          // For LLM node, check target handle to distinguish system_prompt vs user_message
          // Only override if output is not empty
          const textOutput = sourceResult.output;
          if (textOutput && typeof textOutput === 'string' && textOutput.trim()) {
            if (targetHandle === 'system_prompt' || targetHandle === 'systemPrompt') {
              connectedInputs.systemPrompt = textOutput;
            } else if (targetHandle === 'user_message' || targetHandle === 'userMessage') {
              connectedInputs.userMessage = textOutput;
            } else {
              // Default: use as userMessage
              connectedInputs.userMessage = textOutput;
            }
          }
        } else if (outputType === 'video') {
          if (sourceResult.output) {
            connectedInputs.videoUrl = sourceResult.output;
          }
        }
      }
    }

    // Connected inputs override node data (priority to connections)
    return { ...inputs, ...connectedInputs };
  }

  /**
   * Execute text input node (no-op, just return the text)
   */
  private executeTextInputNode(node: Node, inputs: Record<string, any>): NodeExecutionResult {
    const textValue = (node.data as any).value || (node.data as any).label || '';

    return {
      nodeId: node.id,
      nodeType: 'textInput',
      status: 'success',
      inputs,
      output: textValue,
      duration: 0,
    };
  }

  /**
   * Execute upload image node (returns URL if provided)
   */
  private executeUploadImageNode(
    node: Node,
    inputs: Record<string, any>,
  ): NodeExecutionResult {
    const imageUrl = (node.data as any).value || inputs.value;

    if (!imageUrl) {
      return {
        nodeId: node.id,
        nodeType: 'uploadImage',
        status: 'failed',
        errorMessage: 'No image uploaded',
        inputs,
        duration: 0,
      };
    }

    return {
      nodeId: node.id,
      nodeType: 'uploadImage',
      status: 'success',
      inputs,
      output: imageUrl,
      duration: 0,
    };
  }

  /**
   * Execute upload video node (returns URL if provided)
   */
  private executeUploadVideoNode(
    node: Node,
    inputs: Record<string, any>,
  ): NodeExecutionResult {
    const videoUrl = (node.data as any).value || inputs.value;

    if (!videoUrl) {
      return {
        nodeId: node.id,
        nodeType: 'uploadVideo',
        status: 'failed',
        errorMessage: 'No video uploaded',
        inputs,
        duration: 0,
      };
    }

    return {
      nodeId: node.id,
      nodeType: 'uploadVideo',
      status: 'success',
      inputs,
      output: videoUrl,
      duration: 0,
    };
  }

  /**
   * Convert nodeOutputs Map to previousResults Map format
   */
  private convertOutputsToResults(nodeOutputs: Map<string, any>): Map<string, NodeExecutionResult> {
    const results = new Map<string, NodeExecutionResult>();
    for (const [nodeId, output] of nodeOutputs) {
      // Find the node to get its type
      const node = this.nodes.find((n) => n.id === nodeId);
      if (!node) {
        console.warn(`[Workflow Engine] Node ${nodeId} not found in nodes array`);
        continue;
      }

      results.set(nodeId, {
        nodeId,
        nodeType: node.type,
        status: 'success',
        output,
        duration: 0,
      });
    }
    return results;
  }

  /**
   * Get node results from execution
   */
  getNodeResults(): Map<string, NodeExecutionResult> {
    return this.nodeResults;
  }

  /**
   * Check if any node failed
   */
  hasFailures(): boolean {
    for (const result of this.nodeResults.values()) {
      if (result.status === 'failed') {
        return true;
      }
    }
    return false;
  }

  /**
   * Get overall status based on node results
   */
  getOverallStatus(): 'success' | 'failed' | 'partial' {
    if (this.nodeResults.size === 0) {
      return 'success'; // No nodes executed
    }

    const hasFailures = Array.from(this.nodeResults.values()).some((r) => r.status === 'failed');
    const hasSuccess = Array.from(this.nodeResults.values()).some((r) => r.status === 'success');

    if (hasFailures && hasSuccess) {
      return 'partial';
    } else if (hasFailures) {
      return 'failed';
    } else {
      return 'success';
    }
  }
}
