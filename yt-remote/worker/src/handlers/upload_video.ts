import { spawn } from "node:child_process";
import { mkdtemp, access } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { db } from "../db.js";
import { config } from "../config.js";
import { insertVideo, setThumbnail } from "../youtube.js";
import { SLUG_RE, type Job } from "../types.js";
import type { JobLog } from "../log.js";

function ffmpeg5s(out: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(config.ffmpeg, ["-y", "-f", "lavfi", "-i", "color=c=black:s=1280x720:d=5:r=30", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo",
      "-t", "5", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", out], { stdio: "ignore" });
    p.on("error", reject);
    p.on("close", (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg kod ${c}`))));
  });
}
const exists = (f: string) => access(f).then(() => true, () => false);

/**
 * Pozivati TEK nakon requireApproval(). Idempotentno:
 *  - youtube_id već postoji -> ništa
 *  - upload_state='uploading' bez youtube_id -> prekinuto usred uploada, ručna provjera (nikad slijepi ponovni upload)
 *  - upload_state se atomarno postavlja prije poziva YouTubea
 */
export async function uploadVideo(job: Job, log: JobLog): Promise<void> {
  const slug = String(job.payload.slug ?? "");
  if (!SLUG_RE.test(slug) || !job.video_id) throw new Error("Neispravan slug");
  const { data: v } = await db.from("videos").select("*").eq("id", job.video_id).single();
  if (!v || v.slug !== slug) throw new Error("Video ne odgovara jobu");
  if (v.youtube_id) { log.line(`Već objavljeno (${v.youtube_id}), preskačem.`); return; }
  if (v.upload_state === "uploading") throw new Error("Upload je ranije prekinut: provjeri YouTube Studio prije ponovnog pokušaja.");

  const isTest = v.is_test === true;
  const dir = isTest ? await mkdtemp(path.join(os.tmpdir(), "ytr-")) : path.join(config.workdir, "out", slug);
  const file = path.join(dir, isTest ? "test.mp4" : "final.mp4");
  if (isTest) { log.line("Generiram 5 s testni video (ffmpeg)"); await ffmpeg5s(file); }
  else if (!(await exists(file))) throw new Error(`Nema datoteke ${file}`);

  // Atomarno preuzimanje: samo jedan izvršitelj prelazi null -> uploading.
  const { data: claimed } = await db.from("videos").update({ upload_state: "uploading" })
    .eq("id", v.id).is("upload_state", null).select("id");
  if (!claimed?.length) throw new Error("Upload već preuzet (upload_state nije prazan).");

  const future = v.publish_at && new Date(v.publish_at).getTime() > Date.now() + 5 * 60_000;
  log.line(isTest ? "Upload (PRIVATNO, test)" : future ? `Upload kao privatno uz zakazano objavljivanje ${v.publish_at}` : "Upload (javno)");
  // Greška od ovog mjesta nadalje ostavlja upload_state='uploading' namjerno (ishod nepoznat).
  const id = await insertVideo({
    file, title: v.title, description: v.description ?? "",
    privacy: isTest ? "private" : future ? "private" : "public",
    publishAt: !isTest && future ? new Date(v.publish_at).toISOString() : undefined,
  });
  await db.from("videos").update({ youtube_id: id, upload_state: "done", status: isTest ? v.status : future ? "scheduled" : "published" }).eq("id", v.id);
  log.line(`YouTube id: ${id}`);

  if (!isTest) {
    const thumb = path.join(dir, `thumb_${v.thumb_choice ?? "A"}.png`);
    if (await exists(thumb)) { try { await setThumbnail(id, thumb); log.line("Thumbnail postavljen"); } catch (e) { log.line(`Thumbnail nije postavljen: ${(e as Error).message}`); } }
  }
}
