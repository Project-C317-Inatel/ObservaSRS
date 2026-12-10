import type { ApiError } from '../types';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3333';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly details: Record<string, unknown>[] | undefined;

  constructor(status: number, apiError: ApiError | undefined) {
    super(apiError?.message ?? getStatusMessage(status));
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = apiError?.error ?? null;
    this.details = apiError?.details;
  }
}

export class NetworkError extends Error {
  constructor() {
    super('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
    this.name = 'NetworkError';
  }
}

export class InvalidApiResponseError extends Error {
  constructor() {
    super('A resposta do servidor está inválida.');
    this.name = 'InvalidApiResponseError';
  }
}

function getStatusMessage(status: number): string {
  if (status === 401) {
    return 'Sua sessão expirou. Faça login novamente.';
  }

  if (status === 403) {
    return 'Você não possui permissão para realizar esta ação.';
  }

  if (status === 404) {
    return 'O recurso solicitado não foi encontrado.';
  }

  if (status === 409) {
    return 'Não foi possível concluir a operação porque os dados já existem.';
  }

  if (status >= 500) {
    return 'O servidor apresentou um erro. Tente novamente mais tarde.';
  }

  return 'Não foi possível concluir a solicitação.';
}

function isApiError(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const error = value as Record<string, unknown>;
  return typeof error.error === 'string' && typeof error.message === 'string';
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const contentType = response.headers.get('content-type');

  if (!contentType?.includes('application/json')) {
    return undefined;
  }

  try {
    return await response.json();
  } catch {
    throw new InvalidApiResponseError();
  }
}

/**
 * Evento avisado na janela quando a API responde 401 (sessão expirada ou ausente).
 * O painel escuta esse evento e manda a pessoa para o login.
 */
export const SESSAO_EXPIRADA_EVENT = 'observasrs:sessao-expirada';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const defaultHeaders: Record<string, string> = {};

  if (!isFormData) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      credentials: 'include',
    });
  } catch {
    throw new NetworkError();
  }

  const body = await parseBody(response);

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event(SESSAO_EXPIRADA_EVENT));
    }
    throw new ApiRequestError(response.status, isApiError(body) ? body : undefined);
  }

  return body as T;
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path);
  },

  post<T>(path: string, body?: unknown): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return request<T>(path, {
      method: 'POST',
      body: isFormData ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  },

  patch<T>(path: string, body?: unknown): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return request<T>(path, {
      method: 'PATCH',
      body: isFormData ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  },

  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' });
  },
};
