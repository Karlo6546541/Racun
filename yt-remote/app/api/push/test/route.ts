import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { sendPushToAll } from "@/lib/push";

export const POST = guarded(async () => NextResponse.json({ sent: await sendPushToAll("YT Daljinski", "Probna obavijest radi.", "/postavke") }));
