# YT Daljinski

Mobilna PWA za upravljanje YouTube kanalom. Aplikacija **ne generira videe**: zadaje poslove,
prikazuje stanje i prima tvoja odobrenja. Videe radi **worker** na tvom laptopu (`claude -p`).

```
mobitel (PWA) ──► Vercel (Next.js API, provjera ključa) ──► Supabase (Postgres + Storage)
                                                               ▲
laptop: worker (30 s petlja, `claude -p`, YouTube OAuth) ──────┘
```

Faza 1: pristup ključem, tablice, ekrani Ideje / Odobrenje A / Odobrenje B / Status,
worker za `make_week`, `make_script` i probni privatni upload od 5 s.
Faza 2: Komentari, Kalendar, Postavke, push obavijesti, `produce_video`, `render_shorts`,
`fetch_comments`, `draft_replies`, `post_reply`.
Faza 3 (ovo): Analitika (`analyze_channel`): tablica, grafikon i jedan prijedlog za idući tjedan.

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

## 3b. Push obavijesti (faza 2)

```bash
cd yt-remote && npx web-push generate-vapid-keys
```
Postavi `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:tvoj@email`) u Vercelu **i** u `worker/.env`
(isti par). Redeploy. U aplikaciji: Postavke → "Uključi na ovom uređaju" → "Pošalji probnu obavijest".
Na iPhoneu push radi tek kad je aplikacija dodana na početni zaslon (iOS 16.4+).
Obavijest stiže kad scenarij čeka odobrenje A, video odobrenje B ili ima komentara s prijedlogom odgovora.
Nema sadržaja osim naslova videa; mrtve pretplate se brišu same.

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

## Tijek videa (faza 2)

`make_week` → `make_script` → **Odobrenje A** → `produce_video` (glas, render, pregled, 2 thumbnaila, opis)
→ `render_shorts` (3 Shorta) → **Odobrenje B** → `upload_video`.
Worker očekuje datoteke u `~/moj-video/out/<slug>/`: `final.mp4`, `preview.mp4` (≤ 50 MB, limit Storagea),
`thumb_A.png`, `thumb_B.png`, `shorts/short_1..3.mp4`. Točan format opisan je u `worker/prompts/*.md`; prilagodi ih.
"Vrati s napomenom" na A ponovno pokreće `make_script`, a na B `produce_video`, s tvojom napomenom.

**Komentari:** "Dohvati nove komentare" → `fetch_comments` (YouTube API, do 50 top-level komentara po objavljenom videu;
komentari koji već imaju odgovor se preskaču) → `draft_replies` (Claude kategorizira i predlaže ≤ 30 riječi).
Spam i uvrede su označeni crveno i imaju samo "Preskoči". "Objavi" traži potvrdu "Objavi odgovor?", upisuje
`approvals` (stage `reply`) i zadaje `post_reply`. Dnevni limit iz Postavki ograničava broj objavljenih odgovora po danu (UTC).
Tekst komentara je nepouzdan: ide u datoteku, a prompt izričito zabranjuje slijeđenje uputa iz njega. Ipak, jer `claude -p`
radi s tvojim dopuštenjima, ne daj mu šire ovlasti nego što treba (`CLAUDE_EXTRA_ARGS`).

**Kalendar:** tjedni prikaz, pomak ±1 dan ili točan termin. Pomak nije moguć kad je video već na YouTubeu
(termin je tamo zadan; mijenja se u YouTube Studiju). Zadani termini i zona su u Postavkama.

## Analitika (faza 3)

Ekran Analitika → "Osvježi analitiku" zadaje `analyze_channel`. Worker za svaki objavljeni video (zadnjih 30, bez probnih)
povuče dnevne metrike iz YouTube Analytics API-ja za zadnjih 28 dana (pregledi, sati gledanja, prosječni % pogledanog,
novi pretplatnici) u tablicu `metrics`, zapiše sažetak u `~/moj-video/out/_analytics/summary.json` i Claude daje
**jedan** prijedlog za idući tjedan (≤ 80 riječi, spremljen u `settings.weekly_suggestion`).
Ekran prikazuje prijedlog, linijski grafikon dnevnih pregleda (5 najgledanijih videa; dodir ili miš daje očitanje po
danu) i tablicu za sve videe.

- Token mora imati scope `yt-analytics.readonly`. `npm run auth` ga već traži; ako je `token.json` nastao prije faze 3 ili
  bez tog scopea, obriši ga i ponovi `npm run auth`. U Google Cloud projektu uključi i **YouTube Analytics API**.
- CTR impresija se u ovoj verziji ne dohvaća (stupac se skriva dok nema podataka).
- Analiza se ne pokreće sama; pritisni gumb (ili dodaj raspored kad ti zatreba).
- Prompt `worker/prompts/analyze_channel.md` čita samo `summary.json` s brojkama i tvojim naslovima, bez tuđeg teksta.

## Sigurnosni model

- Ključ se provjerava samo na poslužitelju (`lib/auth.ts`, usporedba konstantnog vremena).
- Klijent nikad ne vidi bazu; RLS zabranjuje sve osim service role.
- Service role ključ: samo Vercel env i `worker/.env`. `.gitignore` pokriva `.env*`, `client_secret*.json`, `token*.json`.
- Objava: `upload_video` nastaje samo iz `/api/approvals` (stage B, `confirm: true` = "Objavi sada?")
  i `/api/test-upload`. Worker prije izvršenja provjerava najnoviji `approvals` zapis (`worker/src/guards.ts`).
- Idempotentnost: `jobs.idempotency_key` (unique), `videos.youtube_id` i `videos.upload_state`.
  Ako se worker prekine usred uploada, job ostaje `failed` i traži ručnu provjeru u YouTube Studiju;
  slijepog ponovnog uploada nema.
- `post_reply` je idempotentan na isti način (`comments.reply_state`), a prekinuto slanje traži ručnu provjeru.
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
- Spam/uvrede nemaju gumb "Objavi" (samo "Preskoči"); "dnevni limit automatskih odgovora" tumačim kao najviše objavljenih odgovora po danu (sve i dalje traži tvoj klik).
- Na ekranu Status "glas" i "render" su jedan korak (jedan job `produce_video`).
