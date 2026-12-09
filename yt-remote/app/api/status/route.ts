import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const db = getDb();
  const [v, j] = await Promise.all([
    db.from("videos").select("id,slug,title,status,publish_at,youtube_id,upload_state,is_test").order("created_at", { ascending: false }).limit(30),
    db.from("jobs").select("id,type,status,video_id,payload,log,attempts,created_at,started_at,finished_at").order("created_at", { ascending: false }).limit(80),
  ]);
  if (v.error) throw v.error;
  if (j.error) throw j.error;
  return NextResponse.json({ videos: v.data, jobs: j.data });
});
