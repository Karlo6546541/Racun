export const JOB_TYPES = ["make_week","make_script","produce_video","render_shorts","upload_video",
  "fetch_comments","draft_replies","post_reply","analyze_channel"] as const;
export type JobType = (typeof JOB_TYPES)[number];
/** Poslovi koje klijent smije zadati izravno; objave idu samo preko /api/approvals i /api/test-upload. */
export const CLIENT_JOB_TYPES: JobType[] = ["make_week","make_script","produce_video","render_shorts","fetch_comments","analyze_channel"];
export const SLUG_JOB_TYPES: JobType[] = ["make_script","produce_video","render_shorts"];
export const OFFLINE_AFTER_MS = 3 * 60 * 1000;
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
