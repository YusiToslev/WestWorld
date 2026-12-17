const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5144/api';

export class ApiError extends Error {
  status: number;
  details: string[];

  constructor(message: string, status: number, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

interface ErrorResponsePayload {
  message?: string;
  title?: string;
  errors?: string[] | Record<string, string[]>;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  const config: RequestInit = {
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...rest,
    ...(body !== undefined
      ? { body: typeof body === 'string' ? body : JSON.stringify(body) }
      : {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, response.status),
      response.status,
      extractErrorList(data)
    );
  }

  return data as T;
}

function extractErrorMessage(data: unknown, status: number): string {
  if (!data) return `Request failed with status ${status}.`;
  if (typeof data === 'string') return data;

  const payload = data as ErrorResponsePayload;
  if (payload.message) return payload.message;
  if (payload.title) return payload.title;
  return `Request failed with status ${status}.`;
}

function extractErrorList(data: unknown): string[] {
  if (!data || typeof data !== 'object') return [];
  const payload = data as ErrorResponsePayload;
  if (!payload.errors) return [];
  if (Array.isArray(payload.errors)) return payload.errors;
  return Object.values(payload.errors).flat();
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body?: unknown) => request<T>(endpoint, { method: 'POST', body }),
  put: <T>(endpoint: string, body?: unknown) => request<T>(endpoint, { method: 'PUT', body }),
  delete: <T = void>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};