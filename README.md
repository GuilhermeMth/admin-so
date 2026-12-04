# admin-so

Aplicação web de lista de tarefas (CRUD de Todos) estruturada em camadas com containers para o projeto final de **Administração Avançada de Sistemas Operacionais**.

## Estrutura do repositório

- [`back/`](./back): API REST em NestJS + TypeScript (`/api/todo`, `/api/health`, `/api/metrics`).
- [`front/`](./front): Aplicação web em React + Vite + TypeScript servida via Nginx.
- [`nginx/`](./nginx): Configuração do proxy reverso principal e terminação HTTPS.
- [`monitoring/`](./monitoring): Configuração do Prometheus e provisionamento automático do Grafana.
- `docker-compose.yml`, `docker-compose.dev.yml` e `docker-compose.prod.yml`: Orquestração dos containers por ambiente.

## Arquitetura da aplicação

```text
Navegador (HTTPS :443)
   │
   ▼
 Nginx (porta 80 redireciona para 443)
   ├── /          ──► Front-end (React + Vite)
   ├── /api/      ──► Back-end (NestJS REST API + /api/metrics)
   │                    └──► Banco de Dados (PostgreSQL 16 + volume)
   └── /grafana/  ──► Grafana (autenticado) ◄── Prometheus
```

| Serviço | Imagem / Stack | Função |
| :--- | :--- | :--- |
| `nginx` | `nginx:1.27-alpine` | Proxy reverso, única porta pública (`80` → `443`) e terminação TLS/HTTPS |
| `front` | React + Vite + Nginx | Interface web do usuário (CRUD de tarefas) |
| `back` | NestJS + TypeORM | API REST (`/api/todo`, `/api/health`, `/api/metrics`) |
| `db` | `postgres:16-alpine` | Persistência relacional com volume `pgdata` |
| `prometheus` | `prom/prometheus:v2.54.1` | Coleta periódica de métricas do back-end (`/api/metrics`) |
| `grafana` | `grafana/grafana:11.2.2` | Visualização de métricas e status dos serviços |

## Variáveis de ambiente

Copie `.env.example` para `.env` na raiz do projeto antes de subir os containers:

| Variável | Função | Exemplo |
| :--- | :--- | :--- |
| `DB_HOST` | Host do banco na rede interna Docker | `db` |
| `DB_PORT` | Porta do PostgreSQL | `5432` |
| `DB_USER` / `POSTGRES_USER` | Usuário do PostgreSQL | `postgres` |
| `DB_PASSWORD` / `POSTGRES_PASSWORD` | Senha do PostgreSQL | `senha_ficticia_db` |
| `DB_NAME` / `POSTGRES_DB` | Nome do banco de dados | `admin_so` |
| `GITHUB_OWNER` | Dono do repositório no GitHub Container Registry | `guilhermemth` |
| `REPO_NAME` | Nome do repositório para imagens no GHCR | `admin-so` |
| `GF_SECURITY_ADMIN_USER` | Usuário administrador do Grafana | `admin` |
| `GF_SECURITY_ADMIN_PASSWORD` | Senha do administrador do Grafana | `senha_ficticia_grafana` |
| `APP_URL` | URL base pública da aplicação | `https://localhost` |

## Como rodar com Docker Compose (desenvolvimento)

1. Crie o arquivo `.env` e gere o certificado SSL local:

```bash
cp .env.example .env
mkdir -p nginx/certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/certs/cert.key \
  -out nginx/certs/cert.crt \
  -subj "/CN=localhost"
```

2. Suba todos os containers em modo desenvolvimento:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

3. Acesse no navegador:

- Aplicação: `https://localhost`
- Healthcheck da API: `https://localhost/api/health`
- Monitoramento (Grafana): `https://localhost/grafana/`

## Como rodar em produção

Em produção (`docker-compose.prod.yml`), os serviços não compilam código localmente (`build` removido), utilizam as imagens publicadas no GitHub Container Registry (`ghcr.io`), aplicam `restart: unless-stopped` e expõem apenas as portas `80` e `443` do Nginx:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Monitoramento

- O **Prometheus** coleta métricas a cada 15 segundos do endpoint `/api/metrics` do container `back`.
- O **Grafana** sobe provisionado automaticamente com o datasource Prometheus e o dashboard **Monitoramento da Stack - Admin SO** (status dos serviços, uso de CPU, memória RAM e heap Node.js), protegido por senha e servido via HTTPS em `/grafana/`.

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
