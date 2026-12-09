create table jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('make_week','make_script','produce_video',
    'render_shorts','upload_video','fetch_comments','draft_replies','post_reply','analyze_channel')),
  payload jsonb not null default '{}'::jsonb,   -- samo parametri (slug, tema), nikad naredbe
  status text not null default 'queued' check (status in ('queued','running','done','failed')),
  video_id uuid references videos(id) on delete set null,
  log text not null default '',
  attempts int not null default 0,
  -- isti ključ = isti posao; sprječava dvostruko zadavanje/objavu
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index jobs_queue_idx on jobs(status, created_at);
create index jobs_video_idx on jobs(video_id);
alter table jobs enable row level security;

-- Atomarno uzmi najstariji queued job; samo jedan job istovremeno.
create function claim_next_job() returns jobs
language plpgsql security definer set search_path = public as $$
declare j jobs;
begin
  if exists (select 1 from jobs where status = 'running') then
    return null;
  end if;
  select * into j from jobs where status = 'queued'
    order by created_at limit 1 for update skip locked;
  if not found then return null; end if;
  update jobs set status = 'running', started_at = now(), attempts = attempts + 1
    where id = j.id returning * into j;
  return j;
end $$;
revoke all on function claim_next_job() from public, anon, authenticated;
grant execute on function claim_next_job() to service_role;
