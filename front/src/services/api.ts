import type {
  CreateTodoPayload,
  HealthResponse,
  Todo,
  UpdateTodoPayload,
} from '../types/todo';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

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
    let message = `Erro ${response.status} ao comunicar com a API.`;
    if (data && typeof data === 'object' && 'message' in data) {
      const serverMsg = (data as { message: string | string[] }).message;
      message = Array.isArray(serverMsg) ? serverMsg.join(', ') : serverMsg;
    }
    throw new Error(message);
  }

  return data as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export function getTodos(): Promise<Todo[]> {
  return request<Todo[]>('/todo');
}

export function createTodo(payload: CreateTodoPayload): Promise<Todo> {
  return request<Todo>('/todo', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTodo(
  id: string | number,
  payload: UpdateTodoPayload,
): Promise<Todo> {
  return request<Todo>(`/todo/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteTodo(id: string | number): Promise<{ message: string }> {
  return request<{ message: string }>(`/todo/${id}`, {
    method: 'DELETE',
  });
}
