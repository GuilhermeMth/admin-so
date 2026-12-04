-- =============================================================================
-- Inicializacao e Seed de Desenvolvimento - PostgreSQL 17
-- Montar em /docker-entrypoint-initdb.d/init.sql no servico db (dev)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false
);

-- Seed idempotente: insere dados de exemplo apenas se a tabela estiver vazia
INSERT INTO todos (title, done)
SELECT title, done
FROM (
  VALUES
    ('Configurar ambiente Docker com Nginx, Front, Back e PostgreSQL', true),
    ('Validar endpoint de saude /api/health e metricas /api/metrics', false),
    ('Executar testes E2E de integracao na pipeline CI/CD', false)
) AS seed(title, done)
WHERE NOT EXISTS (SELECT 1 FROM todos LIMIT 1);
