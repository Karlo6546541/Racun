-- Jezgra: ideje, videi, postavke, status workera.
-- RLS je uključen na SVIM tablicama bez ijedne policy: anon/authenticated
-- ne vide ništa, pristup ima samo service role (API rute i worker).

create table ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  pillar text,
  score int not null default 0 check (score between 0 and 100),
  status text not null default 'new' check (status in ('new','approved','rejected')),
  created_at timestamptz not null default now()
);

create table videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,80}$'),
  title text not null,
  pillar text,
  status text not null default 'idea' check (status in
    ('idea','scripting','awaiting_a','producing','awaiting_b','scheduled','published','failed')),
  publish_at timestamptz,
  youtube_id text,
  -- *_url sadrže putanju u Storage bucketu (npr. previews/slug/preview.mp4);
  -- API ih pretvara u potpisane URL-ove.
  script_url text,
  facts_url text,
  preview_url text,
  thumb_a_url text,
  thumb_b_url text,
  thumb_choice text check (thumb_choice in ('A','B')),
  shorts jsonb not null default '[]'::jsonb,
  -- sadržaj za ekran Odobrenje A / B
  hook text,
  structure jsonb not null default '[]'::jsonb,   -- ["točka 1", ...]
  facts jsonb not null default '[]'::jsonb,       -- [{"claim":"","source":""}]
  description text,
  change_note text,
  idea_id uuid unique references ideas(id),
  -- zaštita od dvostruke objave: 'uploading' bez youtube_id = ručna provjera
  upload_state text check (upload_state in ('uploading','done')),
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index videos_status_idx on videos(status);

create table settings (
  key text primary key,
  value jsonb not null
);
insert into settings(key, value) values
  ('channel_name', '"Moj kanal"'),
  ('tone', '"calm, factual, friendly"'),
  ('daily_auto_reply_limit', '10'),
  ('schedule', '["Mon 16:00","Wed 16:00","Fri 16:00"]'),
  ('timezone', '"America/New_York"');

create table worker_status (
  id int primary key default 1 check (id = 1),
  last_seen timestamptz not null default now()
);
insert into worker_status(id, last_seen) values (1, 'epoch');

alter table ideas enable row level security;
alter table videos enable row level security;
alter table settings enable row level security;
alter table worker_status enable row level security;
