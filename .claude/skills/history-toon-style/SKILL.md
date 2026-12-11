---
name: history-toon-style
description: Make vertical (9:16) "faceless AI history" shorts in one exact look - angular 2D cartoon characters with thick ink lines on lush painted, softly lit backgrounds; periwinkle-blue shadows against vermilion, hot-pink and lemon-yellow; punchy narration with yellow 1-4 word captions; constant slow camera moves and hard cuts every 1-3 s. Use when the user asks for images, storyboards, prompts, shot lists or an animated video "in the style of the reference video", "Fck Scales style", "Xi Shi video style", "history cartoon short", or asks to generate images or animation from this skill.
---

# History Toon Style (9:16 animated history short)

Everything here was measured from the reference video (105 s, 720x1280, 23.976 fps,
about 60 shots). Real frames are in `references/keyframes/` (the file name gives
the time in the video). **Look at 4-6 of them before you write any prompt.** The
full set of frames (one every 0.5 s) and contact sheets are in the repository at
`reference/frames/` and `reference/sheets/`.

The workflow:
1. Story -> narration script (section 6) -> shot list JSON (section 7).
2. One image per shot from the prompt template (section 3), 9:16 portrait.
3. Animate: `scripts/animate.py` applies the camera moves, grain and captions
   (section 5), or feed each still to an image-to-video model with the motion
   prompt (section 4).

---

## 1. Look: what makes it this style

**Two layers that never mix:**
- **Characters = flat 2D cel cartoon.** Thick, slightly wobbly black ink outline
  (about 1/150 of frame width), flat colour fills, almost no shading: at most one
  hard-edged shadow shape. Black or dark areas (hair, black collars, armour) carry
  dry-brush texture: white specks and scratches inside the black. Hair is solid
  black with sharp lavender-white highlight "slashes".
- **Backgrounds = painterly, semi-3D, cinematic.** Soft gradients, volumetric
  light shafts, haze and fog, depth of field (background often blurred), glowing
  lanterns, reflections on water. Detailed architecture (Chinese palace, red
  columns, lattice windows, carved panels, bamboo blinds, pavilions over lakes).

**Faces and anatomy (the most recognisable part):**
- Men: very long, angular, rectangular head; huge flat jaw and cheekbones; long
  narrow nose drawn as one line; small eyes with pale blue sclera and heavy lids;
  thin drooping mustache and a small pointed goatee; long neck with 2-3 tendon
  lines; topknot with a gold hairpin through it. Two **orange blush ovals** on the
  cheeks, always.
- Heroine: modern editorial/manhwa beauty. Very long straight black hair with
  blunt bangs; almond eyes with thick black liner and lashes; full glossy red
  lips; pale pink skin; gold drop earrings; small mole. Calm, half-lidded, knowing.
- Ruler/villain: round, fat face; long curled whip mustache; black mianguan crown
  (flat board on top with strings of jade beads hanging in front); huge robe with
  a busy pink-yellow-orange dragon pattern; jade belt.
- Old general: bald crown with a small white topknot; deep wrinkle hatching;
  red sweaty face with sweat drops; white beard drawn in strokes; heavy blue
  lamellar armour with a blotchy black pattern; giant pink hands with knuckle
  lines.
- Soldiers: short and squat, dark armour, neon lime-green sleeves and trousers,
  tall black shields.
- Skin: salmon pink `#F2A39A`, shading `#E07F78`. Expressions are exaggerated:
  bulging eyes, gritted square teeth, angry vein mark, streams of tears, puffed
  cheeks (comedy "about to throw up").

**Palette** (complementary blue vs red/yellow, never grey):
| role | hex |
|---|---|
| shadows, night, walls, floors | periwinkle `#6C6FD0`, indigo `#3A3C8C`, navy `#262A5E` |
| columns, carpets, lacquer | vermilion `#E5303A`, crimson `#C21F2E` |
| imperial robe | hot pink `#F2449A` + lemon `#F7E03A` + orange `#F57A2A` |
| heroine's hanfu | coral red `#F0475A` with gold `#F2C230` phoenix pattern |
| hero/minister robe | mint/sage `#A8D8A0` with a black collar |
| light | warm amber `#FFC46B`, sunset peach `#FF9E7A`, lantern `#FFD58A` |
| skin | `#F2A39A` |
Shadows are never black: they are blue-violet. The light is always warm.

**Lighting:** hard raking sunlight making long stripes of light and shadow across
the floor (between columns, through bamboo blinds); golden-hour backlight;
light rays through haze; lanterns at night; bright glowing doorways.

