// Adds the enquiry workflow columns and the table of devices that receive alerts. Additive and
// safe to run again. Run: POSTGRES_URL="..." node scripts/migrate-enquiries.mjs
import postgres from "postgres";
const sql = postgres(process.env.POSTGRES_URL, { prepare: false, max: 1, max_pipeline: 1 });
try {
  await sql`alter table enquiries
    add column if not exists name text not null default '',
    add column if not exists message text not null default '',
    add column if not exists status text not null default 'New',
    add column if not exists admin_note text not null default '',
    add column if not exists updated_at timestamptz not null default now()`;
  await sql`create table if not exists push_subscriptions (
    endpoint text primary key,
    subscription jsonb not null,
    device text not null default '',
    created_at timestamptz not null default now()
  )`;
  await sql`alter table push_subscriptions enable row level security`;
  console.log("Enquiry workflow and alert tables are ready.");
} catch (error) {
  console.error("ERROR", error.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
