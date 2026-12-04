-- Seed de desenvolvimento (PostgreSQL 16)
-- Montado em /docker-entrypoint-initdb.d/02-seed.sql apenas em desenvolvimento

INSERT INTO todos (title, done)
SELECT title, done
FROM (
  VALUES
    ('Configurar ambiente Docker com Nginx, Front, Back e PostgreSQL', true),
    ('Validar endpoint de saude /api/health e metricas /api/metrics', false),
    ('Executar testes E2E de integracao na pipeline CI/CD', false)
) AS seed(title, done)
WHERE NOT EXISTS (SELECT 1 FROM todos LIMIT 1);
