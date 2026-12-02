# admin-so

Aplicação web de lista de tarefas (CRUD de Todos) estruturada em camadas com containers para o projeto final de **Administração Avançada de Sistemas Operacionais**.

## Estrutura do repositório

- [`back/`](./back): API REST em NestJS + TypeScript.
- [`front/`](./front): Aplicação web em React + Vite + TypeScript consumindo o CRUD de tarefas e o endpoint de saúde.
- Próximas entregas: Nginx, Docker Compose, pipeline CI/CD e monitoramento.

## Como rodar o frontend localmente

```bash
cd front
pnpm install
pnpm run dev
```

Acesse `http://localhost:5173` no navegador (com o backend rodando na porta `3000`).

## Como rodar o backend localmente

```bash
cd back
pnpm install
pnpm run start:dev
```

Para executar testes e verificações no backend:

```bash
cd back
pnpm run build
pnpm run lint
pnpm run test
pnpm run test:e2e
```
