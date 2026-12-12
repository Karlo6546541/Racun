---
name: cartoon-3d-shorts
description: Make vertical (9:16) ~60 s narrated story shorts in the "3D world + flat 2D cartoon characters" style. Covers story script, Three.js scene, the restless fly-through camera, 1-2 word captions, whooshes/impacts, a music bed and -14 LUFS mastering, rendered to MP4 with headless Chromium + ffmpeg. Use when the user asks for a short / reel / TikTok "like ricksclips", "3D cartoon story video", "stick-figure characters in a 3D world", or wants to turn a weird fact or story into an animated short.
---

# Cartoon 3D shorts

*(HR: Skill radi kratke vertikalne videe u stilu analiziranih shortsova: Three.js 3D svijet,
ravni 2D likovi s velikom bijelom glavom, kamera koja stalno leti, titlovi od 1–2 riječi,
whoosh/udarci, glazbena podloga, −14 LUFS. Detaljna analiza: `reference/analiza-stila.md`.)*

Everything renders locally and deterministically: `engine/render.mjs` loads a JSON **scene spec**
into a Three.js page in headless Chromium, renders every frame, pipes the frames to ffmpeg, then
mixes the audio (`scripts/mix.py`) and muxes. No external assets are needed.

## Workflow

1. **Script** (EN or user's language), 150–200 words for 60 s (≈195 wpm):
   - Sentence 1 = hook with an absurd claim ("If you plant a tree beside an empty road, cars will steer right into it.").
   - Then setup → 3–4 escalations ("So…", "Then one night…", "Within a month…") → twist/punchline.
   - Present tense, documentary narrator. **One sentence = one new picture.** List the picture per sentence (a shot list).
2. **Voice-over** (optional but the reference shorts always have one): generate it with any TTS. With the
   ElevenLabs connector: `creative_list_voices` → pick a deep, calm male narrator → `creative_generate_speech`
   with the script → download the MP3 next to the scene file and set `audio.voice`. Captions are then timed
   to the voice automatically (`scripts/align.py`, silence-based). If the TTS gives word timestamps, put them in
   `captions.words` instead (exact). Without a voice, captions use 195 wpm and the video plays with music + SFX.
3. **World layout**: put each "set" (location) at its own spot in ONE world, 15–60 m apart, so the camera
   can fly from set to set instead of cutting (the signature of the style). Keep sets inside `flatRadius`
   (default 35 m) or raise it.
4. **Camera**: one keyframe per sentence-picture, using the recipes below. Default to fly-throughs; at most
   1 hard `cut` per ~10 s, `dissolve` rarely.
5. **Look-dev with stills** (fast, ~1 s per still), look at them, fix framing:
   `node engine/render.mjs scene.json --stills 0.5,3,6,9`
   Check: subject in the upper 2/3 (captions sit at 70 % height), nothing clipping through the camera,
   characters readable, faces not covered.
6. **Render**: `node engine/render.mjs scene.json --out out.mp4` (720×1280@30 like the originals). Software WebGL
   renders about 1 frame/s per worker; the timeline is split over `--workers N` headless browsers (default: up to 4 cores),
   so 60 s takes roughly 15–25 min: **run it in the background**. `--preview` = half resolution without blur/DOF (≈4× faster),
   `--from 6 --to 8` renders only a section.
7. Check the result: extract a contact sheet (`ffmpeg -i out.mp4 -vf "fps=1,scale=180:-1,tile=8x4" sheet.jpg`)
   and look at it; verify loudness (`ffmpeg -i out.mp4 -af ebur128 -f null -` → I ≈ −14 LUFS).

Setup once per machine: `cd engine && npm install` (three.js + Montserrat font). Needs `node`, `ffmpeg`,
`python3` + `numpy`, and Playwright's Chromium (`require('playwright')`).

## Scene spec (JSON)

```jsonc
{
  "width": 720, "height": 1280, "fps": 30, "duration": 60,      // duration defaults to voice length
  "world": { "preset": "golden_hour",   // golden_hour | sunny_day | overcast_night | dusk | space | interior
             "ground": "mud",            // grass | mud | desert | asphalt | snow | dirt | wood | none
             "grass": true, "grassAreas": [[x, z, radius]], "grassExclude": [[x, z, w, d]],
             "flatRadius": 35, "hills": 14, "fog": 0.006, "clouds": 0.5, "exposure": 1.0 },
  "post": { "bloom": 0.4, "dof": true, "aperture": 0.00035, "saturation": 1.18, "vignette": 0.32, "warmth": 0.04 },
  "props": [ { "id": "tree", "type": "tree", "pos": [0,0,0], "rot": 30, "scale": 1, ...typeParams,
               "show": 2.0, "hide": 9.0, "spin": 0,
               "anim": [ { "t": 2.0, "pos": [...], "rot": [x,y,z], "scale": 1 },              // jump at t
                         { "from": 2.0, "t": 2.4, "scale": 1.2, "ease": "outBack", "sfx": "pop" } ] } ],
  "characters": [ { "id": "bob", "pos": [2,0,1], "height": 1.75, "body": "#3b8f6a",
       "outfit": "uniform|vest|suit|tag", "hat": "helmet|stahlhelm|cap|police|cowboy|hair|bun|pickelhaube|headset",
       "hatColor": "#5d6b3a", "mustache": true, "glasses": false, "facing": 1,
       "expr": [ { "t": 0, "e": "smirk" }, { "t": 4.2, "e": "shock" } ],
       "pose": [ { "t": 0, "arms": "hips", "legs": "stand" } ],
       "walk": [[t0, t1]], "run": [[t0, t1]], "talk": [[t0, t1]],
       "anim": [ { "from": 3, "t": 5, "pos": [6,0,1], "ease": "linear" } ] } ],
  "camera": [ { "t": 0, "pos": [x,y,z], "look": [x,y,z], "fov": 40, "drift": [dx,dy,dz] }, ... ],
  "shake": [ { "t": 6.6, "dur": 0.5, "amp": 0.25, "sfx": "crash" } ],
  "fx": [ { "t": 6.6, "type": "debris", "pos": [x,y,z], "scale": 1, "chunkColor": "#2f7fd6", "sfx": "impact" } ],
  "captions": { "text": "full narration script", "wpm": 195, "start": 0.1,
                "style": { "y": 0.705, "size": 0.056, "uppercase": false, "pop": false } },
  "audio": { "voice": "vo.mp3", "music": "auto | none | bed.mp3", "musicMood": "curious|tense|upbeat|mystery",
             "autoSfx": true, "sfx": [ { "t": 9.4, "type": "ding", "gain": -10 } ] }
}
```

- **Prop types**: box, sphere, cylinder, cone (`size`/`radius`/`height`/`color`/`emissive`), tree, deadtree, pine,
  bush, rock, road (`length`, `width`), building (`size`, `color`, `lit`), house, car (`color`), sandbags (`length`, `rows`),
  fence, crate, barrel, tent, lamp (point light), sign (`text` with `\n`, `size`, `bg`, `fg`, `glow`), stopsign, planet,
  water (puddle), group (`children`). Units are metres; a character is 1.75 m.
- **Expressions**: neutral, smile, grin, smirk, smug, shock, scared, worried, sad, angry, furious, laugh, happy, confused, determined, sleepy, talk.
- **Arms**: down, up, hips, wave, point, pointLeft, hold, shrug, think, binoculars. **Legs**: stand, sit (walk/run via ranges).
- **FX**: dust, smoke, explosion, debris, leaves, money, sparks, splash, muzzle.
- **SFX** (procedural, `scripts/audiolib.py`): whoosh, whoosh_fast, whoosh_long, impact, thud, cut_hit, pop, boing,
  ding, cash, crash, explosion, gunshot, riser, click, splash, screech. Custom file: `{ "t": 3, "file": "x.wav" }`.
- **Easing**: linear, in/out/inOut × Sine, Quad, Cubic, Quint, Expo; outBack, inBack, outElastic, outBounce, step.
- Anim key semantics: a key without `from` jumps at `t` (or interpolates from the previous key's `t`); give
  `from` to animate from the previous value starting at `from`.

### Camera keys (the core of the style)
A key is the pose the camera **arrives** at, at time `t`.
- `dur`: length of the move into this key. Before it starts the camera **holds the previous key and keeps drifting**.
  Omit = the move takes the whole gap (slow continuous glide).
- `ease`: default inOutCubic. `via: [x,y,z]` bends the path (arcs, fly-overs, swinging around a tree). `lookVia` bends the aim.
- `drift: [dx,dy,dz]` m/s while holding (+ `driftLook`, `driftFov`). **Always give holds a small drift (0.1–0.5 m/s)**: the reference camera never stops.
- `cut: true` is a hard cut (adds a low `cut_hit`). `dissolve: 0.4` cross-fades from the previous shot.
- Auto SFX: a whoosh is placed before every fast move (speed > 8 m/s or a big turn); `whoosh: false` disables it, `whoosh: true` forces it.
- Fast moves get motion blur automatically.

## Camera recipes (measured from the references)

| Beat | Keyframe recipe |
|---|---|
| Opening fly-in | start high and far (`[30,25,40]`), arrive at a medium shot in 1.2–1.6 s, `ease: outCubic`, `via` above the path, then drift toward the subject |
| Sentence change, same set | `dur 0.5–0.8`, `inOutCubic`, new angle 30–90° around the subject, 1–3 m closer or further |
| Go to another set | `dur 0.35–0.6`, `inOutQuint` or `inOutExpo` (whoosh + blur), or a `via` arc over the terrain |
| Reveal | crane: from low close (`y 0.6`) to high (`y 6–10`) looking down at the object, `dur 1.0–1.5` |
| Follow object | key the camera 2–4 m behind/beside the object's path with the same timing and `ease: linear` |
| Punchline close-up | `cut` or fast push to fov 28–32 on the face, drift slowly in (`drift ≈ 0.15 m/s`) |
| Impact | shake `amp 0.2–0.3, dur 0.4–0.6` + `debris` + `dust` fx at the contact point |
| Ending | slow pull back + rise to a wide shot over 1.5–2.5 s |

Framing: characters stand in the **upper-middle** of the frame (captions at 70 % height). Keep `look`
about 1.4 m high on a character's face for close-ups and 1–2 m above the ground for wides. Camera height
0.6–2.5 m for most shots: low angles make the diorama feel big.

## Style rules (do / don't)
- DO keep a new picture every 1.5–3 s, synced to sentences. DO pop objects in with `outBack` + `pop`.
- DO change a character's expression on the key word of each sentence.
- DO put readable in-world signs (`sign` prop) for gags instead of on-screen graphics.
- DON'T leave the camera static, use long hard-cut montages, put text anywhere except the 70 % caption line, or let music stop.
- Original stories, characters and settings only: imitate the *style*, never copy a creator's scripts or videos.

## Files
- `engine/render.mjs`: renderer CLI · `engine/runtime/*.js`: Three.js runtime (world, props, characters, fx, camera, captions)
- `scripts/mix.py`: audio mix + master · `scripts/audiolib.py`: SFX + music synthesis · `scripts/align.py`: caption timing from voice
- `examples/demo-steel-tree.json`: a complete 13 s example (fly-in, whip, car crash, cut to punchline, pull-back)
- `reference/analiza-stila.md`: the measured style analysis (camera, tempo, captions, audio)
