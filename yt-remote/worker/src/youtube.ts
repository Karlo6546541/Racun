import { readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { google } from "googleapis";
import { config } from "./config.js";

async function ytAuth() {
  const secret = JSON.parse(await readFile(config.ytClientSecret, "utf8"));
  const c = secret.installed ?? secret.web;
  const oauth = new google.auth.OAuth2(c.client_id, c.client_secret);
  oauth.setCredentials(JSON.parse(await readFile(config.ytToken, "utf8")));
  return oauth;
}
export async function ytClient() { return google.youtube({ version: "v3", auth: await ytAuth() }); }

export type AnalyticsRow = [day: string, views: number, minutes: number, avgViewPct: number, subs: number];
/** Dnevne metrike jednog videa (YouTube Analytics API). */
export async function videoDailyReport(videoId: string, startDate: string, endDate: string): Promise<AnalyticsRow[]> {
  const yta = google.youtubeAnalytics({ version: "v2", auth: await ytAuth() });
  const res = await yta.reports.query({
    ids: "channel==MINE", startDate, endDate, dimensions: "day", sort: "day",
    metrics: "views,estimatedMinutesWatched,averageViewPercentage,subscribersGained", filters: `video==${videoId}`,
  });
  return (res.data.rows ?? []) as AnalyticsRow[];
}

export async function insertVideo(opts: { file: string; title: string; description: string; privacy: "private" | "public"; publishAt?: string }): Promise<string> {
  const yt = await ytClient();
  const res = await yt.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: { title: opts.title.slice(0, 100), description: opts.description.slice(0, 5000) },
      status: { privacyStatus: opts.privacy, ...(opts.publishAt ? { publishAt: opts.publishAt } : {}), selfDeclaredMadeForKids: false },
    },
    media: { body: createReadStream(opts.file) },
  });
  const id = res.data.id;
  if (!id) throw new Error("YouTube nije vratio id videa");
  return id;
}

export async function setThumbnail(videoId: string, file: string): Promise<void> {
  const yt = await ytClient();
  await yt.thumbnails.set({ videoId, media: { body: createReadStream(file) } });
}

export interface YtComment { id: string; author: string; text: string; replies: number }

/** Zadnjih do 50 top-level komentara videa. */
export async function listComments(videoId: string): Promise<YtComment[]> {
  const yt = await ytClient();
  const res = await yt.commentThreads.list({ part: ["snippet"], videoId, maxResults: 50, order: "time", textFormat: "plainText" });
  return (res.data.items ?? []).flatMap((t) => {
    const c = t.snippet?.topLevelComment;
    if (!c?.id || !c.snippet?.textDisplay) return [];
    return [{ id: c.id, author: c.snippet.authorDisplayName ?? "?", text: c.snippet.textDisplay, replies: t.snippet?.totalReplyCount ?? 0 }];
  });
}

export async function postReply(parentId: string, text: string): Promise<string> {
  const yt = await ytClient();
  const res = await yt.comments.insert({ part: ["snippet"], requestBody: { snippet: { parentId, textOriginal: text } } });
  if (!res.data.id) throw new Error("YouTube nije vratio id odgovora");
  return res.data.id;
}
