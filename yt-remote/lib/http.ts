import { NextResponse } from "next/server";
import { requireKey } from "./auth";

type Ctx<P> = { params: Promise<P> };
/** Omotač: ključ se provjerava PRIJE svega ostalog, greške ne otkrivaju detalje. */
export function guarded<P = Record<string, never>>(fn: (req: Request, params: P) => Promise<Response>) {
  return async (req: Request, ctx: Ctx<P>) => {
    const denied = await requireKey(req);
    if (denied) return denied;
    try { return await fn(req, await ctx.params); }
    catch (e) { console.error(e); return NextResponse.json({ error: "server" }, { status: 500 }); }
  };
}
export const bad = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });
export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { return {} as T; }
}
