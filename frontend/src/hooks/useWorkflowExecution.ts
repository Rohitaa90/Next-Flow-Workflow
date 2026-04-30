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
  const [executionStarted, setExecutionStarted] = useState(false);

  const executeWorkflow = async (workflowId: string, scope: 'full' | 'partial' | 'single' = 'full', allNodeIds?: string[]) => {
    setLoading(true);
    setError(null);
    setExecutionStarted(false);
    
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

      // Show execution started immediately
      setExecutionStarted(true);

      // Progress callback - updates results as they arrive
      const handleProgress = (pollData: any) => {
        console.log('[Frontend] Progress update:', pollData);
        
        if (pollData.nodeResults && pollData.nodeResults.length > 0) {
          const nodeResults = pollData.nodeResults;
          const results: Record<string, any> = {};
          const errors: Record<string, string> = {};
          const newStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};

          nodeResults.forEach((nodeResult: any) => {
            if (nodeResult.status === 'success') {
              results[nodeResult.nodeId] = nodeResult.output;
              newStatus[nodeResult.nodeId] = 'success';
            } else if (nodeResult.status === 'failed' || nodeResult.status === 'error') {
              errors[nodeResult.nodeId] = nodeResult.errorMessage || 'Unknown error';
              newStatus[nodeResult.nodeId] = 'error';
            } else {
              newStatus[nodeResult.nodeId] = 'running';
            }
          });

          // Update result with latest data
          setResult({
            id: pollData.runId || '',
            workflowId,
            status: pollData.status === 'failed' ? 'failed' : 'success',
            results,
            errors,
            startedAt: pollData.startTime || new Date().toISOString(),
            completedAt: pollData.endTime,
          });

          // Update node statuses
          setNodeStatus(prev => ({ ...prev, ...newStatus }));
        }
      };

      // Call execute endpoint (with polling built-in) - pass getToken function
      const response = await workflowsApi.execute(workflowId, scope, getToken, allNodeIds, handleProgress);

      if (!response.success) {
        throw new Error(response.error || 'Failed to execute workflow');
      }

      // Parse final result
      const execData = response.data as any;
      console.log('[Frontend] Final execution response:', execData);

      // Extract node results
      const nodeResults = execData.nodeResults || [];
      const results: Record<string, any> = {};
      const errors: Record<string, string> = {};

      nodeResults.forEach((nodeResult: any) => {
        if (nodeResult.status === 'success') {
          results[nodeResult.nodeId] = nodeResult.output;
        } else if (nodeResult.status === 'failed' || nodeResult.status === 'error') {
          errors[nodeResult.nodeId] = nodeResult.errorMessage || 'Unknown error';
        }
      });

      const execResult: ExecutionResult = {
        id: execData.runId || '',
        workflowId,
        status: execData.status === 'failed' ? 'failed' : 'success',
        results,
        errors,
        startedAt: execData.startTime || new Date().toISOString(),
        completedAt: execData.endTime,
      };

      setResult(execResult);

      // Update node statuses based on final results
      const newStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};
      nodeResults.forEach((nodeResult: any) => {
        if (nodeResult.status === 'success') {
          newStatus[nodeResult.nodeId] = 'success';
        } else if (nodeResult.status === 'failed' || nodeResult.status === 'error') {
          newStatus[nodeResult.nodeId] = 'error';
        }
      });
      setNodeStatus(newStatus);

      return execResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      console.error('[Frontend] Execution error:', message);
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
    setExecutionStarted(false);
  };

  return {
    executeWorkflow,
    resetExecution,
    loading,
    error,
    result,
    nodeStatus,
    executionStarted,
  };
}
