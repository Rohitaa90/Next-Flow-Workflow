import { useCallback } from 'react';
import { useReactFlow } from '@xyflow/react';

/**
 * Hook to detect which input handles of a node have incoming connections
 * Returns a Set of handle IDs that have connections
 */
export const useConnectedInputs = (nodeId: string) => {
  const { getEdges } = useReactFlow();

  const getConnectedInputHandles = useCallback(() => {
    const edges = getEdges();
    const connectedHandles = new Set<string>();

    edges.forEach((edge) => {
      // If this node is the target (receiving input)
      if (edge.target === nodeId) {
        // Add the target handle to connected set
        connectedHandles.add(edge.targetHandle || 'input');
      }
    });

    return connectedHandles;
  }, [nodeId, getEdges]);

  return getConnectedInputHandles();
};

/**
 * Check if a specific input handle is connected
 */
export const isInputConnected = (nodeId: string, handleId: string, edges: any[]) => {
  return edges.some((edge) => edge.target === nodeId && edge.targetHandle === handleId);
};
