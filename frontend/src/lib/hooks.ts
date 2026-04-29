'use client';

import { useAuth } from '@clerk/nextjs';
import { useState, useCallback } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

interface UseApiOptions {
  onSuccess?: (data: unknown) => void;
  onError?: (error: string) => void;
}

/**
 * Hook for making authenticated API calls on the client
 */
export function useApi() {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(
    async <T,>(
      endpoint: string,
      options: {
        method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
        body?: unknown;
        headers?: Record<string, string>;
      } = {},
      callbacks?: UseApiOptions
    ): Promise<T | null> => {
      setLoading(true);
      setError(null);

      try {
        const token = await getToken();
        const url = `${API_URL}${endpoint}`;

        const fetchOptions: RequestInit = {
          method: options.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers,
          },
        };

        if (options.body) {
          fetchOptions.body = JSON.stringify(options.body);
        }

        const response = await fetch(url, fetchOptions);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMessage = errorData.error || `HTTP ${response.status}`;
          setError(errorMessage);
          callbacks?.onError?.(errorMessage);
          return null;
        }

        const data = await response.json();
        const result = data.data || data;
        callbacks?.onSuccess?.(result);
        return result as T;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        callbacks?.onError?.(errorMessage);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [getToken]
  );

  return { request, loading, error };
}

/**
 * API hooks for specific resources
 */
export function useWorkflows() {
  const { request } = useApi();

  return {
    list: (callbacks?: UseApiOptions) =>
      request('/api/workflows', { method: 'GET' }, callbacks),
    
    get: (id: string, callbacks?: UseApiOptions) =>
      request(`/api/workflows/${id}`, { method: 'GET' }, callbacks),
    
    create: (data: unknown, callbacks?: UseApiOptions) =>
      request('/api/workflows', { method: 'POST', body: data }, callbacks),
    
    update: (id: string, data: unknown, callbacks?: UseApiOptions) =>
      request(`/api/workflows/${id}`, { method: 'PUT', body: data }, callbacks),
    
    delete: (id: string, callbacks?: UseApiOptions) =>
      request(`/api/workflows/${id}`, { method: 'DELETE' }, callbacks),
    
    execute: (id: string, scope?: string, callbacks?: UseApiOptions) =>
      request(
        `/api/workflows/${id}/execute`,
        { method: 'POST', body: { scope } },
        callbacks
      ),
    
    history: (id: string, page: number = 1, limit: number = 10, callbacks?: UseApiOptions) =>
      request(
        `/api/workflows/${id}/history?page=${page}&limit=${limit}`,
        { method: 'GET' },
        callbacks
      ),
  };
}

export function usePresets() {
  const { request } = useApi();

  return {
    list: (callbacks?: UseApiOptions) =>
      request('/api/presets', { method: 'GET' }, callbacks),
    
    get: (id: string, callbacks?: UseApiOptions) =>
      request(`/api/presets/${id}`, { method: 'GET' }, callbacks),
    
    create: (data: unknown, callbacks?: UseApiOptions) =>
      request('/api/presets', { method: 'POST', body: data }, callbacks),
    
    delete: (id: string, callbacks?: UseApiOptions) =>
      request(`/api/presets/${id}`, { method: 'DELETE' }, callbacks),
  };
}
