// Jednokratno: npm run auth  -> otvori ispisani link, odobri, token.json nastaje na laptopu.
import { readFile, writeFile } from "node:fs/promises";
import http from "node:http";
import { google } from "googleapis";
import { config } from "./config.js";

const secret = JSON.parse(await readFile(config.ytClientSecret, "utf8"));
const c = secret.installed ?? secret.web;
const PORT = 53682;
const oauth = new google.auth.OAuth2(c.client_id, c.client_secret, `http://127.0.0.1:${PORT}`);
const url = oauth.generateAuthUrl({
  access_type: "offline", prompt: "consent",
  scope: ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl", "https://www.googleapis.com/auth/yt-analytics.readonly"],
});
console.log("Otvori u pregledniku:\n" + url);
const server = http.createServer(async (req, res) => {
  const code = new URL(req.url ?? "", `http://127.0.0.1:${PORT}`).searchParams.get("code");
  if (!code) { res.end("čekam…"); return; }
  const { tokens } = await oauth.getToken(code);
  await writeFile(config.ytToken, JSON.stringify(tokens, null, 2), { mode: 0o600 });
  res.end("Gotovo, možeš zatvoriti ovaj prozor.");
  console.log("Spremljeno u", config.ytToken);
  server.close();
}).listen(PORT, "127.0.0.1");
