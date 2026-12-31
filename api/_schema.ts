import type { PoolClient } from "pg";
import { SEED_CATEGORIES, SEED_PROJECTS, SEED_SERVICES, SEED_SETTINGS } from "./_seed.js";

/** Tambahkan langkah baru di akhir. Langkah yang sudah pernah jalan jangan diubah. */
const STEPS: ((c: PoolClient) => Promise<void>)[] = [createTables];

export async function migrate(c: PoolClient): Promise<void> {
  // Server lain yang menyala bersamaan menunggu di sini, jadi tabel tidak dibuat dua kali.
  await c.query("select pg_advisory_xact_lock(724501)");
  await c.query("create table if not exists schema_version (version int not null)");
  const { rows } = await c.query("select coalesce(max(version), 0)::int as version from schema_version");
  for (let i = rows[0].version; i < STEPS.length; i++) {
    await STEPS[i](c);
    await c.query("insert into schema_version values ($1)", [i + 1]);
  }
}

async function createTables(c: PoolClient): Promise<void> {
  await c.query(`
    create table admin_users (
      id uuid primary key default gen_random_uuid(),
      username text not null unique,
      password_hash text not null,
      env_mark text not null,
      created_at timestamptz not null default now()
    );
    create table sessions (
      token_hash text primary key,
      user_id uuid not null references admin_users on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    );
    create table rate_limits (
      key text primary key,
      hits int not null,
      reset_at timestamptz not null
    );

    create table uploads (
      id uuid primary key default gen_random_uuid(),
      variants jsonb not null,
      width int not null,
      height int not null,
      bytes int not null,
      created_at timestamptz not null default now()
    );

    create table gallery_posts (
      id uuid primary key default gen_random_uuid(),
      slug text not null unique,
      title text not null,
      category text not null,
      description text not null default '',
      tags text[] not null default '{}',
      facts jsonb not null default '[]',
      cover_id uuid not null references uploads,
      published boolean not null default false,
      legacy_id text unique,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );
    create index on gallery_posts (published, created_at desc);
    create table gallery_images (
      post_id uuid not null references gallery_posts on delete cascade,
      upload_id uuid not null references uploads,
      position int not null check (position between 0 and 19),
      caption text not null default '',
      primary key (post_id, position)
    );
    create index on gallery_images (upload_id);
    create table gallery_likes (
      post_id uuid not null references gallery_posts on delete cascade,
      visitor_id text not null,
      primary key (post_id, visitor_id)
    );

    create table portfolio_projects (
      id uuid primary key default gen_random_uuid(),
      slug text not null unique,
      title text not null,
      category text not null,
      description text not null default '',
      development text not null default '',
      facts jsonb not null default '[]',
      link text not null default '',
      released boolean not null default true,
      featured boolean not null default false,
      published boolean not null default false,
      cover_id uuid references uploads,
      position int not null default 0,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );
    create table portfolio_images (
      project_id uuid not null references portfolio_projects on delete cascade,
      upload_id uuid not null references uploads,
      position int not null check (position between 0 and 19),
      caption text not null default '',
      primary key (project_id, position)
    );
    create index on portfolio_images (upload_id);

    create table service_categories (
      id serial primary key,
      name text not null unique,
      position int not null default 0
    );
    create table services (
      id text primary key,
      category_id int not null references service_categories,
      title text not null,
      description text not null default '',
      price_kind text not null check (price_kind in ('range', 'fixed', 'custom')),
      price_min bigint not null default 0 check (price_min >= 0),
      price_max bigint not null default 0,
      packages jsonb not null default '[]',
      features text[] not null default '{}',
      delivery text not null default '',
      note text not null default '',
      label text not null default '',
      featured boolean not null default false,
      active boolean not null default true,
      thumbnail_id uuid references uploads,
      position int not null default 0,
      updated_at timestamptz not null default now(),
      check (price_max >= price_min)
    );

    create table site_settings (
      key text primary key,
      value jsonb not null
    );
    create table reviews (
      id text primary key,
      visitor_id text not null unique,
      username text not null,
      rating int not null check (rating between 1 and 5),
      comment text not null,
      verified boolean not null default false,
      created_at timestamptz not null default now()
    );
    create table activity_logs (
      id bigserial primary key,
      user_id uuid references admin_users on delete set null,
      action text not null,
      created_at timestamptz not null default now()
    );
  `);

  for (const [i, p] of SEED_PROJECTS.entries()) {
    await c.query(
      `insert into portfolio_projects (slug, title, category, description, link, released, published, position)
       values ($1, $2, $3, $4, $5, $6, true, $7)`,
      [p.slug, p.title, p.category, p.description, `https://www.roblox.com/games/${p.placeId}`, p.released, i]
    );
  }
  for (const [i, name] of SEED_CATEGORIES.entries()) {
    await c.query("insert into service_categories (name, position) values ($1, $2)", [name, i]);
  }
  for (const [i, s] of SEED_SERVICES.entries()) {
    await c.query(
      `insert into services (id, category_id, title, description, price_kind, price_min, price_max, packages, features, position)
       values ($1, (select id from service_categories where name = $2), $3, $4, $5, $6, $7, $8, $9, $10)`,
      [s.id, s.category, s.title, s.description, s.priceKind, s.priceMin, s.priceMax, JSON.stringify(s.packages), s.features, i]
    );
  }
  for (const [key, value] of Object.entries(SEED_SETTINGS)) {
    await c.query("insert into site_settings values ($1, $2)", [key, JSON.stringify(value)]);
  }
}
