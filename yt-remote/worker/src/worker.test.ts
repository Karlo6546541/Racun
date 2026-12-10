import { describe, it, expect } from "vitest";
import { requireApproval, type ApprovalSource } from "./guards.js";
import { nextSlots, zonedToUtc } from "./slots.js";
import { parseResult } from "./claude.js";
import { validateScript } from "./handlers/make_script.js";
import type { Job } from "./types.js";

// config.ts traži env: uvezen preko claude.ts, pa ga postavljamo prije (vitest hoist nije potreban, dotenv ne radi bez datoteke)
const job = (o: Partial<Job>): Job => ({ id: "j", type: "upload_video", payload: {}, status: "running", video_id: "v1", log: "", attempts: 1, ...o });
const src = (decision: string | null): ApprovalSource => ({ async latest() { return decision ? { decision } : null; } });

describe("guards", () => {
  it("upload bez approvals zapisa se odbija", async () => {
    await expect(requireApproval(src(null), job({}))).rejects.toThrow("ODBIJENO");
  });
  it("upload s najnovijim 'changes' se odbija", async () => {
    await expect(requireApproval(src("changes"), job({}))).rejects.toThrow("ODBIJENO");
  });
  it("upload s approved prolazi", async () => {
    await expect(requireApproval(src("approved"), job({}))).resolves.toBeUndefined();
  });
  it("upload bez video_id se odbija", async () => {
    await expect(requireApproval(src("approved"), job({ video_id: null }))).rejects.toThrow("ODBIJENO");
  });
  it("post_reply traži comment_id i approved", async () => {
    await expect(requireApproval(src("approved"), job({ type: "post_reply" }))).rejects.toThrow("ODBIJENO");
    await expect(requireApproval(src(null), job({ type: "post_reply", payload: { comment_id: "c" } }))).rejects.toThrow("ODBIJENO");
    await expect(requireApproval(src("approved"), job({ type: "post_reply", payload: { comment_id: "c" } }))).resolves.toBeUndefined();
  });
  it("ostali tipovi ne traže approval", async () => {
    await expect(requireApproval(src(null), job({ type: "make_script" }))).resolves.toBeUndefined();
  });
});

describe("slots", () => {
  it("Pon 16:00 ET u zimi = 21:00 UTC, u ljeto 20:00 UTC", () => {
    expect(new Date(zonedToUtc(2026, 1, 5, 16, 0, "America/New_York")).toISOString()).toBe("2026-01-05T21:00:00.000Z");
    expect(new Date(zonedToUtc(2026, 7, 6, 16, 0, "America/New_York")).toISOString()).toBe("2026-07-06T20:00:00.000Z");
  });
  it("vraća tri termina Pon/Sri/Pet po redu", () => {
    const s = nextSlots(new Date("2026-12-09T12:00:00Z"), ["Mon 16:00", "Wed 16:00", "Fri 16:00"], "America/New_York", 3);
    expect(s.map((d) => d.toISOString())).toEqual(["2026-12-09T21:00:00.000Z", "2026-12-11T21:00:00.000Z", "2026-12-14T21:00:00.000Z"]);
  });
  it("termin koji je već prošao se preskače", () => {
    const s = nextSlots(new Date("2026-12-09T22:00:00Z"), ["Wed 16:00"], "America/New_York", 1);
    expect(s[0].toISOString()).toBe("2026-12-16T21:00:00.000Z");
  });
});

describe("rezultat claudea", () => {
  it("uzima zadnju RESULT liniju", () => {
    expect(parseResult('foo\nRESULT: {"a":1}\nRESULT: {"a":2}\n')).toEqual({ a: 2 });
  });
  it("bez RESULT: baca", () => { expect(() => parseResult("ništa")).toThrow(); });
  it("validateScript traži facts s izvorom", () => {
    expect(() => validateScript({ hook: "h", structure: ["a"], facts: [{ claim: "c" }] })).toThrow();
    expect(validateScript({ hook: "h", structure: ["a"], facts: [{ claim: "c", source: "s" }] }).facts).toHaveLength(1);
  });
});

import { validateDrafts, wordCount } from "./handlers/comments.js";
describe("nacrti odgovora", () => {
  const ids = new Set(["a", "b", "c", "d"]);
  it("odbacuje nepoznate id-eve i kategorije", () => {
    const r = validateDrafts({ drafts: [{ id: "x", category: "praise", reply: "Thanks" }, { id: "a", category: "weird", reply: "Hi" }, { id: "b", category: "praise", reply: "Thanks!" }] }, ids);
    expect(r).toEqual([{ id: "b", category: "praise", reply: "Thanks!" }]);
  });
  it("odgovor dulji od 30 riječi postaje null, spam/uvreda nikad nema odgovor", () => {
    const long = Array(31).fill("w").join(" ");
    const r = validateDrafts({ drafts: [{ id: "a", category: "question", reply: long }, { id: "b", category: "spam", reply: "hi" }, { id: "c", category: "abuse", reply: "hi" }, { id: "d", category: "question", reply: Array(30).fill("w").join(" ") }] }, ids);
    expect(r.map((x) => x.reply === null)).toEqual([true, true, true, false]);
    expect(wordCount(long)).toBe(31);
  });
});

import { toMetricRow, validateSuggestion } from "./handlers/analyze_channel.js";
describe("analitika", () => {
  it("pretvara YouTube redak u redak metrics", () => {
    expect(toMetricRow("v", ["2026-03-01", 120, 90, 47.256, 3])).toEqual(
      { video_id: "v", date: "2026-03-01", views: 120, watch_hours: 1.5, avg_view_pct: 47.26, subs: 3, ctr: null });
  });
  it("neispravni brojevi postaju 0", () => {
    const r = toMetricRow("v", ["2026-03-01", -5, "x" as unknown as number, NaN, 1.4]);
    expect([r.views, r.watch_hours, r.avg_view_pct, r.subs]).toEqual([0, 0, 0, 1]);
  });
  it("prijedlog mora imati 10–600 znakova", () => {
    expect(() => validateSuggestion({ suggestion: "kratko" })).toThrow();
    expect(() => validateSuggestion({})).toThrow();
    expect(validateSuggestion({ suggestion: "  Make more explainers about history topics.  " })).toBe("Make more explainers about history topics.");
  });
});
