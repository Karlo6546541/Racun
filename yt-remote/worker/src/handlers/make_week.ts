import { db } from "../db.js";
import { runClaude, parseResult } from "../claude.js";
import { nextSlots } from "../slots.js";
import type { Job } from "../types.js";
import type { JobLog } from "../log.js";

const slugify = (t: string) => t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "video";

/**
 * 1) Ako je odobrenih ideja < 3, Claude predloži nove (status 'new', čekaju tvoje odobrenje).
 * 2) Za do 3 odobrene ideje bez videa stvori video + job make_script (idempotentno po idea_id).
 */
export async function makeWeek(_job: Job, log: JobLog): Promise<void> {
  const { data: used } = await db.from("videos").select("idea_id").not("idea_id", "is", null);
  const usedIds = new Set((used ?? []).map((v) => v.idea_id as string));
  const { data: appr } = await db.from("ideas").select("*").eq("status", "approved").order("score", { ascending: false });
  const ready = (appr ?? []).filter((i) => !usedIds.has(i.id)).slice(0, 3);

  if (ready.length < 3) {
    const { data: s } = await db.from("settings").select("key,value").in("key", ["channel_name", "tone"]);
    const st = Object.fromEntries((s ?? []).map((r) => [r.key, r.value]));
    const { data: existing } = await db.from("ideas").select("title").limit(100);
    log.line(`Odobrenih ideja: ${ready.length}/3, tražim prijedloge`);
    const res = parseResult(await runClaude("make_week",
      { channel: st.channel_name, tone: st.tone, count: 6, existing: (existing ?? []).map((e) => e.title).join(" | ").slice(0, 900) }, (x) => log.add(x))) as { ideas?: { title: string; pillar?: string; score?: number }[] };
    const rows = (res.ideas ?? []).filter((i) => typeof i.title === "string" && i.title.trim()).slice(0, 10)
      .map((i) => ({ title: i.title.trim().slice(0, 200), pillar: i.pillar?.slice(0, 60) ?? null, score: Math.max(0, Math.min(100, Math.round(Number(i.score ?? 50)))) }));
    if (rows.length) await db.from("ideas").insert(rows);
    log.line(`Dodano ${rows.length} novih ideja (čekaju odobrenje)`);
  }
  if (!ready.length) { log.line("Nema odobrenih ideja za videe. Odobri ideje i ponovi."); return; }

  const { data: cfg } = await db.from("settings").select("key,value").in("key", ["schedule", "timezone"]);
  const c = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));
  const slots = nextSlots(new Date(), c.schedule ?? ["Mon 16:00", "Wed 16:00", "Fri 16:00"], c.timezone ?? "America/New_York", ready.length);

  for (const [n, idea] of ready.entries()) {
    const slug = `${slugify(idea.title)}-${String(idea.id).slice(0, 6)}`;
    const { data: v, error } = await db.from("videos").insert({
      slug, title: idea.title, pillar: idea.pillar, status: "scripting", idea_id: idea.id, publish_at: slots[n]?.toISOString() ?? null,
    }).select("id").single();
    if (error) { if (error.code === "23505") { log.line(`Preskačem ${slug}: već postoji`); continue; } throw error; }
    const { error: je } = await db.from("jobs").insert({
      type: "make_script", payload: { slug, topic: idea.title }, video_id: v.id, idempotency_key: `script:${v.id}`,
    });
    if (je && je.code !== "23505") throw je;
    log.line(`Video ${slug} → scenarij zadan, termin ${slots[n]?.toISOString()}`);
  }
}
