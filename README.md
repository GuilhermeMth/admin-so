# 1. Admin SO — Gerenciador de Tarefas em Camadas

O **Admin SO** é uma aplicação web de lista de tarefas (CRUD completo de *Todos*) desenvolvida para o projeto final da disciplina **Administração Avançada de Sistemas Operacionais**.

O objetivo do projeto é demonstrar uma arquitetura moderna separada em camadas com containers (proxy reverso, front-end, back-end, banco de dados relacional e monitoramento), reprodutível em desenvolvimento e produção, entregue via pipeline CI/CD com testes automatizados, publicação de imagens no GHCR e deploy na nuvem com HTTPS.

---

## 2. Equipe

| Integrante | GitHub | Camada principal |
| :--- | :--- | :--- |
| **Caio Vinícius** | `@Vini1227` | Front-end (`front/`), Dockerfile do front e CI inicial do front |
| **Guilherme Matheus** | `@GuilhermeMth` | Back-end (`back/`), banco PostgreSQL, testes unitários/E2E, Dockerfile do back, padronização e pipeline CI/CD |
| **Hatus Luiz** | `@HatusLuiz` | Orquestração Docker Compose (base, dev, prod), Nginx proxy reverso HTTPS, Prometheus e Grafana |

---

## 3. Endereço da Aplicação em HTTPS

- **Aplicação (Produção — Azure VM HTTPS):** `https://admin-so-ifpe.canadacentral.cloudapp.azure.com`
- **API Healthcheck (Produção):** `https://admin-so-ifpe.canadacentral.cloudapp.azure.com/api/health`
- **Painel de Monitoramento (Grafana HTTPS, protegido por senha):** `https://admin-so-ifpe.canadacentral.cloudapp.azure.com/grafana/`
- **Ambiente local (Docker Compose com HTTPS):** `https://localhost` e `https://localhost/grafana/`

---

## 4. Arquitetura

```mermaid
flowchart TD
    Browser["Navegador (HTTPS :443 / HTTP :80 → 301 HTTPS)"]
    Nginx["Nginx Reverse Proxy\n(nginx:1.27.4-alpine)\nÚnica porta pública"]
    Front["Front-end SPA\n(React 19 + Vite + nginx-unprivileged:1.27.4-alpine :8080)"]
    Back["Back-end REST API\n(NestJS 12 + TypeORM + Node 24.23.0-alpine :3000)"]
    DB[("PostgreSQL\n(postgres:16.16-alpine :5432)\nVolume: pgdata")]
    Prom["Prometheus\n(prom/prometheus:v2.54.1 :9090)\nVolume: prometheus-data"]
    Graf["Grafana\n(grafana/grafana:11.2.2 :3000)\nVolume: grafana-data"]

    Browser --> Nginx
    Nginx -- "/" --> Front
    Nginx -- "/api/*" --> Back
    Nginx -- "/grafana/*" --> Graf
    Back --> DB
    Prom -- "scrape /api/metrics (15s)" --> Back
    Graf --> Prom
```

| Serviço | Imagem / Stack | Função |
| :--- | :--- | :--- |
| `nginx` | `nginx:1.27.4-alpine` | Proxy reverso, única porta pública (`80` redireciona para `443`) e terminação TLS/HTTPS |
| `front` | React 19 + Vite 6 + `nginxinc/nginx-unprivileged:1.27.4-alpine` | Interface web SPA (CRUD de tarefas) servida na porta interna `8080` |
| `back` | NestJS 12 + TypeORM + `node:24.23.0-alpine` | API REST (`/api/todo`, `/api/health`, `/api/metrics`) na porta interna `3000` |
| `db` | `postgres:16.16-alpine` | Banco relacional PostgreSQL com persistência no volume `pgdata` |
| `prometheus` | `prom/prometheus:v2.54.1` | Coleta periódica de métricas do back-end (`/api/metrics`) |
| `grafana` | `grafana/grafana:11.2.2` | Painéis de monitoramento protegidos por senha e servidos em `/grafana/` |

