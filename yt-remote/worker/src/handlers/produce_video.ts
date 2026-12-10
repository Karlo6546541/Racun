import { db } from "../db.js";
import { runClaude, parseResult } from "../claude.js";
import { storeFile } from "./files.js";
import { SLUG_RE, type Job } from "../types.js";
import type { JobLog } from "../log.js";

/** Glas + render + pregled + thumbnailovi + opis. Zatim zadaje render_shorts. */
export async function produceVideo(job: Job, log: JobLog): Promise<void> {
  const slug = String(job.payload.slug ?? "");
  if (!SLUG_RE.test(slug) || !job.video_id) throw new Error("Neispravan slug");
  await db.from("videos").update({ status: "producing" }).eq("id", job.video_id);
  const out = await runClaude("produce_video", { slug, note: job.payload.note }, (s) => log.add(s));
  const r = parseResult(out) as { description?: string; title?: string };
  if (typeof r.description !== "string" || !r.description.trim()) throw new Error("RESULT nema description");

  const upd: Record<string, unknown> = { description: r.description, updated_at: new Date().toISOString() };
  if (r.title) upd.title = String(r.title).slice(0, 200);
  upd.preview_url = await storeFile(slug, "preview.mp4", "previews", "preview.mp4");
  upd.thumb_a_url = await storeFile(slug, "thumb_A.png", "thumbs", "thumb_A.png");
  upd.thumb_b_url = await storeFile(slug, "thumb_B.png", "thumbs", "thumb_B.png");
  const { error } = await db.from("videos").update(upd).eq("id", job.video_id);
  if (error) throw error;
  log.line("Pregled i thumbnailovi uploadani");

  const { error: je } = await db.from("jobs").insert({
    type: "render_shorts", payload: { slug }, video_id: job.video_id, idempotency_key: `shorts:${job.video_id}:${job.id}`,
  });
  if (je && je.code !== "23505") throw je;
}
