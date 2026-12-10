import { describe, it, expect } from "vitest";
import { validateSetting } from "./settings";
import { validReply, countWords } from "./words";

describe("postavke", () => {
  it("prihvaća ispravne i odbija neispravne vrijednosti", () => {
    expect(validateSetting("schedule", ["Mon 16:00", "Fri 9:30"])).toBeTruthy();
    expect(validateSetting("schedule", ["Monday 16:00"])).toBeUndefined();
    expect(validateSetting("schedule", [])).toBeUndefined();
    expect(validateSetting("timezone", "America/New_York")).toBe("America/New_York");
    expect(validateSetting("timezone", "Nema/Zone")).toBeUndefined();
    expect(validateSetting("daily_auto_reply_limit", 10)).toBe(10);
    expect(validateSetting("daily_auto_reply_limit", -1)).toBeUndefined();
    expect(validateSetting("daily_auto_reply_limit", "10")).toBeUndefined();
    expect(validateSetting("nepoznat_kljuc", "x")).toBeUndefined();
  });
});
describe("odgovori", () => {
  it("najviše 30 riječi i nije prazan", () => {
    expect(validReply(Array(30).fill("a").join(" "))).toBe(true);
    expect(validReply(Array(31).fill("a").join(" "))).toBe(false);
    expect(validReply("   ")).toBe(false);
    expect(countWords(" a  b\nc ")).toBe(3);
  });
});
