import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";
import type { ApprovalSource } from "./guards.js";

export const db = createClient(config.supabaseUrl, config.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

export const approvalSource: ApprovalSource = {
  async latest(t) {
    const q = db.from("approvals").select("decision").eq("stage", t.stage);
    const { data, error } = await ("videoId" in t ? q.eq("video_id", t.videoId) : q.eq("comment_id", t.commentId))
      .order("decided_at", { ascending: false }).limit(1);
    if (error) throw error;
    return data?.[0] ?? null;
  },
};

export async function uploadToStorage(bucket: string, remotePath: string, body: Buffer, contentType: string): Promise<string> {
  const { error } = await db.storage.from(bucket).upload(remotePath, body, { contentType, upsert: true });
  if (error) throw error;
  return `${bucket}/${remotePath}`;
}
