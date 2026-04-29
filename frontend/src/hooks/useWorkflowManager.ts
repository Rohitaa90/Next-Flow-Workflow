'use client';

import { useAuth } from '@clerk/nextjs';
import { useState } from 'react';
import { workflowsApi } from '@/lib/api';

export function useWorkflowManager() {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveWorkflow = async (name: string, description: string, nodes: any[], edges: any[]): Promise<any> => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated - please sign in');

      const response = await workflowsApi.create(
        {
          name,
          description,
          nodes,
          edges,
          tags: [],
        },
        token
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to save workflow');
      }

      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loadWorkflow = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      const response = await workflowsApi.get(id, token);
      if (!response.success) {
        throw new Error(response.error || 'Failed to load workflow');
      }

      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const listWorkflows = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      const response = await workflowsApi.list(token);
      if (!response.success) {
        throw new Error(response.error || 'Failed to list workflows');
      }

      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to list workflows';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    saveWorkflow,
    loadWorkflow,
    listWorkflows,
    loading,
    error,
  };
}
