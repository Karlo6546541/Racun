# 5-second TOON test: "The Glue That Barely Stuck"
Dramatised, fictional character (Dr. Orvel, original design). Not a real person.
Pipeline: Python -> SVG (variable-width ink engine) -> rsvg-convert -> Pillow/NumPy finish -> ffmpeg. 1080x1920, 30 fps, 150 frames, no audio.
Script (captions): HE WANTED / THE STRONGEST / GLUE... / BUT IT / BARELY / STUCK.
Shots: one location (night lab), one expression change (smug -> shock at 3.0 s, spring overshoot), camera push-in then punch-in, parallax BG/stage/foreground.
Known issues: hands are simple, props (beaker, paper) are small/partly hidden, no audio/SFX, bench is a big empty area, face is one fixed design (no separate turned head poses).
Run: python3 toon5.py OUT_DIR START END  (frames), then ffmpeg -framerate 30 -i OUT_DIR/f%04d.jpg ...