**Composition:** vertical 9:16, main subject centred, horizon or eyes in the
upper third, bottom 25% kept clear for the caption. Strong symmetry and
one-point perspective in wide shots (halls, gates, rows of soldiers).

**Never:** photorealism, 3D-render characters, anime "moe" eyes on the men,
grey or muddy colours, black shadows, text or watermarks in the image,
landscape (16:9) framing.

---

## 2. Shot vocabulary (frequency in the reference)

| shot | share | use |
|---|---|---|
| CU / ECU face (head fills the frame, sometimes cropped at forehead and chin) | ~40% | every reaction, every shocking line |
| MCU / medium (waist up) | ~25% | dialogue, action with props |
| wide establishing, symmetrical, one-point perspective | ~20% | new location, "army", "palace", "gate" |
| full body with a long shadow | ~10% | walking, entrances |
| insert / object (hanging eyeballs, golden pot, fish) | ~5% | the "gross" or absurd beat |

Typical sequence: wide -> push into MCU -> ECU reaction -> cut to another character.
The first shot is the hook: the heroine, centred, walking toward the camera.

---

## 3. Image prompt template

Fill in `{...}` and always keep the STYLE block word for word:

```
Vertical 9:16 frame. {SHOT TYPE}, {SUBJECT + pose + expression}, {SETTING}, {LIGHT}.
STYLE: 2D flat cel-animated cartoon characters with thick wobbly black ink outlines,
flat colour fills, dry-brush texture inside black areas, angular exaggerated
Genndy-like character design, orange blush ovals on cheeks, salmon-pink skin;
set against a lush painterly semi-3D background with soft depth of field,
volumetric light rays and haze. Palette: periwinkle and indigo blue shadows,
vermilion red, hot pink, lemon yellow, mint green, warm amber light. Hard raking
sunlight stripes. Cinematic, high contrast, saturated, ancient China.
No text, no captions, no watermark, not photorealistic, not 3D characters.
```

Character blocks (paste them so the same characters look the same in every shot):
- **HEROINE:** `beautiful young woman, very long straight glossy black hair with blunt bangs, almond eyes with heavy black eyeliner, full red lips, gold drop earrings, coral-red silk hanfu with a gold phoenix pattern and a wide yellow sash, deep V neckline, long train`
- **KING (thin):** `tall gaunt man with an extremely long rectangular angular face, huge jaw, thin drooping mustache and small pointed goatee, pale blue eyes, orange blush ovals, black topknot with a horizontal gold hairpin, mint-green hanfu with a wide black crossed collar`
- **EMPEROR (fat):** `fat round-faced emperor with a long curled whip mustache, black mianguan crown with a flat top and strings of jade beads hanging in front, enormous robe with a busy hot-pink, lemon-yellow and orange dragon pattern, jade belt`
- **GENERAL:** `old general, bald with a small white topknot, deep wrinkles drawn with hatching, red sweaty face, white stroke beard, heavy periwinkle-blue lamellar armour with a blotchy black pattern, huge pink hands`
- **SOLDIERS:** `short squat soldiers in dark scale armour with neon lime-green sleeves and trousers, tall black shields, halberds`
- **TRAINER:** `slim young man with very long black hair in a high bun with a jade hairpin, freckles, cream robe with a pale blue collar`

