export const MAX_REPLY_WORDS = 30;
export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const validReply = (s: string) => { const t = s.trim(); return t.length > 0 && t.length <= 500 && countWords(t) <= MAX_REPLY_WORDS; };
