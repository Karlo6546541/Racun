export const JOB_TYPES = ["make_week","make_script","produce_video","render_shorts","upload_video",
  "fetch_comments","draft_replies","post_reply","analyze_channel"] as const;
export type JobType = (typeof JOB_TYPES)[number];
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;

export interface Job {
  id: string; type: JobType; payload: Record<string, unknown>; status: string;
  video_id: string | null; log: string; attempts: number;
}
