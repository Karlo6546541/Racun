import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { lastDates, summarize } from "@/lib/analytics";

const DAYS = 28;
export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const db = getDb();
  const dates = lastDates(new Date(), DAYS);
  const [m, v, s] = await Promise.all([
    db.from("metrics").select("video_id,date,views,ctr,avg_view_pct,subs,watch_hours").gte("date", dates[0]).lte("date", dates[DAYS - 1]),
    db.from("videos").select("id,slug,title,created_at").not("youtube_id", "is", null).eq("is_test", false),
    db.from("settings").select("value").eq("key", "weekly_suggestion").maybeSingle(),
  ]);
  if (m.error) throw m.error;
  if (v.error) throw v.error;
  return NextResponse.json({ dates, videos: summarize(m.data ?? [], v.data ?? [], dates), suggestion: s.data?.value ?? null });
});
