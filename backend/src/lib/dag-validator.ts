import { ValidationError, DAGValidationError, TypeMismatchError } from './errors';
import { Node, Edge, NODE_OUTPUT_TYPES, NODE_INPUT_TYPES } from './schema';

/**
 * DAG Validator - Ensures workflow structure is valid
 * 1. No cycles (must be a DAG)
 * 2. Type-safe connections (text ↔ text, image ↔ image, video ↔ video)
 * 3. No duplicate node IDs
 * 4. All edges reference valid nodes
 */

export class DAGValidator {
  private nodes: Node[];
  private edges: Edge[];
  private adjacencyList: Map<string, string[]>;
  private reverseAdjacencyList: Map<string, string[]>;

  constructor(nodes: Node[], edges: Edge[]) {
    this.nodes = nodes;
    this.edges = edges;
    this.adjacencyList = new Map();
    this.reverseAdjacencyList = new Map();

    this.buildAdjacencyLists();
  }

  private buildAdjacencyLists(): void {
    // Initialize all nodes in adjacency list
    for (const node of this.nodes) {
      if (!this.adjacencyList.has(node.id)) {
        this.adjacencyList.set(node.id, []);
      }
      if (!this.reverseAdjacencyList.has(node.id)) {
        this.reverseAdjacencyList.set(node.id, []);
      }
    }

    // Add edges
    for (const edge of this.edges) {
      if (!this.adjacencyList.has(edge.source)) {
        throw new DAGValidationError(`Source node ${edge.source} does not exist`);
      }
      if (!this.adjacencyList.has(edge.target)) {
        throw new DAGValidationError(`Target node ${edge.target} does not exist`);
      }

      this.adjacencyList.get(edge.source)!.push(edge.target);
      this.reverseAdjacencyList.get(edge.target)!.push(edge.source);
    }
  }

  /**
   * Validate the entire workflow DAG
   */
  validate(): void {
    this.validateNoDuplicates();
    this.validateNoCycles();
    this.validateTypeConnections();
  }

  /**
   * Check for duplicate node IDs
   */
  private validateNoDuplicates(): void {
    const ids = new Set<string>();
    for (const node of this.nodes) {
      if (ids.has(node.id)) {
        throw new DAGValidationError(`Duplicate node ID: ${node.id}`);
      }
      ids.add(node.id);
    }
  }

  /**
   * Detect cycles using DFS (topological sort attempt)
   */
  private validateNoCycles(): void {
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    for (const node of this.nodes) {
      if (!visited.has(node.id)) {
        if (this.hasCycleDFS(node.id, visited, recursionStack)) {
          throw new DAGValidationError('Workflow contains a cycle. DAG structure required.');
        }
      }
    }
  }

  private hasCycleDFS(
    nodeId: string,
    visited: Set<string>,
    recursionStack: Set<string>,
  ): boolean {
    visited.add(nodeId);
    recursionStack.add(nodeId);

    const neighbors = this.adjacencyList.get(nodeId) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (this.hasCycleDFS(neighbor, visited, recursionStack)) {
          return true;
        }
      } else if (recursionStack.has(neighbor)) {
        return true;
      }
    }

    recursionStack.delete(nodeId);
    return false;
  }

  /**
   * Validate type compatibility between connected nodes
   * - text can connect to: text inputs
   * - image can connect to: image inputs
   * - video can connect to: video inputs
   */
  private validateTypeConnections(): void {
    for (const edge of this.edges) {
      const sourceNode = this.nodes.find((n) => n.id === edge.source);
      const targetNode = this.nodes.find((n) => n.id === edge.target);

      if (!sourceNode || !targetNode) continue;

      const sourceOutputType = NODE_OUTPUT_TYPES[sourceNode.type];
      const targetInputTypes = NODE_INPUT_TYPES[targetNode.type];

      if (!targetInputTypes.includes(sourceOutputType)) {
        throw new TypeMismatchError(
          `Cannot connect ${sourceNode.type} (outputs ${sourceOutputType}) to ${targetNode.type} (accepts ${targetInputTypes.join(', ')})`,
        );
      }
    }
  }

  /**
   * Get execution order (topological sort)
   * Returns nodes in the order they should be executed
   */
  getExecutionOrder(): Node[] {
    const visited = new Set<string>();
    const order: Node[] = [];

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      // Visit all predecessors first
      const predecessors = this.reverseAdjacencyList.get(nodeId) || [];
      for (const pred of predecessors) {
        visit(pred);
      }

      const node = this.nodes.find((n) => n.id === nodeId);
      if (node) {
        order.push(node);
      }
    };

    for (const node of this.nodes) {
      visit(node.id);
    }

    return order;
  }

  /**
   * Get dependencies for a specific node
   */
  getDependencies(nodeId: string): string[] {
    return this.reverseAdjacencyList.get(nodeId) || [];
  }

  /**
   * Get dependents of a specific node (nodes that depend on this node)
   */
  getDependents(nodeId: string): string[] {
    return this.adjacencyList.get(nodeId) || [];
  }

  /**
   * Determine execution groups for parallel execution
   * Returns array of arrays where each inner array can execute in parallel
   */
  getExecutionLevels(): Node[][] {
    const levels: Node[][] = [];
    const visited = new Set<string>();
    const inDegree = new Map<string, number>();

    // Calculate in-degrees
    for (const node of this.nodes) {
      inDegree.set(node.id, this.reverseAdjacencyList.get(node.id)?.length || 0);
    }

    while (visited.size < this.nodes.length) {
      const currentLevel: Node[] = [];

      for (const node of this.nodes) {
        if (!visited.has(node.id) && (inDegree.get(node.id) || 0) === 0) {
          currentLevel.push(node);
          visited.add(node.id);
        }
      }

      if (currentLevel.length === 0) {
        // No nodes with 0 in-degree found but unvisited nodes exist = cycle
        throw new DAGValidationError('Cannot determine execution order: cycle detected');
      }

      // Reduce in-degrees for dependents
      for (const node of currentLevel) {
        const dependents = this.adjacencyList.get(node.id) || [];
        for (const dependent of dependents) {
          inDegree.set(dependent, (inDegree.get(dependent) || 0) - 1);
        }
      }

      levels.push(currentLevel);
    }

    return levels;
  }
}
