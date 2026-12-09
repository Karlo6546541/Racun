create table comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid references videos(id) on delete cascade,
  yt_comment_id text not null unique,
  author text,
  text text not null,
  category text check (category in ('question','praise','criticism','spam','abuse','other')),
  draft_reply text,
  status text not null default 'new' check (status in ('new','drafted','approved','posted','skipped')),
  created_at timestamptz not null default now()
);
alter table comments enable row level security;

create table approvals (
  id uuid primary key default gen_random_uuid(),
  video_id uuid references videos(id) on delete cascade,
  comment_id uuid references comments(id) on delete cascade,
  stage text not null check (stage in ('A','B','reply')),
  decision text not null check (decision in ('approved','changes')),
  note text,
  decided_at timestamptz not null default now(),
  check ((stage in ('A','B') and video_id is not null) or (stage = 'reply' and comment_id is not null))
);
create index approvals_video_idx on approvals(video_id, stage, decided_at desc);
create index approvals_comment_idx on approvals(comment_id, decided_at desc);
alter table approvals enable row level security;
