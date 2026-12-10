import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../db.js";
import { config } from "../config.js";
import { runClaude, parseResult } from "../claude.js";
import { videoDailyReport, type AnalyticsRow } from "../youtube.js";
import { notify } from "../notify.js";
import type { Job } from "../types.js";
import type { JobLog } from "../log.js";

const DAYS = 28;
const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** YouTube redak -> redak tablice metrics (watch_hours iz minuta; ctr se ne dohvaća). */
export function toMetricRow(videoId: string, r: AnalyticsRow) {
  return {
    video_id: videoId, date: String(r[0]), views: Math.max(0, Math.round(Number(r[1]) || 0)),
    watch_hours: Math.round(((Number(r[2]) || 0) / 60) * 100) / 100,
    avg_view_pct: Math.round((Number(r[3]) || 0) * 100) / 100, subs: Math.round(Number(r[4]) || 0), ctr: null,
  };
}

export function validateSuggestion(r: unknown): string {
  const t = (r as { suggestion?: unknown })?.suggestion;
  if (typeof t !== "string" || t.trim().length < 10 || t.trim().length > 600) throw new Error("RESULT.suggestion mora imati 10–600 znakova");
  return t.trim();
}

/** Povuci metrike objavljenih videa u `metrics`, pa Claude daje JEDAN prijedlog za idući tjedan. */
export async function analyzeChannel(_job: Job, log: JobLog): Promise<void> {
  const { data: vids } = await db.from("videos").select("id,slug,title,pillar,youtube_id,publish_at")
    .not("youtube_id", "is", null).eq("is_test", false).order("created_at", { ascending: false }).limit(30);
  const live = (vids ?? []).filter((v) => !v.publish_at || new Date(v.publish_at).getTime() <= Date.now());
  if (!live.length) { log.line("Nema objavljenih videa; nema što analizirati."); return; }

  const end = new Date(), start = new Date(Date.now() - (DAYS - 1) * 864e5);
  let ok = 0;
  for (const v of live) {
    try {
      const rows = (await videoDailyReport(v.youtube_id, ymd(start), ymd(end))).map((r) => toMetricRow(v.id, r));
      if (rows.length) {
        const { error } = await db.from("metrics").upsert(rows, { onConflict: "video_id,date" });
        if (error) throw error;
      }
      ok++;
    } catch (e) { log.line(`${v.slug}: ${(e as Error).message}`); }
  }
  if (!ok) throw new Error("Metrike nijednog videa nije dohvaćeno (provjeri token.json i scope yt-analytics.readonly).");
  log.line(`Metrike dohvaćene za ${ok}/${live.length} videa`);

  // Sažetak za Claudea: samo brojke i naši naslovi, bez tuđeg teksta.
  const since = ymd(start), half = ymd(new Date(Date.now() - 7 * 864e5));
  const { data: m } = await db.from("metrics").select("video_id,date,views,avg_view_pct,subs,watch_hours").gte("date", since);
  const summary = live.map((v) => {
    const mine = (m ?? []).filter((r) => r.video_id === v.id);
    const sum = (f: (r: (typeof mine)[number]) => number) => mine.reduce((a, r) => a + f(r), 0);
    const views = sum((r) => r.views);
    return {
      title: v.title, pillar: v.pillar, published: v.publish_at, views, views_last_7d: sum((r) => (r.date >= half ? r.views : 0)),
      avg_view_pct: views ? Math.round(sum((r) => Number(r.avg_view_pct ?? 0) * r.views) / views) : null,
      subs_gained: sum((r) => r.subs), watch_hours: Math.round(sum((r) => Number(r.watch_hours)) * 10) / 10,
    };
  });
  const dir = path.join(config.workdir, "out", "_analytics");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "summary.json"), JSON.stringify({ window_days: DAYS, videos: summary }, null, 2));

  const { data: st } = await db.from("settings").select("key,value").in("key", ["channel_name", "tone"]);
  const s = Object.fromEntries((st ?? []).map((r) => [r.key, r.value]));
  const text = validateSuggestion(parseResult(await runClaude("analyze_channel",
    { channel: s.channel_name, tone: s.tone, file: "out/_analytics/summary.json" }, (x) => log.add(x))));
  const { error } = await db.from("settings").upsert({ key: "weekly_suggestion", value: { text, generated_at: new Date().toISOString() } });
  if (error) throw error;
  log.line("Prijedlog spremljen");
  await notify("Analitika spremna", text.slice(0, 100), "/analitika");
}
