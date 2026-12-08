/**
 * Client-side API helper holding Bearer tokens strictly in JS memory
 * (never persisted in localStorage or sessionStorage).
 */

let userBearerToken: string | null = null;
let adminBearerToken: string | null = null;

export function setMemoryUserToken(token: string | null): void {
  userBearerToken = token;
}

export function getMemoryUserToken(): string | null {
  return userBearerToken;
}

export function setMemoryAdminToken(token: string | null): void {
  adminBearerToken = token;
}

export function getMemoryAdminToken(): string | null {
  return adminBearerToken;
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    authScope?: 'none' | 'user' | 'admin';
  } = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const { method = 'GET', body, authScope = 'none' } = options;

  const headers: Record<string, string> = {
    'X-Requested-With': 'VelmoraSPA',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (authScope === 'user' && userBearerToken) {
    headers.Authorization = `Bearer ${userBearerToken}`;
  } else if (authScope === 'admin' && adminBearerToken) {
    headers.Authorization = `Bearer ${adminBearerToken}`;
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const parsed = contentType.includes('application/json')
      ? ((await response.json()) as Record<string, unknown>)
      : {};

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error:
          typeof parsed.error === 'string'
            ? parsed.error
            : `Request failed with status ${response.status}`,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: parsed as T,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Network connection error. Please try again.',
    };
  }
}
