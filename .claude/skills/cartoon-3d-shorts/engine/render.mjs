#!/usr/bin/env node
// Render a scene spec (JSON) to a vertical MP4 with captions, SFX, music bed and optional voice-over.
//
//   node render.mjs scene.json --out out.mp4            full render (video + audio)
//   node render.mjs scene.json --stills 0,2.5,6         PNG stills only (fast look-dev)
//   node render.mjs scene.json --preview                half resolution, no motion blur, fast
//   node render.mjs scene.json --from 4 --to 8          render only part of the timeline
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(ROOT);

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const specPath = path.resolve(args.find(a => a.endsWith('.json')) || '');
if (!fs.existsSync(specPath)) { console.error('usage: node render.mjs scene.json [--out out.mp4] [--stills t1,t2] [--preview]'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const specDir = path.dirname(specPath);
const out = path.resolve(opt('out', specPath.replace(/\.json$/, '.mp4')));
const work = out.replace(/\.mp4$/, '') + '_work';
fs.mkdirSync(work, { recursive: true });

if (opt('preview', false)) { spec.width = Math.round((spec.width || 720) / 2); spec.height = Math.round((spec.height || 1280) / 2); spec.motionBlur = false; spec.post = Object.assign({}, spec.post, { dof: false }); }

// Voice-over: derive caption timings from the audio when the spec has text but no word timings
const audio = spec.audio || {};
if (audio.voice) audio.voice = path.resolve(specDir, audio.voice);
if (audio.music && audio.music !== 'auto' && audio.music !== 'none') audio.music = path.resolve(specDir, audio.music);
if (audio.voice && spec.captions && spec.captions.text && !spec.captions.words) {
  const r = spawnSync('python3', [path.join(SKILL, 'scripts', 'align.py'), audio.voice, '--text', spec.captions.text], { encoding: 'utf8' });
  if (r.status === 0) { spec.captions.words = JSON.parse(r.stdout); console.log(`captions: ${spec.captions.words.length} chunks aligned to voice`); }
  else console.warn('align.py failed, using estimated timings:', r.stderr);
}
if (audio.voice && !spec.duration) {
  const d = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', audio.voice], { encoding: 'utf8' });
  spec.duration = parseFloat(d.stdout) + 0.4;
}

// --- static server for the runtime (ES modules need http, not file://)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/runtime/index.html`;

let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const W = spec.width || 720, H = spec.height || 1280;
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => { console.error('[page error]', e.message); });
await page.goto(url);
await page.waitForFunction(() => window.__loaded === true, null, { timeout: 60000 });
const info = await page.evaluate(s => window.setup(s), spec);
fs.writeFileSync(path.join(work, 'events.json'), JSON.stringify(info.events, null, 1));
fs.writeFileSync(path.join(work, 'captions.json'), JSON.stringify(info.captions, null, 1));
const fps = spec.fps || 30;
console.log(`scene ready: ${info.duration.toFixed(2)}s, ${info.frames} frames @ ${W}x${H}`);

const toBuf = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');

// --- stills mode
const stills = opt('stills', null);
if (stills) {
  for (const ts of String(stills).split(',').map(Number)) {
    const f = Math.round(ts * fps);
    const file = path.join(work, `still_${ts.toFixed(2)}.jpg`);
    fs.writeFileSync(file, toBuf(await page.evaluate(i => window.renderFrame(i), f)));
    console.log('still', file);
  }
  await browser.close(); server.close(); process.exit(0);
}

// --- full render: pipe JPEG frames into ffmpeg
let f0 = opt('from-frame', null) != null ? parseInt(opt('from-frame')) : Math.round(parseFloat(opt('from', 0)) * fps);
let f1 = opt('to-frame', null) != null ? parseInt(opt('to-frame')) : Math.min(info.frames, Math.round(parseFloat(opt('to', info.duration)) * fps));
const silent = path.join(work, opt('part', null) != null ? `part_${opt('part')}.mp4` : 'video_silent.mp4');
const workers = parseInt(opt('workers', Math.min(4, (await import('node:os')).cpus().length)));
if (workers > 1 && opt('part', null) == null) {
  // parallel: one headless browser per chunk, then lossless concat
  await browser.close(); server.close();
  const n = f1 - f0, per = Math.ceil(n / workers), t0p = Date.now();
  const resolvedSpec = path.join(work, 'resolved_spec.json');
  fs.writeFileSync(resolvedSpec, JSON.stringify(spec));
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const a = f0 + w * per, b = Math.min(f1, a + per);
    if (a >= b) break;
    jobs.push(new Promise(res => {
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), resolvedSpec, '--out', out, '--from-frame', String(a), '--to-frame', String(b), '--part', String(w)], { stdio: ['ignore', 'ignore', 'inherit'] });
      c.on('close', code => res({ w, code }));
    }));
  }
  const results = await Promise.all(jobs);
  if (results.some(r => r.code !== 0)) { console.error('a worker failed', results); process.exit(1); }
  const list = path.join(work, 'parts.txt');
  fs.writeFileSync(list, results.map(r => `file '${path.join(work, `part_${r.w}.mp4`)}'`).join('\n'));
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent], { stdio: 'inherit' });
  console.log(`video rendered by ${results.length} workers in ${Math.round((Date.now() - t0p) / 1000)}s`);
} else {
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let i = f0; i < f1; i++) {
  const buf = toBuf(await page.evaluate(n => window.renderFrame(n), i));
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if ((i - f0) % 30 === 0) {
    const done = i - f0 + 1, el = (Date.now() - t0) / 1000;
    process.stdout.write(`\rframe ${i}/${f1}  ${(done / el).toFixed(2)} fps  eta ${Math.round((f1 - i) / (done / el))}s   `);
  }
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close(); server.close();
console.log(`\nvideo rendered in ${Math.round((Date.now() - t0) / 1000)}s`);
if (opt('part', null) != null) process.exit(0);
}

// --- audio: SFX cues + music bed + voice, mastered to -14 LUFS
if (audio.enabled === false) { fs.copyFileSync(silent, out); console.log('done (no audio):', out); process.exit(0); }
const dur = (f1 - f0) / fps;
const mixArgs = [path.join(SKILL, 'scripts', 'mix.py'), '--events', path.join(work, 'events.json'), '--duration', String(dur), '--offset', String(f0 / fps), '--out', path.join(work, 'mix.wav')];
if (audio.voice) mixArgs.push('--voice', audio.voice);
if (audio.music) mixArgs.push('--music', audio.music);
if (audio.musicMood) mixArgs.push('--mood', audio.musicMood);
if (audio.bpm) mixArgs.push('--bpm', String(audio.bpm));
const mx = spawnSync('python3', mixArgs, { stdio: 'inherit' });
if (mx.status !== 0) { console.error('audio mix failed; writing silent video'); fs.copyFileSync(silent, out); process.exit(1); }
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', path.join(work, 'mix.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log('done:', out);
