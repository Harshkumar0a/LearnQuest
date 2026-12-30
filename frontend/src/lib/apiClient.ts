import { env } from './env';

export interface ApiRequestOptions extends RequestInit {
  token?: string;
}

/**
 * Typed HTTP client placeholder for the Cloudflare Worker API (`backend/worker`).
 * Mock services handle all requests while `VITE_USE_MOCK_DATA` is true.
 */
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const url = `${env.apiBaseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed (${response.status}): ${errorText || response.statusText}`);
  }

  return (await response.json()) as T;
}

export async function checkWorkerHealth(): Promise<{ status: string; environment: string } | null> {
  if (env.useMockData) {
    return { status: 'mock', environment: 'development' };
  }

  try {
    return await apiRequest<{ status: string; environment: string }>('/health');
  } catch {
    return null;
  }
}
