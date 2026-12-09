import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const { data, error } = await getDb().from("videos").select("slug,title,status,publish_at,pillar")
    .in("status", ["awaiting_a", "awaiting_b"]).order("created_at", { ascending: true });
  if (error) throw error;
  return NextResponse.json({ videos: data });
});
