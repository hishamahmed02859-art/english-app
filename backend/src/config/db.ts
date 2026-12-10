import { Pool, PoolClient, QueryResult, QueryResultRow, types } from 'pg';
import { env } from './env';

// Keep DATE columns as plain YYYY-MM-DD strings instead of local-midnight Date objects.
types.setTypeParser(1082, (value: string) => value);

const needsSsl = /sslmode=require/i.test(env.DATABASE_URL) || /neon\.tech/i.test(env.DATABASE_URL);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000,
  keepAlive: true,
});

/**
 * True when the failure happened while opening a connection (a sleeping free
 * database, a dropped socket) rather than while running a statement. Only these
 * are retried, because a statement that may already have run must never be
 * repeated.
 */
export function isConnectivityError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT'].includes(code)) return true;
  if (['08000', '08003', '08006', '57P01', '57P03'].includes(code)) return true;
  return /timeout exceeded when trying to connect|Connection terminated due to connection timeout|Connection terminated unexpectedly|getaddrinfo|ECONNREFUSED|ENOTFOUND/i.test(message);
}

pool.on('error', (error) => {
  console.error('[db] unexpected idle client error', error);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  try {
    return await pool.query<T>(text, params);
  } catch (error) {
    if (!isConnectivityError(error)) throw error;
    // A sleeping free database rejects the first connection. One retry after a
    // short pause is enough for it to wake, and it is safe because the statement
    // never reached the server.
    console.warn('[db] connection failed, retrying once', error instanceof Error ? error.message : error);
    await new Promise((resolve) => setTimeout(resolve, 750));
    return pool.query<T>(text, params);
  }
}

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function closePool(): Promise<void> {
  await pool.end();
}
