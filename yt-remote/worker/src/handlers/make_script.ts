import { readFile } from "node:fs/promises";
import path from "node:path";
import { db, uploadToStorage } from "../db.js";
import { runClaude, parseResult } from "../claude.js";
import { config } from "../config.js";
import { notify } from "../notify.js";
import { SLUG_RE, type Job } from "../types.js";
import type { JobLog } from "../log.js";

interface Result { title?: string; pillar?: string; hook: string; structure: string[]; facts: { claim: string; source: string }[]; description?: string }

export function validateScript(r: unknown): Result {
  const x = r as Result;
  if (!x || typeof x.hook !== "string" || !Array.isArray(x.structure) || !Array.isArray(x.facts)) throw new Error("RESULT nema hook/structure/facts");
  if (!x.facts.every((f) => f && typeof f.claim === "string" && typeof f.source === "string")) throw new Error("FACTS: svaka stavka treba claim i source");
  return { ...x, structure: x.structure.map(String), facts: x.facts.map((f) => ({ claim: f.claim, source: f.source })) };
}

export async function makeScript(job: Job, log: JobLog): Promise<void> {
  const slug = String(job.payload.slug ?? "");
  if (!SLUG_RE.test(slug) || !job.video_id) throw new Error("Neispravan slug");
  await db.from("videos").update({ status: "scripting" }).eq("id", job.video_id);
  const out = await runClaude("make_script", { slug, topic: job.payload.topic, note: job.payload.note }, (s) => log.add(s));
  const r = validateScript(parseResult(out));

  const update: Record<string, unknown> = {
    status: "awaiting_a", hook: r.hook, structure: r.structure, facts: r.facts, change_note: null, updated_at: new Date().toISOString(),
  };
  if (r.title) update.title = r.title.slice(0, 200);
  if (r.pillar) update.pillar = r.pillar.slice(0, 60);
  if (r.description) update.description = r.description;

  // Opcionalno: arhiviraj scenarij i FACTS u Storage ako ih je Claude zapisao.
  for (const [file, col, type] of [["script.md", "script_url", "text/markdown"], ["facts.json", "facts_url", "application/json"]] as const) {
    try {
      const buf = await readFile(path.join(config.workdir, "out", slug, file));
      update[col] = await uploadToStorage("previews", `${slug}/${file}`, buf, type);
    } catch { log.line(`(${file} nije pronađen, preskačem arhivu)`); }
  }
  const { error } = await db.from("videos").update(update).eq("id", job.video_id);
  if (error) throw error;
  await notify("Scenarij čeka odobrenje", String(update.title ?? slug));
}
