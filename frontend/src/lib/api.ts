'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

interface RequestOptions {
  headers?: Record<string, string>;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

/**
 * Generic API request handler
 * Uses fetch directly - auth tokens should be passed by caller via useAuth hook
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
  token?: string
): Promise<ApiResponse<T>> {
  const { headers = {}, method = 'GET', body } = options;

  try {
    const url = `${API_URL}${endpoint}`;
    
    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    };

    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    console.log('[API Request]', method, endpoint, 'with token:', !!token);
    if (token) {
      console.log('[API Token]', token.substring(0, 50) + '...');
    }

    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[API Error]', response.status, errorData);
      return {
        success: false,
        error: errorData.error || `HTTP ${response.status}`,
        statusCode: response.status,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data: data.data || data,
      statusCode: response.status,
    };
  } catch (error) {
    console.error('[API Exception]', error);
    // Network error - backend is down or unreachable
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      return {
        success: false,
        error: 'Connection failed. Please try again.',
      };
    }
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Poll for workflow execution results
 */
async function pollWorkflowResults(
  workflowId: string,
  runId: string,
  getToken: () => Promise<string | null>,
  onProgress?: (data: any) => void,
  maxAttempts: number = 200,
  intervalMs: number = 300
): Promise<ApiResponse<any>> {
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      console.log(`[Poll] Attempt ${attempts + 1}/${maxAttempts}`);
      
      // Get fresh token for each poll request
      const token = await getToken();
      if (!token) {
        return { success: false, error: 'Authentication expired' };
      }
      
      const result = await apiRequest(
        `/api/workflows/${workflowId}/execute?runId=${runId}`,
        { method: 'GET' },
        token
      );

      console.log('[Poll] Response:', result);

      if (!result.success) {
        console.error('[Poll] Request failed:', result.error);
        // Don't return on error, keep polling
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        attempts++;
        continue;
      }

      const data = result.data as any;
      console.log('[Poll] Status:', data.status);

      // Call progress callback with current data
      if (onProgress) {
        onProgress(data);
      }

      // Check if execution is complete
      if (data.status === 'success' || data.status === 'completed' || data.status === 'failed' || data.status === 'partial') {
        console.log('[Poll] Execution complete with status:', data.status);
        return result;
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, intervalMs));
      attempts++;
    } catch (error) {
      console.error('[Poll] Exception:', error);
      await new Promise(resolve => setTimeout(resolve, intervalMs));
      attempts++;
    }
  }

  return {
    success: false,
    error: 'Workflow execution timeout',
  };
}

/**
 * Workflows API
 */
export const workflowsApi = {
  list: (token?: string) => apiRequest('/api/workflows', {}, token),
  
  get: (id: string, token?: string) => apiRequest(`/api/workflows/${id}`, {}, token),
  
  create: (data: unknown, token?: string) =>
    apiRequest('/api/workflows', { method: 'POST', body: data }, token),
  
  update: (id: string, data: unknown, token?: string) =>
    apiRequest(`/api/workflows/${id}`, { method: 'PUT', body: data }, token),
  
  delete: (id: string, token?: string) =>
    apiRequest(`/api/workflows/${id}`, { method: 'DELETE' }, token),
  
  execute: async (
    id: string,
    scope?: string,
    getTokenFn?: () => Promise<string | null>,
    nodeIds?: string[],
    onProgress?: (data: any) => void
  ) => {
    // Get initial token
    const token = getTokenFn ? await getTokenFn() : undefined;
    console.log('[Execute] Starting with token:', token ? token.substring(0, 50) + '...' : 'NO TOKEN');
    
    // Start execution
    const startResult = await apiRequest(`/api/workflows/${id}/execute`, {
      method: 'POST',
      body: { scope, nodeIds },
    }, token || undefined);

    console.log('[Execute] Start result:', startResult);

    if (!startResult.success) {
      return startResult;
    }

    const data = startResult.data as any;
    const runId = data.runId;

    console.log('[Execute] Started with runId:', runId, 'status:', data.status);

    // If it's a direct execution (single node), results are immediate
    if (data.status === 'success' || data.status === 'failed') {
      console.log('[Execute] Direct execution complete');
      return startResult;
    }

    // For async execution (partial/full), poll for results
    if (getTokenFn && runId) {
      console.log('[Execute] Polling for results with fresh token function...');
      return pollWorkflowResults(id, runId, getTokenFn, onProgress);
    }

    console.log('[Execute] No token function or runId, returning start result');
    return startResult;
  },
  
  history: (id: string, page: number = 1, limit: number = 10, token?: string) =>
    apiRequest(`/api/workflows/${id}/history?page=${page}&limit=${limit}`, {}, token),
};

/**
 * Presets API
 */
export const presetsApi = {
  list: (token?: string) => apiRequest('/api/presets', {}, token),
  
  get: (id: string, token?: string) => apiRequest(`/api/presets/${id}`, {}, token),
  
  create: (data: unknown, token?: string) =>
    apiRequest('/api/presets', { method: 'POST', body: data }, token),
  
  delete: (id: string, token?: string) =>
    apiRequest(`/api/presets/${id}`, { method: 'DELETE' }, token),
};

import { useState, useCallback } from 'react';
import { useAuth } from '@clerk/nextjs';

export function useApiCall<T>(
  apiFunction: (token?: string) => Promise<ApiResponse<T>>
) {
  const { getToken } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const result = await apiFunction(token || undefined);
      
      if (!result.success) {
        throw new Error(result.error || 'API call failed');
      }
      
      setData(result.data || null);
      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  return { data, loading, error, execute };
}
