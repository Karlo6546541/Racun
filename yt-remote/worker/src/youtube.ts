import { readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { google } from "googleapis";
import { config } from "./config.js";

export async function ytClient() {
  const secret = JSON.parse(await readFile(config.ytClientSecret, "utf8"));
  const c = secret.installed ?? secret.web;
  const oauth = new google.auth.OAuth2(c.client_id, c.client_secret);
  oauth.setCredentials(JSON.parse(await readFile(config.ytToken, "utf8")));
  return google.youtube({ version: "v3", auth: oauth });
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
