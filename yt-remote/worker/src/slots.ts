const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function offsetMs(utcMs: number, tz: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(utcMs / 1000) * 1000;
}
/** Lokalno vrijeme u zoni -> UTC ms (rješava DST dvostrukom korekcijom). */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string): number {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess - offsetMs(guess, tz);
  t = guess - offsetMs(t, tz);
  return t;
}
/** Idućih `count` termina iz ["Mon 16:00", ...] u zoni tz, strogo nakon `from`. */
export function nextSlots(from: Date, slots: string[], tz: string, count: number): Date[] {
  const parsed = slots.map((s) => {
    const m = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2}):(\d{2})$/.exec(s.trim());
    if (!m) throw new Error(`Neispravan termin: ${s}`);
    return { dow: DAYS.indexOf(m[1]), h: +m[2], mi: +m[3] };
  });
  const out: Date[] = [];
  const startLocal = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(from);
  const [y, mo, d] = startLocal.split("-").map(Number);
  for (let i = 0; i < 60 && out.length < count; i++) {
    const day = new Date(Date.UTC(y, mo - 1, d + i));
    const cands = parsed.filter((p) => p.dow === day.getUTCDay())
      .map((p) => new Date(zonedToUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), p.h, p.mi, tz)))
      .filter((t) => t.getTime() > from.getTime()).sort((a, b) => +a - +b);
    out.push(...cands);
  }
  return out.slice(0, count);
}
