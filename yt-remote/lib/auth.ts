import { createHash, timingSafeEqual } from "node:crypto";
import { getDb } from "./supabase-server";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export interface FailureStore {
  count(ipHash: string, sinceMs: number): Promise<number>;
  add(ipHash: string): Promise<void>;
}

/** Usporedba konstantnog vremena: hash obje strane pa timingSafeEqual (ne curi ni duljina). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function hashIp(ip: string): string {
  return createHash("sha256").update("ytr:" + ip).digest("hex").slice(0, 32);
}

export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  return (xf?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}

const mem = new Map<string, number[]>();
export const memoryStore: FailureStore = {
  async count(ip, since) {
    const arr = (mem.get(ip) ?? []).filter((t) => t > since);
    mem.set(ip, arr);
    return arr.length;
  },
  async add(ip) { mem.set(ip, [...(mem.get(ip) ?? []), Date.now()]); },
};

const dbStore: FailureStore = {
  async count(ip, since) {
    const { count } = await getDb().from("auth_failures").select("id", { count: "exact", head: true })
      .eq("ip_hash", ip).gt("at", new Date(since).toISOString());
    return count ?? 0;
  },
  async add(ip) { await getDb().from("auth_failures").insert({ ip_hash: ip }); },
};

function defaultStore(): FailureStore {
  return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? dbStore : memoryStore;
}

export type AuthResult = { ok: true } | { ok: false; status: 401 | 429 };

/**
 * Provjera ključa (samo poslužitelj). Blokirani IP dobiva 429 čak i s ispravnim
 * ključem, inače bi napadač mogao nastaviti pogađati.
 */
export async function checkKey(req: Request, store: FailureStore = defaultStore(), appKey = process.env.APP_KEY): Promise<AuthResult> {
  // Loše konfiguriran poslužitelj (kratak/nepostojeći ključ) odbija sve.
  if (!appKey || appKey.length < 32) return { ok: false, status: 401 };
  const ip = hashIp(clientIp(req));
  try {
    if ((await store.count(ip, Date.now() - WINDOW_MS)) >= MAX_FAILURES) return { ok: false, status: 429 };
  } catch { return { ok: false, status: 401 }; } // ne radi: zatvoreno (fail closed)
  const given = req.headers.get("x-app-key") ?? "";
  if (!given || !safeEqual(given, appKey)) {
    try { await store.add(ip); } catch { /* ignore */ }
    return { ok: false, status: 401 };
  }
  return { ok: true };
}

/** Za API rute: vrati Response ako je pristup odbijen, inače null. */
export async function requireKey(req: Request): Promise<Response | null> {
  const r = await checkKey(req);
  if (r.ok) return null;
  return new Response(null, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
