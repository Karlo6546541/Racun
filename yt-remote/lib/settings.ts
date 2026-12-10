const SLOT_RE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([01]?\d|2[0-3]):[0-5]\d$/;
const validTz = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };

/** Validacija postavki (isto pravilo za API i testove). */
export function validateSetting(key: string, v: unknown): unknown | undefined {
  switch (key) {
    case "channel_name": return typeof v === "string" && v.trim() && v.length <= 100 ? v.trim() : undefined;
    case "tone": return typeof v === "string" && v.trim() && v.length <= 300 ? v.trim() : undefined;
    case "daily_auto_reply_limit": return Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100 ? v : undefined;
    case "schedule": return Array.isArray(v) && v.length > 0 && v.length <= 14 && v.every((x) => typeof x === "string" && SLOT_RE.test(x)) ? v : undefined;
    case "timezone": return typeof v === "string" && validTz(v) ? v : undefined;
  }
  return undefined;
}

