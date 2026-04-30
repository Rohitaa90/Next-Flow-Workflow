'use client';

import { useAuth } from '@clerk/nextjs';
import { useState } from 'react';
import { workflowsApi } from '@/lib/api';

export interface NodeExecutionResult {
  id: string;
  nodeId: string;
  status: 'success' | 'failed' | 'pending';
  output?: any;
  errorMessage?: string;
  duration?: number;
  inputs?: Record<string, any>;
}

export function useSingleNodeExecution() {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NodeExecutionResult | null>(null);

  const executeSingleNode = async (
    workflowId: string,
    nodeId: string,
    uploadedImages?: string[],
    inputs?: Record<string, any>
  ): Promise<NodeExecutionResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated - please sign in');

      // Call execute endpoint with scope: 'single'
      const response = await workflowsApi.execute(
        workflowId,
        'single',
        token,
        [nodeId],
        undefined
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to execute node');
      }

      // Extract node result from response
      const execResult = response.data as any;
      const nodeResult = execResult?.nodeResults?.[0];

      if (nodeResult) {
        setResult(nodeResult);
        return nodeResult;
      }

      throw new Error('No result returned from node execution');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Node execution failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const resetExecution = () => {
    setResult(null);
    setError(null);
  };

  return {
    executeSingleNode,
    resetExecution,
    loading,
    error,
    result,
  };
}
