export interface MetricRow { video_id: string; date: string; views: number; ctr: number | null; avg_view_pct: number | null; subs: number; watch_hours: number }
export interface VideoRef { id: string; slug: string; title: string; created_at: string }
export interface VideoSummary {
  slug: string; title: string; created_at: string;
  views: number; watch_hours: number; subs: number;
  avg_view_pct: number | null; ctr: number | null; // ponderirano pregledima
  daily: number[];
}

/** N dana unatrag do `end` (uključivo), kao YYYY-MM-DD (UTC). */
export function lastDates(end: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - (n - 1 - i))).toISOString().slice(0, 10));
}

const weighted = (rows: MetricRow[], pick: (r: MetricRow) => number | null): number | null => {
  let w = 0, s = 0;
  for (const r of rows) { const v = pick(r); if (v != null && r.views > 0) { w += r.views; s += v * r.views; } }
  return w ? Math.round((s / w) * 10) / 10 : null;
};

/** Zbroji metrike po videu za zadane datume; sortirano po pregledima (silazno). Videi bez ijednog retka ispadaju. */
export function summarize(rows: MetricRow[], videos: VideoRef[], dates: string[]): VideoSummary[] {
  const idx = new Map(dates.map((d, i) => [d, i]));
  const out: VideoSummary[] = [];
  for (const v of videos) {
    const mine = rows.filter((r) => r.video_id === v.id && idx.has(r.date));
    if (!mine.length) continue;
    const daily = new Array(dates.length).fill(0);
    for (const r of mine) daily[idx.get(r.date)!] += r.views;
    out.push({
      slug: v.slug, title: v.title, created_at: v.created_at,
      views: mine.reduce((a, r) => a + r.views, 0),
      watch_hours: Math.round(mine.reduce((a, r) => a + Number(r.watch_hours), 0) * 10) / 10,
      subs: mine.reduce((a, r) => a + r.subs, 0),
      avg_view_pct: weighted(mine, (r) => r.avg_view_pct), ctr: weighted(mine, (r) => r.ctr), daily,
    });
  }
  return out.sort((a, b) => b.views - a.views);
}
