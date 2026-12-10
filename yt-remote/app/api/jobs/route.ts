import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { enqueue } from "@/lib/jobs";
import { CLIENT_JOB_TYPES, SLUG_JOB_TYPES, SLUG_RE, type JobType } from "@/lib/constants";
import { getDb } from "@/lib/supabase-server";

export const POST = guarded(async (req) => {
  const b = await body<{ type?: string; slug?: string; topic?: string }>(req);
  const type = b.type as JobType;
  if (!CLIENT_JOB_TYPES.includes(type)) return bad("type");
  const payload: Record<string, unknown> = {};
  let videoId: string | null = null;
  if (b.slug !== undefined) {
    if (!SLUG_RE.test(b.slug)) return bad("slug");
    const { data } = await getDb().from("videos").select("id").eq("slug", b.slug).maybeSingle();
    if (!data) return bad("video", 404);
    videoId = data.id; payload.slug = b.slug;
  }
  if (b.topic) payload.topic = String(b.topic).slice(0, 200);
  if (SLUG_JOB_TYPES.includes(type) && !videoId) return bad("slug");
  // make_week, fetch_comments i analyze_channel: najviše jedan aktivan posao odjednom
  if (type === "make_week" || type === "fetch_comments" || type === "analyze_channel") {
    const { data: act } = await getDb().from("jobs").select("id").eq("type", type).in("status", ["queued","running"]).limit(1);
    if (act?.length) return NextResponse.json({ id: act[0].id, existing: true });
  }
  return NextResponse.json(await enqueue(type, payload, videoId));
});
