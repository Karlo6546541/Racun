-- Rate limit neuspjelih pokušaja ključa (u bazi jer je serverless bez memorije).
create table auth_failures (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  at timestamptz not null default now()
);
create index auth_failures_idx on auth_failures(ip_hash, at desc);
alter table auth_failures enable row level security;

create table push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
