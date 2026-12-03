import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createTodo,
  deleteTodo,
  getHealth,
  getTodos,
  updateTodo,
} from './services/api';
import type { Todo } from './types/todo';
import './App.css';

type Filter = 'all' | 'pending' | 'done';
type ApiStatus = 'checking' | 'online' | 'offline';

export function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setApiStatus('checking');

    const [healthResult, todosResult] = await Promise.allSettled([
      getHealth(),
      getTodos(),
    ]);

    if (
      healthResult.status === 'fulfilled' &&
      healthResult.value.status === 'ok'
    ) {
      setApiStatus('online');
    } else {
      setApiStatus('offline');
    }

    if (todosResult.status === 'fulfilled') {
      setTodos(todosResult.value);
    } else {
      const reason = todosResult.reason;
      setError(
        reason instanceof Error
          ? reason.message
          : 'Não foi possível carregar as tarefas.',
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const done = todos.filter((todo) => todo.done).length;
    return {
      total: todos.length,
      pending: todos.length - done,
      done,
    };
  }, [todos]);

  const filteredTodos = useMemo(() => {
    if (filter === 'pending') return todos.filter((todo) => !todo.done);
    if (filter === 'done') return todos.filter((todo) => todo.done);
    return todos;
  }, [todos, filter]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createTodo({ title });
      setTodos((prev) => [...prev, created]);
      setNewTitle('');
      setApiStatus('online');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao cadastrar tarefa.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(todo: Todo) {
    if (busyId !== null) return;
    setBusyId(todo.id);
    setError(null);
    try {
      const updated = await updateTodo(todo.id, { done: !todo.done });
      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? updated : item)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao atualizar tarefa.',
      );
    } finally {
      setBusyId(null);
    }
  }

  function startEditing(todo: Todo) {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
    setError(null);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function handleSaveEdit(id: string | number) {
    const title = editingTitle.trim();
    if (!title || busyId !== null) return;

    setBusyId(id);
    setError(null);
    try {
      const updated = await updateTodo(id, { title });
      setTodos((prev) => prev.map((item) => (item.id === id ? updated : item)));
      cancelEditing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao editar tarefa.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string | number) {
    if (busyId !== null) return;
    setBusyId(id);
    setError(null);
    try {
      await deleteTodo(id);
      setTodos((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) {
        cancelEditing();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir tarefa.');
    } finally {
      setBusyId(null);
    }
  }

  const statusLabel =
    apiStatus === 'online'
      ? 'API online'
      : apiStatus === 'offline'
        ? 'API offline'
        : 'Verificando...';

  return (
    <main className="page">
      <section className="card">
        <header className="card-header">
          <div>
            <h1>Lista de Tarefas</h1>
            <p className="subtitle">
              Projeto Final — Administração Avançada de SO
            </p>
          </div>
          <div className="header-actions">
            <span className={`status-badge status-${apiStatus}`}>
              <span className="status-dot" aria-hidden="true" />
              {statusLabel}
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void loadData()}
              disabled={loading}
            >
              Atualizar
            </button>
          </div>
        </header>

        <form className="todo-form" onSubmit={(e) => void handleCreate(e)}>
          <label className="sr-only" htmlFor="new-todo-input">
            Nova tarefa
          </label>
          <input
            id="new-todo-input"
            type="text"
            className="input"
            placeholder="Digite uma nova tarefa..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={submitting}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !newTitle.trim()}
          >
            {submitting ? 'Salvando...' : 'Adicionar'}
          </button>
        </form>

        <div className="toolbar">
          <div className="counters" aria-label="Resumo das tarefas">
            <span>Total: {counts.total}</span>
            <span>Pendentes: {counts.pending}</span>
            <span>Concluídas: {counts.done}</span>
          </div>

          <div className="filters" role="group" aria-label="Filtrar tarefas">
            {(
              [
                ['all', 'Todas'],
                ['pending', 'Pendentes'],
                ['done', 'Concluídas'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`filter-pill ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void loadData()}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {loading ? (
          <p className="empty-state">Carregando tarefas...</p>
        ) : filteredTodos.length === 0 ? (
          <p className="empty-state">
            {todos.length === 0
              ? 'Nenhuma tarefa cadastrada ainda. Adicione a primeira acima!'
              : 'Nenhuma tarefa neste filtro.'}
          </p>
        ) : (
          <ul className="todo-list">
            {filteredTodos.map((todo) => {
              const isBusy = busyId === todo.id;
              const isEditing = editingId === todo.id;

              return (
                <li
                  key={todo.id}
                  className={`todo-item ${todo.done ? 'done' : ''}`}
                >
                  <label className="todo-check">
                    <input
                      type="checkbox"
                      checked={todo.done}
                      disabled={isBusy}
                      onChange={() => void handleToggle(todo)}
                    />
                    {!isEditing && (
                      <span className="todo-title">{todo.title}</span>
                    )}
                  </label>

                  {isEditing && (
                    <input
                      type="text"
                      className="input input-inline"
                      value={editingTitle}
                      disabled={isBusy}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSaveEdit(todo.id);
                        } else if (e.key === 'Escape') {
                          cancelEditing();
                        }
                      }}
                      autoFocus
                    />
                  )}

                  <div className="item-actions">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy || !editingTitle.trim()}
                          onClick={() => void handleSaveEdit(todo.id)}
                        >
                          Salvar
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={isBusy}
                          onClick={cancelEditing}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={isBusy}
                          onClick={() => startEditing(todo)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => void handleDelete(todo.id)}
                        >
                          Excluir
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

export default App;
