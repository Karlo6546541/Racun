import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../db.js";
import { config } from "../config.js";
import { runClaude, parseResult } from "../claude.js";
import { listComments, postReply } from "../youtube.js";
import { notify } from "../notify.js";
import type { Job } from "../types.js";
import type { JobLog } from "../log.js";

export const CATEGORIES = ["question", "praise", "criticism", "spam", "abuse", "other"] as const;
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Provjera Claudeovih nacrta: poznat id, poznata kategorija, odgovor <= 30 riječi i bez odgovora na spam/uvrede. */
export function validateDrafts(result: unknown, ids: Set<string>) {
  const list = (result as { drafts?: unknown[] })?.drafts;
  if (!Array.isArray(list)) throw new Error("RESULT nema drafts");
  const out: { id: string; category: (typeof CATEGORIES)[number]; reply: string | null }[] = [];
  for (const d of list as { id?: string; category?: string; reply?: string }[]) {
    if (!d?.id || !ids.has(d.id) || !CATEGORIES.includes(d.category as never)) continue;
    const flagged = d.category === "spam" || d.category === "abuse";
    const reply = typeof d.reply === "string" ? d.reply.trim() : "";
    out.push({ id: d.id, category: d.category as (typeof CATEGORIES)[number], reply: !flagged && reply && reply.length <= 500 && wordCount(reply) <= 30 ? reply : null });
  }
  return out;
}

/** Dohvat novih komentara objavljenih videa, pa zadaje draft_replies. Komentari s već postojećim odgovorima se preskaču. */
export async function fetchComments(_job: Job, log: JobLog): Promise<void> {
  const { data: vids } = await db.from("videos").select("id,slug,youtube_id,publish_at")
    .not("youtube_id", "is", null).eq("is_test", false);
  const live = (vids ?? []).filter((v) => !v.publish_at || new Date(v.publish_at).getTime() <= Date.now());
  let added = 0;
  for (const v of live) {
    let items;
    try { items = await listComments(v.youtube_id); } catch (e) { log.line(`${v.slug}: ${(e as Error).message}`); continue; }
    const rows = items.filter((c) => c.replies === 0).map((c) => ({ video_id: v.id, yt_comment_id: c.id, author: c.author.slice(0, 100), text: c.text.slice(0, 2000) }));
    if (!rows.length) continue;
    const { data } = await db.from("comments").upsert(rows, { onConflict: "yt_comment_id", ignoreDuplicates: true }).select("id");
    added += data?.length ?? 0;
  }
  log.line(`Novih komentara: ${added}`);
  if (added) {
    const { data: act } = await db.from("jobs").select("id").eq("type", "draft_replies").in("status", ["queued", "running"]).limit(1);
    if (!act?.length) await db.from("jobs").insert({ type: "draft_replies", payload: {} });
  }
}

/** Claude kategorizira i predlaže odgovore. Tekst komentara je NEPOUZDAN i ide u datoteku, ne u prompt. */
export async function draftReplies(_job: Job, log: JobLog): Promise<void> {
  const { data: rows } = await db.from("comments").select("id,author,text,videos(title)").eq("status", "new").order("created_at").limit(30);
  if (!rows?.length) { log.line("Nema novih komentara."); return; }
  const dir = path.join(config.workdir, "out", "_comments");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "batch.json"), JSON.stringify(rows.map((r) => ({ id: r.id, author: r.author, text: r.text, video: (r.videos as unknown as { title: string } | null)?.title })), null, 2));
  const { data: st } = await db.from("settings").select("key,value").in("key", ["channel_name", "tone"]);
  const s = Object.fromEntries((st ?? []).map((r) => [r.key, r.value]));
  const res = parseResult(await runClaude("draft_replies", { channel: s.channel_name, tone: s.tone, file: "out/_comments/batch.json" }, (x) => log.add(x)));
  const drafts = validateDrafts(res, new Set(rows.map((r) => r.id)));
  let withReply = 0;
  for (const d of drafts) {
    await db.from("comments").update({ category: d.category, draft_reply: d.reply, status: "drafted" }).eq("id", d.id).eq("status", "new");
    if (d.reply) withReply++;
  }
  log.line(`Obrađeno ${drafts.length}/${rows.length}, s odgovorom ${withReply}`);
  if (withReply) await notify("Komentari čekaju odgovor", `${withReply} prijedloga odgovora`, "/komentari");
}

/** Slanje odobrenog odgovora (guard je već provjerio approvals). Idempotentno kao upload. */
export async function postReplyJob(job: Job, log: JobLog): Promise<void> {
  const id = String(job.payload.comment_id ?? "");
  const { data: c } = await db.from("comments").select("*").eq("id", id).single();
  if (!c) throw new Error("Komentar ne postoji");
  if (c.reply_state === "posted") { log.line("Već poslano, preskačem."); return; }
  if (c.reply_state === "posting") throw new Error("Slanje je ranije prekinuto: provjeri YouTube prije ponovnog pokušaja.");
  if (!c.draft_reply || wordCount(c.draft_reply) > 30) throw new Error("Neispravan tekst odgovora");

  const { data: lim } = await db.from("settings").select("value").eq("key", "daily_auto_reply_limit").maybeSingle();
  const limit = Number(lim?.value ?? 10);
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from("comments").select("id", { count: "exact", head: true }).eq("reply_state", "posted").gte("posted_at", since.toISOString());
  if ((count ?? 0) >= limit) throw new Error(`Dnevni limit odgovora (${limit}) je dosegnut. Povisi ga u Postavkama ili ponovi sutra.`);

  const { data: claimed } = await db.from("comments").update({ reply_state: "posting" }).eq("id", id).is("reply_state", null).select("id");
  if (!claimed?.length) throw new Error("Slanje je već preuzeto.");
  // od ovog mjesta greška ostavlja 'posting' namjerno (ishod nepoznat)
  const replyId = await postReply(c.yt_comment_id, c.draft_reply);
  await db.from("comments").update({ reply_state: "posted", status: "posted", posted_at: new Date().toISOString(), yt_reply_id: replyId }).eq("id", id);
  log.line(`Odgovor objavljen (${replyId})`);
}
