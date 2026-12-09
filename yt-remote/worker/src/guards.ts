import type { Job } from "./types.js";

export interface ApprovalSource {
  /** Najnovije odobrenje (po decided_at) za video+stage ili komentar; null ako ga nema. */
  latest(target: { videoId: string; stage: "B" } | { commentId: string; stage: "reply" }): Promise<{ decision: string } | null>;
}

/**
 * upload_video i post_reply se izvršavaju samo uz approvals zapis 'approved'
 * (i to najnoviji: kasnije "changes" poništava raniji approved). Inače baca grešku.
 */
export async function requireApproval(src: ApprovalSource, job: Job): Promise<void> {
  if (job.type === "upload_video") {
    if (!job.video_id) throw new Error("ODBIJENO: upload_video bez video_id");
    const a = await src.latest({ videoId: job.video_id, stage: "B" });
    if (a?.decision !== "approved") throw new Error("ODBIJENO: nema odobrenja B (approved) za ovaj video");
  } else if (job.type === "post_reply") {
    const commentId = typeof job.payload.comment_id === "string" ? job.payload.comment_id : "";
    if (!commentId) throw new Error("ODBIJENO: post_reply bez comment_id");
    const a = await src.latest({ commentId, stage: "reply" });
    if (a?.decision !== "approved") throw new Error("ODBIJENO: nema odobrenja za ovaj komentar");
  }
}