Generation: portrait size (`1024x1536` or the model's 2:3 / 9:16), one image per
shot, the same character block every time. If you have a tool such as
`mcp__Vercel__generate_ai_gateway_image`, use `openai/gpt-image-2`, size
`1024x1536`, quality `high`. Save to `output/<project>/shots/NN.png`.

---

## 4. Camera and animation (motion grammar)

**The camera is never static.** Every shot has a slow move; at most 2-3 shots in
the whole video use a fast move.

| move | how it looks in the reference | `animate.py` name |
|---|---|---|
| slow push-in | 100% -> 110-118% over the shot, ease-in-out, on faces and dramatic lines | `push_in` |
| slow pull-out | 118% -> 100%, reveals the background or a second character | `pull_out` |
| fast crane-up/pull-back reveal | from MS of a person to a high wide of a whole army in 0.8-1.2 s, strong ease-out | `crane_reveal` |
| zoom-blur cut | the last 4-6 frames zoom in fast with radial blur into the next shot | `zoom_blur_out` |
| lateral truck | slow pan of 5-8% of the width with parallax, for walks | `truck_left` / `truck_right` |
| tilt down | from a wall or sky down to the subject (hanging eyeballs, gates) | `tilt_down` / `tilt_up` |
| rack focus | background sharp and foreground blurred, then the reverse (king in front, emperor behind) | `rack_focus` |
| micro-drift | 2-3% drift plus a tiny handheld wobble, for "talking head" shots | `drift` |

**Character animation** (when using image-to-video; `animate.py` only fakes it
with the camera): limited animation in the TV-cartoon manner: mouth flaps,
blinks, a turn of the eyes, eyebrows jumping, tears welling, cheeks puffing,
hair and silk floating in the wind, slow walks toward the camera, slight body
sway. Smooth, AI-interpolated motion, no fast action.

Motion prompt for image-to-video (Kling / Hailuo / Veo / Runway):
```
{CAMERA MOVE}, subtle limited cartoon animation: {mouth talks / blinks / tears / hair sways},
keep flat 2D cel style and thick outlines, background with gentle parallax and drifting haze,
no morphing, no style change, 9:16
```

**Editing:**
- A hard cut on every caption beat; average shot 1.7 s (range 0.8-4 s).
- The same character often appears in 2-4 cuts in a row: wide -> MCU -> ECU.
- The comedy or gross-out beat gets its own ECU on the reaction.
- No dissolves. The only effects are the zoom-blur cut and rack focus.
- The last shot: the heroine's face, slow push-in while her name is said.
- Film grain plus a slight vignette over everything.

---

## 5. Captions (burned in)

- 1-4 words at a time, in sync with the voice; the same chunk can stay over 2-3 cuts.
- Font: Rubik Bold/ExtraBold (`assets/Rubik.ttf`, the closest free match), sentence case.
- Colour: yellow `#F6D21E`; black outline about 4 px at 720 w; soft dark drop shadow.
- Size: font size about 7.5% of the frame width (54 px at 720x1280); "Her king" is about 220 px wide.
- Position: horizontally centred, baseline at about 79% of the height.
- Appearance: hard on, no animation (at most a 2-frame fade-in).

---

## 6. Narration (script formula)

Short, punchy, deadpan sentences, one idea per line (3-8 words). Structure:
1. **Hook (0-5 s):** paradox. "They couldn't beat an empire with an army, so they
   trained a village girl to destroy it with love."
2. **Stakes:** "One mistake and she's dead."
3. **Backstory with an absurd/gross detail** (the moment for an ECU reaction).
4. **Training/preparation montage:** "Three years of training. Dance, music..."
5. **Execution:** the enemy is hooked, stops ruling, the warning is ignored.
6. **Brutal climax:** short, hard lines.
7. **Two possible endings:** "Some say... Others say..."
8. **Name reveal at the very end:** "Her name was... Xi Shi."
Voice: a male narrator, low, calm, ironic, about 165-175 words per minute, quiet
dramatic music (guzheng plus low drums).

---

## 7. Shot list format (input for `scripts/animate.py`)

```json
{
  "fps": 24, "width": 720, "height": 1280, "grain": 0.06,
  "audio": "optional/voiceover.mp3",
  "shots": [
    {"image": "shots/01.png", "duration": 2.2, "move": "push_in",
     "captions": [["They couldn't", 0.0], ["beat an", 0.7], ["empire", 1.3]]},
    {"image": "shots/02.png", "duration": 1.2, "move": "crane_reveal",
     "captions": [["with an army,", 0.0]]}
  ]
}
```
Paths are relative to the JSON file. `captions` = `[text, start in seconds from the start of the shot]`;
each caption stays until the next one or the end of the shot.
Optional per-shot fields: `"strength"` (default 1.0) scales the size of the move; `"focus"`: `[x, y]`
0-1, the point the camera moves toward (default the centre, `[0.5, 0.4]` for faces).

Run:
```bash
python3 .claude/skills/history-toon-style/scripts/animate.py output/<project>/shotlist.json -o output/<project>/video.mp4
```
The script needs Python 3 with Pillow and numpy, plus ffmpeg.

---

## 8. Checklist before delivery
- [ ] Every image is 9:16 with the subject centred and the bottom quarter clear.
- [ ] Shadows are blue-violet, the palette is red/pink/yellow/mint, nothing grey.
- [ ] Every man has orange blush ovals and the angular jaw; the heroine looks the same in every shot.
- [ ] No text in the images (the captions come only from the script).
- [ ] Every shot has a camera move; 1-2 fast moves (crane_reveal or zoom_blur_out) per minute at most.
- [ ] Yellow captions of 1-4 words at about 79% height.

---

## 9. With no AI image model (fallback)
`scripts/draw_demo.py <dir>` draws 5 demo shots as vector SVGs (hall with the army,
king ECU, emperor ECU, city gate, heroine reveal); `node scripts/render_svg.js <dir>`
renders them to PNGs in `<dir>/shots/` (Playwright/Chromium). They give the
palette, composition and characters but not the painterly detail of the reference;
for "exactly like the video" use an image model with the prompts from section 3.
