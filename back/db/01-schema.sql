-- Schema inicial (PostgreSQL 16)
-- Montado em /docker-entrypoint-initdb.d/01-schema.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false
);
