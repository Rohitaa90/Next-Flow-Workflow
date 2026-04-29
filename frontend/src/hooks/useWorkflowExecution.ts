'use client';

import { useAuth } from '@clerk/nextjs';
import { useState } from 'react';
import { workflowsApi } from '@/lib/api';

export interface ExecutionResult {
  id: string;
  workflowId: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  results: Record<string, any>;
  errors: Record<string, string>;
  startedAt: string;
  completedAt?: string;
}

export function useWorkflowExecution() {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [nodeStatus, setNodeStatus] = useState<Record<string, 'idle' | 'running' | 'success' | 'error'>>({});

  const executeWorkflow = async (workflowId: string, scope: 'full' | 'partial' | 'single' = 'full', allNodeIds?: string[]) => {
    setLoading(true);
    setError(null);
    
    // Mark all nodes as running BEFORE execution starts
    if (allNodeIds && allNodeIds.length > 0) {
      const runningStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};
      allNodeIds.forEach(nodeId => {
        runningStatus[nodeId] = 'running';
      });
      setNodeStatus(runningStatus);
    }
    
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated - please sign in');

      console.log('[Frontend] Token obtained, length:', token.length);
      console.log('[Frontend] Token preview:', token.substring(0, 50) + '...');

      // Call execute endpoint
      const response = await workflowsApi.execute(workflowId, scope, token);

      if (!response.success) {
        throw new Error(response.error || 'Failed to execute workflow');
      }

      // Parse result
      const execResult = response.data as ExecutionResult;
      setResult(execResult);

      // Update node statuses based on results
      if (execResult.results) {
        const newStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};
        Object.keys(execResult.results).forEach(nodeId => {
          newStatus[nodeId] = 'success';
        });
        Object.keys(execResult.errors || {}).forEach(nodeId => {
          newStatus[nodeId] = 'error';
        });
        setNodeStatus(newStatus);
      }

      return execResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      setError(message);
      // Mark all nodes as error on failure
      if (allNodeIds && allNodeIds.length > 0) {
        const errorStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};
        allNodeIds.forEach(nodeId => {
          errorStatus[nodeId] = 'error';
        });
        setNodeStatus(errorStatus);
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const resetExecution = () => {
    setResult(null);
    setError(null);
    setNodeStatus({});
  };

  return {
    executeWorkflow,
    resetExecution,
    loading,
    error,
    result,
    nodeStatus,
  };
}
