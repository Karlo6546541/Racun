import { describe, it, expect } from "vitest";
import { lastDates, summarize, type MetricRow } from "./analytics";

const vids = [
  { id: "a", slug: "a", title: "A", created_at: "2026-01-01" },
  { id: "b", slug: "b", title: "B", created_at: "2026-01-02" },
  { id: "c", slug: "c", title: "C", created_at: "2026-01-03" },
];
const row = (video_id: string, date: string, views: number, pct: number | null, subs = 0, h = 0): MetricRow =>
  ({ video_id, date, views, ctr: null, avg_view_pct: pct, subs, watch_hours: h });

describe("analitika", () => {
  it("lastDates vraća n uzastopnih datuma do uključivo zadnjeg", () => {
    expect(lastDates(new Date("2026-03-02T10:00:00Z"), 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
  });
  const dates = lastDates(new Date("2026-03-02T00:00:00Z"), 3);
  it("zbraja po videu, ponderira prosjek pregledima, sortira silazno, izostavlja videe bez podataka", () => {
    const r = summarize([row("a", "2026-03-01", 100, 40, 2, 1.5), row("a", "2026-03-02", 300, 60, 1, 2.25), row("b", "2026-03-02", 500, 50)], vids, dates);
    expect(r.map((x) => x.slug)).toEqual(["b", "a"]);
    const a = r[1];
    expect(a.views).toBe(400);
    expect(a.avg_view_pct).toBe(55); // (100*40 + 300*60) / 400
    expect(a.subs).toBe(3);
    expect(a.watch_hours).toBe(3.8);
    expect(a.daily).toEqual([0, 100, 300]);
    expect(a.ctr).toBeNull();
  });
  it("ignorira retke izvan prozora", () => {
    expect(summarize([row("a", "2025-01-01", 999, 10)], vids, dates)).toEqual([]);
  });
});
