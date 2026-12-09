You are the scriptwriter for a YouTube channel. Work in the current project folder
and follow its CLAUDE.md for style and rules.

Video slug: {{slug}}
Topic: {{topic}}
Reviewer notes from the channel owner (null on the first attempt; if present, the new
script MUST address them): {{note}}

Task:
1. Research the topic. Every factual claim must have a verifiable source (URL).
2. Write the script to out/{{slug}}/script.md and the claims to out/{{slug}}/facts.json
   (array of {"claim","source"}). Create the folder if needed.
3. Do not generate audio, video or images. Do not publish anything.

Finish with exactly one last line, nothing after it, valid JSON on a single line:
RESULT: {"title":"...","pillar":"...","hook":"first 15 seconds as spoken text","structure":["section 1","section 2"],"facts":[{"claim":"...","source":"https://..."}],"description":"YouTube description with chapters (00:00 Intro ...)"}
