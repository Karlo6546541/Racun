import { NextResponse } from "next/server";
import { guarded, bad } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const POST = guarded<{ id: string }>(async (_req, { id }) => {
  const db = getDb();
  const { data: job } = await db.from("jobs").select("id,status,type,video_id").eq("id", id).maybeSingle();
  if (!job) return bad("job", 404);
  if (job.status !== "failed") return bad("not_failed", 409);
  if (job.type === "upload_video" && job.video_id) {
    // upload se ponavlja samo ako je zaista odobren; guard u workeru to provjerava ponovno
    const { data: v } = await db.from("videos").select("upload_state,youtube_id").eq("id", job.video_id).maybeSingle();
    if (v?.upload_state === "uploading" && !v.youtube_id) return bad("check_youtube_studio", 409);
  }
  const { error } = await db.from("jobs").update({ status: "queued", started_at: null, finished_at: null }).eq("id", id).eq("status", "failed");
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
