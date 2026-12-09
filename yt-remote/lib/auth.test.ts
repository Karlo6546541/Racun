import { describe, it, expect } from "vitest";
import { checkKey, safeEqual, MAX_FAILURES, type FailureStore } from "./auth";

const KEY = "k".repeat(40);
function store(): FailureStore {
  const m = new Map<string, number>();
  return { async count(ip) { return m.get(ip) ?? 0; }, async add(ip) { m.set(ip, (m.get(ip) ?? 0) + 1); } };
}
const req = (key?: string, ip = "1.2.3.4") =>
  new Request("http://x/api/ping", { headers: { ...(key ? { "x-app-key": key } : {}), "x-forwarded-for": ip } });

describe("checkKey", () => {
  it("ispravan ključ prolazi", async () => {
    expect(await checkKey(req(KEY), store(), KEY)).toEqual({ ok: true });
  });
  it("bez ključa i s krivim ključem: 401", async () => {
    const s = store();
    expect(await checkKey(req(), s, KEY)).toEqual({ ok: false, status: 401 });
    expect(await checkKey(req("x".repeat(40)), s, KEY)).toEqual({ ok: false, status: 401 });
  });
  it("nakon 5 neuspjeha: 429, čak i s ispravnim ključem", async () => {
    const s = store();
    for (let i = 0; i < MAX_FAILURES; i++) await checkKey(req("bad"), s, KEY);
    expect(await checkKey(req("bad"), s, KEY)).toEqual({ ok: false, status: 429 });
    expect(await checkKey(req(KEY), s, KEY)).toEqual({ ok: false, status: 429 });
  });
  it("drugi IP nije blokiran", async () => {
    const s = store();
    for (let i = 0; i < MAX_FAILURES; i++) await checkKey(req("bad", "9.9.9.9"), s, KEY);
    expect(await checkKey(req(KEY, "5.5.5.5"), s, KEY)).toEqual({ ok: true });
  });
  it("APP_KEY kraći od 32 znaka odbija sve", async () => {
    expect(await checkKey(req("short"), store(), "short")).toEqual({ ok: false, status: 401 });
    expect(await checkKey(req("x"), store(), undefined)).toEqual({ ok: false, status: 401 });
  });
  it("greška pohrane = zatvoreno", async () => {
    const broken: FailureStore = { async count() { throw new Error("db"); }, async add() {} };
    expect(await checkKey(req(KEY), broken, KEY)).toEqual({ ok: false, status: 401 });
  });
});
describe("safeEqual", () => {
  it("radi s različitim duljinama", () => {
    expect(safeEqual("a", "aa")).toBe(false);
    expect(safeEqual("abc", "abc")).toBe(true);
  });
});
