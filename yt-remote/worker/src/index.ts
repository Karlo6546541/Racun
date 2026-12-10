import { db, approvalSource } from "./db.js";
import { config } from "./config.js";
import { requireApproval } from "./guards.js";
import { JobLog } from "./log.js";
import { JOB_TYPES, type Job } from "./types.js";
import { makeScript } from "./handlers/make_script.js";
import { makeWeek } from "./handlers/make_week.js";
import { uploadVideo } from "./handlers/upload_video.js";
import { produceVideo } from "./handlers/produce_video.js";
import { renderShorts } from "./handlers/render_shorts.js";
import { analyzeChannel } from "./handlers/analyze_channel.js";
import { fetchComments, draftReplies, postReplyJob } from "./handlers/comments.js";

const handlers: Partial<Record<Job["type"], (j: Job, l: JobLog) => Promise<void>>> = {
  make_week: makeWeek,
  make_script: makeScript,
  produce_video: produceVideo,
  render_shorts: renderShorts,
  upload_video: uploadVideo,
  fetch_comments: fetchComments,
  draft_replies: draftReplies,
  post_reply: postReplyJob,
  analyze_channel: analyzeChannel,
};

async function heartbeat() {
  const { error } = await db.from("worker_status").upsert({ id: 1, last_seen: new Date().toISOString() });
  if (error) console.error("heartbeat:", error.message);
}

async function failStale() {
  // Job koji je ostao 'running' jer se worker prekinuo: ne vraćamo ga u red (mogao je objaviti), ručni "Pokušaj ponovno".
  await db.from("jobs").update({ status: "failed", finished_at: new Date().toISOString(), log: "Worker je prekinut usred posla.\n" }).eq("status", "running");
}

async function runJob(job: Job) {
  const log = new JobLog(job.id, job.log ? job.log + "\n--- ponovni pokušaj ---\n" : "");
  log.line(`Start ${job.type} (pokušaj ${job.attempts})`);
  let ok = false;
  try {
    if (!JOB_TYPES.includes(job.type)) throw new Error("Nepoznat tip joba");
    await requireApproval(approvalSource, job); // upload_video / post_reply
    const h = handlers[job.type];
    if (!h) throw new Error(`Tip ${job.type} još nije implementiran u ovoj fazi`);
    await h(job, log);
    ok = true;
    log.line("Gotovo");
  } catch (e) {
    log.line(`GREŠKA: ${(e as Error).message}`);
    if (job.video_id && !String((e as Error).message).startsWith("ODBIJENO")) {
      await db.from("videos").update({ status: "failed" }).eq("id", job.video_id).neq("status", "published");
    }
  }
  await log.close();
  await db.from("jobs").update({ status: ok ? "done" : "failed", finished_at: new Date().toISOString() }).eq("id", job.id);
}

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const { data, error } = await db.rpc("claim_next_job");
    if (error) { console.error("claim:", error.message); return; }
    const job = data as Job | null;
    if (job?.id) await runJob(job);
  } finally { busy = false; }
}

await failStale();
await heartbeat();
setInterval(heartbeat, 60_000);
setInterval(() => void tick(), config.pollMs);
void tick();
console.log(`Worker radi. Petlja svakih ${config.pollMs / 1000} s, WORKDIR=${config.workdir}`);
for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => { console.log("Gasim."); process.exit(0); });
