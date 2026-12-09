create table metrics (
  video_id uuid references videos(id) on delete cascade,
  date date not null,
  views int not null default 0,
  ctr numeric(5,2),
  avg_view_pct numeric(5,2),
  subs int not null default 0,
  watch_hours numeric(10,2) not null default 0,
  primary key (video_id, date)
);
alter table metrics enable row level security;
