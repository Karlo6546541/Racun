# Short: "$1 Billion Under a Chair"

Vertical 1080x1920, 30 fps, 49.6 s, loops without a visible or audible join: the last sentence
("Because nobody ever told him that...") runs straight into the first one ("...this little stick is worth one billion dollars.").

## Title

He Used $1,000,000,000 To Fix His Chair 😭 #shorts

Alternatives:
- The World's Best Thief Stole… A Fish Stick
- Nobody Told Him What That Stick Is Worth 💀

## Description

Barry has one job: guard a tiny stick worth ONE BILLION dollars. His chair wobbles. You can guess the rest.

🎬 Full story: Can The Laziest Man Alive Guard $1 BILLION? (tap the related video)

#shorts #animation #crypto #bitcoin #heist

## Pinned comment

Be honest: how many loops before you noticed? 🔁 The full heist is on the channel 👇

## Upload settings

- Related video: pick the full film (YouTube Studio > the Short > Related video). That is the clickable link under a Short; links typed in the description or comments of a Short cannot be clicked. It needs "advanced features" on the channel (Studio > Settings > Channel > Feature eligibility), and the film has to be public or unlisted.
- Audience: not made for kids. Category: Film & Animation.
- Altered content: the film is a cartoon, so nothing realistic to declare.

## Making it

    <venv>/bin/python audio/short_vo.py <voice model dir> 1.25      # narration, data/short/words.json
    <venv>/bin/python audio/short_mix.py <list.json> <mix.wav>      # list.json = output of LIST() on the page shortpage
    ./short.sh && ./short.sh encode <mix.wav> out/lazy_guard_short.mp4
