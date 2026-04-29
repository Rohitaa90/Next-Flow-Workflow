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
  
  execute: (id: string, scope?: string, token?: string, nodeIds?: string[]) =>
    apiRequest(`/api/workflows/${id}/execute`, {
      method: 'POST',
      body: { scope, nodeIds },
    }, token),
  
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
