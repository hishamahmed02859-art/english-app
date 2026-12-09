import { closePool, pool } from '../config/db';
import { schemaStatements } from '../config/schema';
import { extraSchemaStatements } from '../config/schemaExtra';

async function tableExists(name: string): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS exists',
    [`public.${name}`],
  );
  return result.rows[0]?.exists ?? false;
}

async function main(): Promise<void> {
  if (await tableExists('users')) {
    console.log('[migrate] base schema already present; applying additive tables');
    for (const statement of extraSchemaStatements) {
      await pool.query(statement);
    }
    console.log('[migrate] additive tables ready');
    return;
  }

  for (const statement of schemaStatements) {
    try {
      await pool.query(statement);
    } catch (error) {
      const code = (error as { code?: string }).code;
      const isExtension = /CREATE EXTENSION/i.test(statement);
      if (isExtension && (code === '0A000' || code === '58P01' || code === '42501')) {
        console.warn(
          '[migrate] pgcrypto is not available on this server; gen_random_uuid() is built into PostgreSQL 13+, so the schema still works',
        );
        continue;
      }
      throw error;
    }
  }

  for (const statement of extraSchemaStatements) {
    await pool.query(statement);
  }

  console.log('[migrate] schema created');
}

main()
  .then(async () => {
    await closePool();
  })
  .catch(async (error) => {
    console.error('[migrate] failed', error);
    await closePool();
    process.exit(1);
  });
