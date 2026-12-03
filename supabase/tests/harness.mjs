// Postgres (PGlite) com o formato do Supabase: auth, storage, cron e papéis.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MIGRATIONS = fileURLToPath(new URL("../migrations", import.meta.url));

const STUBS = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create schema storage; create schema cron;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz default now(),
  created_at timestamptz default now(), last_sign_in_at timestamptz, raw_app_meta_data jsonb default '{}');
create table auth.sessions (id uuid primary key, user_id uuid, created_at timestamptz default now(), updated_at timestamptz default now(),
  refreshed_at timestamp, not_after timestamptz, user_agent text, ip inet);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid,
  created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create function cron.schedule(job text, sched text, cmd text) returns bigint language sql as $$ select 1::bigint $$;
grant usage on schema auth, storage, public to anon, authenticated;
grant usage on schema public to service_role;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;
grant select, insert, delete on storage.objects to authenticated;
`;

export async function createDb() {
  const db = new PGlite();
  await db.exec(STUBS);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(`${MIGRATIONS}/${file}`, "utf8").replace(/create extension if not exists pg_cron;/g, "");
    try {
      await db.exec(sql);
    } catch (e) {
      throw new Error(`${file}: ${e.message}`);
    }
  }
  return db;
}

/** Executa como o servidor de pagamentos (papel service_role, sem usuário). */
export async function asService(db, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', '', true)");
    await tx.query("set local role service_role");
    return (await tx.query(sql, params)).rows;
  });
}

/** Executa como um usuário (claims do JWT) ou como anon. */
export async function as(db, user, sql, params = []) {
  return db.transaction(async (tx) => {
    const claims = user ? { sub: user.id, email: user.email, role: "authenticated", aal: user.aal ?? "aal1", amr: user.amr ?? [], session_id: user.session_id } : null;
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims ? JSON.stringify(claims) : ""]);
    await tx.query(user ? "set local role authenticated" : "set local role anon");
    return (await tx.query(sql, params)).rows;
  });
}
