export interface Todo {
  id: string | number;
  title: string;
  done: boolean;
}

export interface CreateTodoPayload {
  title: string;
}

export interface UpdateTodoPayload {
  title?: string;
  done?: boolean;
}

export interface HealthResponse {
  status: string;
  info?: Record<string, { status: string }>;
}
