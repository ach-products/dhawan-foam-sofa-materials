// Server-only: shared Postgres connection to the production Supabase database.
// Load via `await import(...)` inside a server function handler, never at a route's top level.
import postgres from "postgres";

function getConnectionString(): string {
  const url = process.env["POSTGRES_URL"] ?? process.env["POSTGRES_URL_NON_POOLING"];
  if (!url) throw new Error("Missing POSTGRES_URL environment variable.");
  return url;
}

// Transaction pooler with few connections per instance: the session pooler (NON_POOLING) allows
// only 15 clients in total, which two busy serverless instances exhaust. That pooler hangs on
// pipelined queries, hence max_pipeline.
function connect() {
  return postgres(getConnectionString(), { prepare: false, max: 3, max_pipeline: 1, idle_timeout: 20, connect_timeout: 10 });
}

let _sql: ReturnType<typeof postgres> | undefined;

export const sql = new Proxy((() => {}) as unknown as ReturnType<typeof postgres>, {
  apply(_target, _thisArg, args) {
    if (!_sql) _sql = connect();
    return Reflect.apply(_sql as unknown as (...a: unknown[]) => unknown, _sql, args);
  },
  get(_target, prop, receiver) {
    if (!_sql) _sql = connect();
    return Reflect.get(_sql, prop, receiver);
  },
});
