import { randomUUID } from 'node:crypto';
import { DataType, newDb } from 'pg-mem';
import { DataSource } from 'typeorm';
import { Todo } from '../../src/todo/entities/todo.entity.js';

export async function createInMemoryPostgresDataSource(): Promise<DataSource> {
  const db = newDb({
    autoCreateForeignKeyIndices: true,
  });

  db.public.registerFunction({
    name: 'current_database',
    returns: DataType.text,
    implementation: () => 'admin_so_test',
  });

  db.public.registerFunction({
    name: 'version',
    returns: DataType.text,
    implementation: () => 'PostgreSQL 17.0 (pg-mem)',
  });

  db.public.registerFunction({
    name: 'uuid_generate_v4',
    returns: DataType.uuid,
    implementation: () => randomUUID(),
    impure: true,
  });

  db.public.registerFunction({
    name: 'quote_ident',
    args: [DataType.text],
    returns: DataType.text,
    implementation: (value: string) => `"${value.replaceAll('"', '""')}"`,
  });

  db.public.registerFunction({
    name: 'obj_description',
    args: [DataType.regclass, DataType.text],
    returns: DataType.text,
    implementation: () => null,
  });

  const dataSource: DataSource = await db.adapters.createTypeormDataSource({
    type: 'postgres',
    entities: [Todo],
    synchronize: true,
  });

  await dataSource.initialize();
  return dataSource;
}
