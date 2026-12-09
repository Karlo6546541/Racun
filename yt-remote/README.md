# YT Daljinski

Mobilna PWA za upravljanje YouTube kanalom. Aplikacija **ne generira videe**: zadaje poslove,
prikazuje stanje i prima tvoja odobrenja. Videe radi **worker** na tvom laptopu (`claude -p`).

```
mobitel (PWA) ──► Vercel (Next.js API, provjera ključa) ──► Supabase (Postgres + Storage)
                                                               ▲
laptop: worker (30 s petlja, `claude -p`, YouTube OAuth) ──────┘
```

Faza 1 (ovo): pristup ključem, tablice, ekrani Ideje / Odobrenje A / Odobrenje B / Status,
worker za `make_week`, `make_script` i probni privatni upload od 5 s.
Faza 2: Komentari, Kalendar, push, `produce_video`/`render_shorts`. Faza 3: Analitika.

## 1. Supabase

1. Napravi projekt na supabase.com.
2. SQL Editor: izvrši redom sve datoteke iz `supabase/migrations/` (`0001` … `0006`),
   ili `supabase link` + `supabase db push`.
3. Settings → API: zapiši **Project URL** i **service_role** ključ (tajan!).
4. Storage: provjeri da postoje privatni bucketi `previews` i `thumbs` (stvara ih `0006`).

Sve tablice imaju uključen RLS bez policyja: anon ključ ne vidi ništa, a ni ne koristi se.

## 2. APP_KEY

```bash
openssl rand -base64 36 | tr '+/' '-_' | tr -d '='   # 48 znakova, URL-safe
```
Najmanje 32 znaka; kraći ključ poslužitelj odbija kao neispravnu konfiguraciju.

## 3. Vercel

1. Import repo → **Root Directory: `yt-remote`**, Framework: Next.js.
2. Environment Variables (Production): `APP_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
   Nikad `NEXT_PUBLIC_*` za tajne.
3. Deploy, pa jednom otvori na mobitelu: `https://<domena>/?key=<APP_KEY>`.
   Ključ se sprema u uređaj i briše iz adrese. Zatim "Dodaj na početni zaslon".

Bez ispravnog ključa stranica je prazna, a API vraća 401. Nakon 5 krivih pokušaja u 15 min
IP dobiva 429 (i s ispravnim ključem, da napadač ne može nastaviti pogađati).
Ako ključ procuri: promijeni `APP_KEY` u Vercelu, redeploy i otvori novu poveznicu.

## 4. Worker na laptopu

Potrebno: Node 20+, `claude` CLI (prijavljen), `ffmpeg`, mapa `~/moj-video` (tvoj projekt s CLAUDE.md).

```bash
cd yt-remote/worker
npm install
cp .env.example .env     # upiši SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY
```
**YouTube OAuth** (ostaje na laptopu):
1. Google Cloud Console → novi projekt → uključi *YouTube Data API v3* → OAuth consent screen →
   Credentials → *OAuth client ID* tipa **Desktop app** → preuzmi JSON kao `worker/client_secret.json`.
2. `npm run auth` → otvori ispisani link, odobri → nastaje `worker/token.json`.
   (Ako je consent screen u "Testing", dodaj sebe kao test korisnika.)

Pokretanje: `npm start`. U aplikaciji nestaje banner "laptop offline" unutar minute.

`claude -p` u headless načinu treba dopuštenja za alate; po potrebi u `.env`:
`CLAUDE_EXTRA_ARGS=--permission-mode acceptEdits`. Pregledaj `worker/prompts/*.md` prije prvog pokretanja:
to su jedine naredbe koje worker ikad pokreće, baza daje samo parametre (slug, tema, napomena).

### Probni upload (5 s, privatno)
Status → "Probni upload" → potvrda. Worker napravi 5 s video ffmpegom i uploada ga kao
**privatan**. Obriši ga poslije u YouTube Studiju.

### Automatsko pokretanje
**macOS (launchd)**
```bash
sed "s/TVOJEIME/$USER/g" worker/deploy/com.mojvideo.worker.plist > ~/Library/LaunchAgents/com.mojvideo.worker.plist
launchctl load ~/Library/LaunchAgents/com.mojvideo.worker.plist
# zaustavi: launchctl unload ~/Library/LaunchAgents/com.mojvideo.worker.plist ; log: worker/worker.log
```
(Provjeri put do `npm` s `which npm`; po potrebi ga zamijeni u plistu.)

**Linux (systemd)**
```bash
sed "s/TVOJEIME/$USER/g" worker/deploy/mojvideo-worker.service | sudo tee /etc/systemd/system/mojvideo-worker.service
sudo systemctl daemon-reload && sudo systemctl enable --now mojvideo-worker
journalctl -u mojvideo-worker -f
```

## Sigurnosni model

- Ključ se provjerava samo na poslužitelju (`lib/auth.ts`, usporedba konstantnog vremena).
- Klijent nikad ne vidi bazu; RLS zabranjuje sve osim service role.
- Service role ključ: samo Vercel env i `worker/.env`. `.gitignore` pokriva `.env*`, `client_secret*.json`, `token*.json`.
- Objava: `upload_video` nastaje samo iz `/api/approvals` (stage B, `confirm: true` = "Objavi sada?")
  i `/api/test-upload`. Worker prije izvršenja provjerava najnoviji `approvals` zapis (`worker/src/guards.ts`).
- Idempotentnost: `jobs.idempotency_key` (unique), `videos.youtube_id` i `videos.upload_state`.
  Ako se worker prekine usred uploada, job ostaje `failed` i traži ručnu provjeru u YouTube Studiju;
  slijepog ponovnog uploada nema.
- Job koji je ostao `running` pri restartu workera postaje `failed` (ne vraća se automatski u red).

## Razvoj

```bash
cd yt-remote && npm install && npm run typecheck && npm test && npm run build
cd worker && npm install && npm run typecheck && npm test
```
Ikone: `npm run icons` (generira PNG-ove u `public/icons`).

## Odstupanja od specifikacije (namjerna)

- `approvals` ima i `comment_id` i stage `reply` (odobrenje odgovora na komentar).
- Dodatne tablice: `auth_failures` (rate limit), `push_subscriptions`.
- `videos` ima dodatna polja za ekrane: `hook`, `structure`, `facts`, `description`, `thumb_choice`,
  `change_note`, `idea_id`, `upload_state`, `is_test`. `*_url` stupci drže putanju u Storageu,
  a API ih pretvara u potpisane URL-ove.
- Na ekranu Status "glas" i "render" su jedan korak (jedan job `produce_video`).
