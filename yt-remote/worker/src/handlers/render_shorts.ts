import { db } from "../db.js";
import { runClaude, parseResult } from "../claude.js";
import { storeFile } from "./files.js";
import { notify } from "../notify.js";
import { SLUG_RE, type Job } from "../types.js";
import type { JobLog } from "../log.js";

/** Tri Shorta -> Storage; video prelazi na Odobrenje B. */
export async function renderShorts(job: Job, log: JobLog): Promise<void> {
  const slug = String(job.payload.slug ?? "");
  if (!SLUG_RE.test(slug) || !job.video_id) throw new Error("Neispravan slug");
  parseResult(await runClaude("render_shorts", { slug, note: job.payload.note }, (s) => log.add(s)));
  const shorts: string[] = [];
  for (const n of [1, 2, 3]) shorts.push(await storeFile(slug, `shorts/short_${n}.mp4`, "previews", `short_${n}.mp4`));
  const { data: v, error } = await db.from("videos").update({ shorts, status: "awaiting_b", change_note: null, updated_at: new Date().toISOString() })
    .eq("id", job.video_id).select("title").single();
  if (error) throw error;
  log.line("3 Shorta uploadana, video čeka odobrenje B");
  await notify("Video čeka odobrenje B", v.title, `/odobrenje-b/${slug}`);
}