---

## 5. Tecnologias Usadas

| Camada | Tecnologia | Versão |
| :--- | :--- | :--- |
| **Back-end** | Node.js / TypeScript / NestJS | `24.23.0` (`node:24.23.0-alpine`) / `6.0` / `12.6` |
| **ORM & Banco** | TypeORM / PostgreSQL / driver `pg` | `1.1.3` / `16.16` (`postgres:16.16-alpine`) / `8.23.1` |
| **Métricas** | `prom-client` | `15.1.3` |
| **Testes & Lint (Back)** | Vitest / Supertest / `pg-mem` / Oxlint | `4.1.12` / `7.3.2` / `3.0.14` / `1.95.0` |
| **Front-end** | Node.js / React / Vite / TypeScript | `22.14.0` (`node:22.14.0-alpine`) / `19.0` / `6.2` / `5.7` |
| **Gerenciador de pacotes** | pnpm | `12.23.0` (back) / `9.15.9` (front) |
| **Proxy & Static Server** | Nginx / `nginx-unprivileged` | `1.27.4-alpine` |
| **Monitoramento** | Prometheus / Grafana | `v2.54.1` / `11.2.2` |
| **CI/CD & Registry** | GitHub Actions / GHCR (`ghcr.io`) | Actions v4 / Buildx v3 / Build-Push v6 |
| **Deploy (Nuvem)** | Azure VM (Ubuntu 24.04 LTS) + Certbot (Let's Encrypt) | Azure for Students (`canadacentral`) |

---

## 6. Pré-requisitos

Para rodar o projeto localmente em desenvolvimento, instale:

- **Git** (`>= 2.30`)
- **Docker** (`>= 24`) e **Docker Compose v2** (`docker compose`)
- **OpenSSL** (para gerar o certificado TLS autoassinado local)
- **WSL2** (caso utilize Windows, com integração ativa no Docker Desktop)
- *(Opcional, apenas para rodar testes fora dos containers)* **Node.js 24** e **pnpm 12**

---

## 7. Como Rodar em Desenvolvimento

Passo a passo completo a partir do zero:

1. Clone o repositório e entre na pasta:

```bash
git clone https://github.com/GuilhermeMth/admin-so.git
cd admin-so
```

2. Crie o arquivo `.env` a partir do modelo (nunca versione o `.env`):

```bash
cp .env.example .env
```

3. Gere o certificado TLS autoassinado para o Nginx local:

```bash
mkdir -p nginx/certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/certs/cert.key \
  -out nginx/certs/cert.crt \
  -subj "/CN=localhost"
```

4. Suba a stack de desenvolvimento (com hot-reload em `back` e `front`, banco populado via `back/db/02-seed.sql` e portas de depuração restritas a `127.0.0.1`):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

5. Verifique se todos os containers ficaram `Up (healthy)`:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml ps
```

6. O que esperar ver e onde acessar:
   - **Aplicação web (HTTPS):** `https://localhost` *(aceite o aviso de certificado autoassinado no navegador; ao editar `front/src/App.tsx`, a mudança aparece instantaneamente via Vite HMR)*.
   - **Redirecionamento HTTP → HTTPS:** acessar `http://localhost` redireciona com `301` para `https://localhost`.
   - **API Healthcheck:** `https://localhost/api/health` retorna HTTP `200` com `{"status":"ok","info":{"database":{"status":"up"}}}`.
   - **Métricas Prometheus:** `https://localhost/api/metrics` retorna as métricas do Node.js em texto Prometheus.
   - **Grafana:** `https://localhost/grafana/` (login com `GF_SECURITY_ADMIN_USER` e `GF_SECURITY_ADMIN_PASSWORD` definidos no `.env`).
   - **Portas de depuração locais (`127.0.0.1`):** Back-end em `127.0.0.1:3000`, Front-end em `127.0.0.1:8081`, PostgreSQL em `127.0.0.1:5432`.

---

## 8. Variáveis de Ambiente

Crie o arquivo `.env` na raiz copiando o modelo:

```bash
cp .env.example .env
```

| Variável | Função | Exemplo (fictício) |
| :--- | :--- | :--- |
| `NODE_ENV` | Ambiente de execução da API (`development` ou `production`) | `development` |
| `PORT` | Porta interna da API NestJS | `3000` |
| `APP_URL` | URL base pública usada pelo Grafana (`GF_SERVER_ROOT_URL`) | `https://localhost` |
| `DATABASE_URL` | *(Opcional)* String de conexão completa do PostgreSQL (sobrescreve `DB_*`) | `postgresql://postgres:change_me@db:5432/admin_so` |
| `DB_HOST` | Hostname do PostgreSQL na rede interna Docker | `db` |
| `DB_PORT` | Porta do PostgreSQL | `5432` |
| `DB_USER` | Usuário do PostgreSQL (usado pelo `back` e pelo container `db`) | `postgres` |
| `DB_PASSWORD` | Senha do PostgreSQL | `change_me_in_prod` |
| `DB_NAME` | Nome do banco de dados | `admin_so` |
| `DB_SYNCHRONIZE` | Sincronização automática de schema do TypeORM (`true` em dev, `false` em prod) | `true` |
| `DB_SSL` | Habilita SSL na conexão com o PostgreSQL (`true` em nuvem/Render) | `false` |
| `GITHUB_OWNER` | Usuário/organização dono das imagens no GHCR | `guilhermemth` |
| `REPO_NAME` | Nome do repositório usado nas tags das imagens GHCR | `admin-so` |
| `GF_SECURITY_ADMIN_USER` | Usuário administrador do Grafana | `admin` |
| `GF_SECURITY_ADMIN_PASSWORD` | Senha do administrador do Grafana (obrigatória) | `change_me_grafana` |

---

## 9. Como Rodar em Produção

Diferenças do ambiente de produção (`docker-compose.prod.yml`) em relação ao desenvolvimento:

- **Sem `build` local:** os serviços `back` e `front` puxam imagens prontas do GHCR (`ghcr.io/<owner>/<repo>-back:latest` e `-front:latest`).
- **Isolamento de rede:** somente o `nginx` expõe portas públicas (`80` e `443`); `back`, `front`, `db`, `prometheus` e `grafana` ficam restritos à rede interna `app-net`.
- **Resiliência:** todos os serviços aplicam `restart: unless-stopped`.
- **Banco limpo:** apenas `back/db/01-schema.sql` é montado (sem o seed de dados de exemplo de `02-seed.sql`) e `DB_SYNCHRONIZE=false`.

Com o `.env` configurado com credenciais fortes e os certificados TLS válidos em `nginx/certs/`:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

## 10. Pipeline de CI/CD

A pipeline está definida em [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) e dispara em **`push` na `main`**, **`pull_request` para `main`** e manualmente via **`workflow_dispatch`**:

| Estágio | Job | O que faz | Quando roda |
| :--- | :--- | :--- | :--- |
| **1. Testes** | `back-test` | Instala dependências (`--frozen-lockfile`), executa `lint`, testes unitários com cobertura (`test:cov`), E2E em memória (`test:e2e`) e `build` do NestJS | PR e `main` |
| **1. Testes** | `front-test` | Instala dependências (`--frozen-lockfile`), executa `lint` (ESLint) e `build` (TypeScript + Vite) | PR e `main` |
| **2. Imagens** | `back-image` | Constrói `back/Dockerfile` (`production`) com Buildx + cache GHA; em `main`, faz push no GHCR com tags `<sha>` e `latest` | PR (`push: false`) e `main` (`push: true`) |
| **2. Imagens** | `front-image` | Constrói `front/Dockerfile` (`production`) com Buildx + cache GHA; em `main`, faz push no GHCR com tags `<sha>` e `latest` | PR (`push: false`) e `main` (`push: true`) |
| **3. Integração** | `integration-test` | Sobe toda a stack com Docker Compose no runner, valida redirecionamento `HTTP → HTTPS`, Front-end, Grafana e executa a suíte E2E completa (`/api/health`, `/api/metrics` e CRUD real no PostgreSQL) | PR e `main` |
| **4. Deploy** | `deploy` | Conecta via SSH na VM Azure (`appleboy/ssh-action`), sincroniza `main` e executa `docker compose -f docker-compose.yml -f docker-compose.prod.yml pull && up -d` | Somente `push` na `main` |
| **5. Pós-deploy** | `post-deploy-test` | Valida redirecionamento `HTTP → HTTPS` (`301`/`308`), `/api/health` (`"status":"ok"`), Front-end (`/`) e Grafana (`/grafana/api/health`) na URL pública HTTPS | Somente `push` na `main` |

Qualquer falha em lint, testes, build, integração, deploy ou healthcheck pós-deploy encerra o workflow com erro (`exit 1`).

---

## 11. Testes

### O que os testes cobrem
- **Testes unitários do Back-end (`45 testes` em 9 arquivos — 100% Statements / 100% Functions / 100% Lines):**
  - `TodoService` e `TodoController` (CRUD completo, `NotFoundException`, atualização parcial de `done`).
  - Validação de DTOs (`CreateTodoDto`, `UpdateTodoDto`) com `class-validator`.
  - `HealthController` (`TypeOrmHealthIndicator`, sucesso e falha de banco).
  - `MetricsService` e `MetricsController` (formato Prometheus).
  - `createTypeOrmOptions` (valores padrão, `DB_*`, `DATABASE_URL`, `NODE_ENV=production`, `DB_SYNCHRONIZE`, `DB_SSL`).
- **Testes E2E do Back-end (`22 testes`):**
  - `GET /api`, `GET /api/health`, `GET /api/metrics`.
  - CRUD completo em `/api/todo` (`POST`, `GET`, `GET/:id`, `PATCH/:id`, `DELETE/:id`), validação de payload (`400`), `forbidNonWhitelisted` (`400`), UUID inválido (`400`) e registro inexistente (`404`).
  - Roda em memória com dialeto PostgreSQL (`pg-mem`) localmente/no CI, ou contra a stack real quando `API_URL` é definida.
- **Verificações do Front-end:** ESLint + checagem de tipos TypeScript (`tsc -b`) + build Vite.

### Como executar localmente

```bash
# Back-end: lint, testes unitários com cobertura, E2E em memória e build
pnpm --dir back run lint
pnpm --dir back run test:cov
pnpm --dir back run test:e2e
pnpm --dir back run build

# Integração E2E contra a stack Docker Compose rodando em https://localhost
API_URL=https://localhost/api NODE_TLS_REJECT_UNAUTHORIZED=0 pnpm --dir back run test:e2e

# Front-end: lint e build
pnpm --dir front run lint
pnpm --dir front run build
```

---

## 12. Deploy

- **Infraestrutura:** VM Linux (**Ubuntu 24.04 LTS**, `Standard_B2als_v2`) na **Microsoft Azure** (região `canadacentral`, assinatura **Azure for Students**), com DNS público `admin-so-ifpe.canadacentral.cloudapp.azure.com`.
- **Endurecimento da VM (Unidade 1 / R5):**
  - Usuário comum com `sudo` (`azureuser`), autenticação exclusivamente por chave SSH (`PasswordAuthentication no`) e `PermitRootLogin no`.
  - Firewall (NSG da Azure + UFW na VM) liberando **apenas as portas `22`, `80` e `443`**.
  - Certificado TLS válido emitido via **Let's Encrypt (Certbot)** e montado em `/opt/admin-so/nginx/certs/`, com redirecionamento automático `HTTP (80) → HTTPS (443)` no Nginx.
- **Execução na VM:** os 6 containers (`nginx`, `front`, `back`, `db`, `prometheus`, `grafana`) sobem via `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d` puxando as imagens do GHCR.
- **GitHub Secrets necessários** (*Settings → Secrets and variables → Actions* — apenas os nomes):
  - `VM_HOST`: endereço DNS/IP público da VM Azure.
  - `VM_USER`: usuário SSH da VM (`azureuser`).
  - `VM_SSH_KEY`: chave privada SSH (Ed25519) autorizada na VM.
  - `VM_APP_DIR`: diretório da aplicação na VM (`/opt/admin-so`).
  - `APP_PUBLIC_URL`: URL pública HTTPS (`https://admin-so-ifpe.canadacentral.cloudapp.azure.com`).

---

## 13. Monitoramento

- **Coleta (Prometheus):** configurado em [`monitoring/prometheus.yml`](./monitoring/prometheus.yml), faz *scrape* a cada `15s` do próprio Prometheus (`localhost:9090`) e do endpoint `/api/metrics` do container `back` (`back:3000`), exposto via `prom-client`.
- **Visualização (Grafana):** provisionado automaticamente via [`monitoring/grafana/provisioning/`](./monitoring/grafana/provisioning/):
  - Datasource Prometheus: [`prometheus.datasource.yml`](./monitoring/grafana/provisioning/datasources/prometheus.datasource.yml).
  - Provider e Dashboard **Monitoramento da Stack - Admin SO**: [`dashboards.provider.yml`](./monitoring/grafana/provisioning/dashboards/dashboards.provider.yml) e [`stack-overview.dashboard.json`](./monitoring/grafana/provisioning/dashboards/stack-overview.dashboard.json) (status `up` dos serviços, uso de RAM, taxa de CPU e heap Node.js).
- **Acesso protegido:** o Grafana exige autenticação definida pelas variáveis `GF_SECURITY_ADMIN_USER` e `GF_SECURITY_ADMIN_PASSWORD` no `.env` e é acessível apenas via Nginx HTTPS em `https://localhost/grafana/`.

---

## 14. Decisões Técnicas

- **Imagens Alpine com versões fixadas (`node:24.23.0-alpine`, `node:22.14.0-alpine`, `nginx:1.27.4-alpine`, `postgres:16.16-alpine`):** reduzem drasticamente o tamanho final das imagens e garantem builds reprodutíveis (zero `latest`).
- **Multi-stage builds + usuários não-root (`node` e `nginx-unprivileged`) + `dumb-init`:** removem ferramentas de compilação da imagem final, evitam execução como `root` e garantem encerramento gracioso (`SIGTERM` + `app.enableShutdownHooks()`).
- **Separação `01-schema.sql` (base) e `02-seed.sql` (apenas dev):** garante criação idempotente da tabela em produção sem poluir o banco produtivo com dados fictícios de desenvolvimento.
- **`pg-mem` para E2E isolados + suporte a `API_URL` para integração:** permite rodar a mesma suíte E2E tanto em segundos sem banco externo quanto contra a stack completa no Docker Compose.
- **VM Linux na Azure (Azure for Students) + Let's Encrypt:** permite executar exatamente os mesmos 6 containers do `docker-compose.prod.yml` na nuvem, atrás do proxy reverso Nginx com certificado TLS válido gratuito e aplicando o endurecimento da Unidade 1 (SSH por chave, `PermitRootLogin no`, firewall 22/80/443).
- **O que faríamos diferente em maior escala:** substituir `DB_SYNCHRONIZE` por migrations versionadas do TypeORM, adicionar alertas no Alertmanager, usar banco gerenciado com backups automáticos e incluir testes E2E de interface no front-end (Playwright).

---

## 15. Problemas Encontrados

1. **Divergência de porta e erro de sintaxe no Nginx Proxy Reverso:**
   - *Problema:* a imagem `nginx-unprivileged` do front-end escuta na porta `8080`, mas o proxy reverso inicial encaminhava para `front:80` (gerando `502 Bad Gateway`), e a diretiva `map $http_upgrade$connection_upgrade` em `nginx/reverse-proxy.conf` estava sem espaço entre as variáveis (impedindo o Nginx de iniciar).
   - *Solução:* corrigida a sintaxe da diretiva `map`, alinhado `proxy_pass http://front:8080`, adicionados headers de WebSocket/HMR em `location /` e configurado o Vite em dev para escutar na porta `8080`.
2. **Dependências de runtime em `devDependencies` e hot-reload inoperante no Compose de dev:**
   - *Problema:* `@nestjs/typeorm` e `typeorm` estavam em `devDependencies`, o que faria o `pnpm install --prod` quebrar o container de produção; além disso, `docker-compose.dev.yml` não especificava `target: development`, construindo a imagem de produção e ignorando volumes montados.
   - *Solução:* movidos `@nestjs/typeorm` e `typeorm` para `dependencies` no `back/package.json` e configurado `target: development` + volumes explícitos de código no `docker-compose.dev.yml`.
3. **Incompatibilidade do TypeORM 1.1 com `pg-mem` nos testes E2E e permissão de workflow no GitHub:**
   - *Problema:* ao migrar de SQLite para PostgreSQL, o TypeORM 1.1 passou a consultar `quote_ident(text)` e `obj_description(regclass, text)` durante `synchronize`, falhando no `pg-mem`; e o push do workflow em `.github/workflows/` foi recusado pelo GitHub por ausência do escopo OAuth `workflow`.
   - *Solução:* registradas as funções PostgreSQL no helper `back/test/helpers/test-database.helper.ts` e atualizado o token via `gh auth refresh -s workflow`.

---

## 16. Custos e Limpeza

- **O que consome recursos na nuvem:** a VM `vm-admin-so` (`Standard_B2als_v2`), o disco gerenciado e o IP público Standard no Resource Group `rg-admin-so` (cobertos pelos créditos gratuitos de US\$100 do **Azure for Students**).
- **Como desligar e destruir todos os recursos na Azure após a avaliação:**

```bash
az group delete --name rg-admin-so --yes --no-wait
```

- **Como limpar o ambiente local (containers, redes e volumes):**

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v
```

---

## 17. Contribuição de Cada Integrante

- **Caio Vinícius (`@Vini1227`):** reorganização do monorepo (`back/`), criação completa do front-end em React + Vite + TypeScript (`front/`), `front/Dockerfile` multi-stage com `nginx-unprivileged`, `front/.dockerignore`, CI/GHCR inicial do front e revisões cruzadas de PRs.
- **Guilherme Matheus (`@GuilhermeMth`):** implementação da API NestJS, migração de SQLite para PostgreSQL com TypeORM e UUID, endpoint `/api/metrics` (Prometheus), `back/Dockerfile`, `back/db/01-schema.sql` e `02-seed.sql`, expansão dos testes unitários (45) e E2E com `API_URL` (22), padronização dos contratos/arquivos, pipeline CI/CD completa (`.github/workflows/ci-cd.yml`), provisionamento da VM Azure + Let's Encrypt HTTPS, documentação e revisões cruzadas de PRs.
- **Hatus Luiz (`@HatusLuiz`):** estruturação do `docker-compose.yml`, `docker-compose.dev.yml` e `docker-compose.prod.yml`, proxy reverso Nginx com redirecionamento HTTP → HTTPS (`nginx/reverse-proxy.conf`), stack de monitoramento com Prometheus e Grafana provisionado (`monitoring/`), documentação inicial de arquitetura/infra e revisões/merges de PRs.
