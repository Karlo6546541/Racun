# score.py: what sounds when. EV = effects, MU = music, AM = room tones.
# anchor: '#shot off' = start of a shot (test/shots.txt -> data/shots.json) | 'a1@5 off' = start of word 5 | 'a6> off' = end of a line. gain in dB (0 = clear, +8 = hero, -12 = barely there)
EV = r"""
# ---- a: the hook
#a1 0 | boom(46,1.6) | -3
#a1 .25 | stretch(1.3) | -13 | .2
#a1 1.5 | rustle(.5,7) | -14
a1@5 .15 | kaching() | -9 | -.1
#a2 .25 | snoreB(0) | -9 | .2
#a2 1.35 | wobble(0) | -10 | .2
#a3 .35 | snoreB(1) | -6 | .1
#a4 .35 | riser(1.5,140,900) | -15
#a4 1.9 | dwoosh(1.5) | -8
#a4 2.35 | stretch(.8) | -11 | .2
#a5 .15 | stretch(.8) | -15 | .3
#a5@5 .10 | harp(0,72,12,.075) | -15 | .1
#a6> -1.829 | sneezeA() | -2 | .1 | room
#a6> 0 | sneezeA(1) | 16 | .1 | room
#a6> .05 | bang() | -9
#a6> .16 | whoosh(1.0,300,1800,500) | -6 | -.3
#a6> .30 | vox('nooo1',1.25) | -4 | -.3 | hall
#a6> .30 | slidew(1700,620,.8) | -16 | -.4
#a6>1.12 .10 | mix((body(1),0),(whack(),0,.8),(clap1(2),0,.5)) | 11 | -.5 | hall
#a6>1.12 .12 | bubbles(1.2,14) | -9 | -.5
#a6>1.12 .50 | squeak(1.0,1350,620) | -7 | -.5
#a7 .10 | birdy() | -13 | -.1
#a7 .75 | birdy() | -13 | .1
#a7 .45 | cuffs() | -4 | -.1
a7@2 .05 | blip() | -5 | -.7
#a8 0 | boom(50,1.4) | -1
#a8 .05 | walla(1.0,24) | -9
#a8 .02 | patter(26,.8) | -11
#a8@3 .06 | switch() | -9
#a8@3 .18 | switch() | -11
#a8@3 .30 | switch() | -9
#a8@3 .42 | switch() | -11
#a8@3 .55 | switch() | -9
#a8@3 .70 | switch() | -8
#a8@5 0 | boom(56,1.0) | -5
#a8@5 .15 | snoreB(2) | -10 | .1
#a9 .25 | wobble(0) | 1 | .1 | hall
#a9 1.0 | wobble(1) | 2 | .1 | hall
#a9 1.75 | wobble(2) | 1 | .1 | hall
#a9 2.45 | wobble(3) | -2 | .1 | hall
#a10 .52 | wobble(4) | 2 | .1 | hall
#a10 1.27 | wobble(5) | 3 | .1 | hall
a10> -.02 | dun(31) | -4
# ---- b: bitcoin
#b1 0 | whoosh(.4) | -9
#b1 .14 | pop(300) | -8
#b1 .9 | tok(300) | -10
b1> .02 | boing(170,.6) | -12
#b2 0 | swish() | -12
#b2 .34 | mix((metal(500,1.7,9,1.2),0),(slam(.8),0,.5)) | 0
b2@8 .15 | smash(.5,40,.4) | -8
b2@8 .25 | thud(60,.4) | -4
#b2@7 .28 | slam(.9) | -4
#b3 0 | ratchet(26,1.6) | -14
#b3@7 .05 | walla(1.4,12) | -14
#b4 .10 | reel(1.1,14) | -13
#b4 1.05 | pup(.5) | -11
#b4@7 .05 | keys(8,.75) | -7
b4@14 .0 | crowdno() | 5
b4@14 .02 | buzz(.5,130) | -2
b4@14 .02 | stamp() | -2
#b5 .25 | creak(1.0,18,46,.7) | -3
#b5 1.05 | vox('oof2') | -5 | .1
#b5@6 0 | whoosh(.5,400,1500,600) | -9
b5@10 .1 | mix(*[(coin(i),i*.13) for i in range(8)]) | -8
#b6 0 | swish() | -11
#b6 .1 | ratchet(40,2.7) | -13
#b6 .15 | footsteps(7,.38) | -14
#b7 .15 | meowB(0) | -4 | .1
#b7 1.0 | coins(34,1.3) | -5
b7@5 .1 | kaching() | -4
#b8 0 | mix(*[(mix((thud(96-3*i,.25,.7),0),(rustle(.08,2),0,.3)),i*.19) for i in range(10)]) | -4
#b8 1.93 | creak(.42,14,34,.6) | -3
#b8 2.32 | mix((slam(1.3),0),(metal(180,1.0,9,.8),0,.4)) | 3
#b8 2.36 | boing(82,.9) | -4
#b8@8 0 | swish() | -11
#b8@8 .48 | metal(900,.6,6,.4) | -12
#b8@8 .93 | mix((thud(90,.3),0),(metal(620,.8,7,.4),.01,.4)) | -3
# ---- c: the bank
#c1@6 .05 | mix((MN([(0,.35,50,.9),(0,.35,53,.8),(0,.35,57,.8)],56),0),(MN([(0,1.0,49,.9),(0,1.0,52,.8),(0,1.0,57,.8)],56),.4)) | -7
#c2 .05 | choir(3.0) | -7
#c2 .3 | shine() | -11
#c2 1.6 | shine() | -14
#c3 0 | mix((latch(),0),(metal(150,1.5,9,1.3),.05,.6),(creak(.9,10,26,.5),.1,.5)) | -2 | 0 | big
#c3 .6 | flap(7,.8) | -9 | .2 | big
#c3 1.05 | gust(1.3) | -12 | 0 | big
#c4 .15 | swish() | -11
#c4 .75 | kaching() | -10
#c4@8 .1 | flap(9,1.3) | -9
#c5 0 | dcreak(.4) | -8
#c5 .02 | walla(2.3,34) | -1
#c5 .05 | patter(46,2.2) | -5
#c5@7 .2 | crowd(['mine0','mine1','no1','no3','mine0'],.7) | -4
#c5>-.05 0 | dslam() | 5 | 0 | hall
#c5>-.05 .30 | knock(9,.085) | -1
#c6 .05 | walla(2.5,22) | -13
#c6 .4 | coins(24,1.7) | -8
c6> .05 | ding(1318) | -12
#c6@8 .5 | thud(100,.25) | -9
#c7 .62 | snip() | 2
#c7 .63 | zap(.35) | -4
#c7@5 .05 | gust(1.6) | -6
#c7@5 .35 | crackle(.8,24) | -9
#c7@5 .55 | duck(1) | -8 | -.5
#c7@5 1.0 | duck(3) | -9 | .5
#c7@9 .05 | keys(9,.8) | -9
#c7@9 .4 | whoosh(1.2,300,900,500) | -13
#c7@9 1.5 | meowB(1) | -5 | .3
#c8 .05 | wheels(1.7) | -8
#c8 .1 | patter(16,1.5) | -12
#c8@7 .3 | vox('huh2') | -6
#c9 .45 | vox('oof3') | -5 | -.4 | out
#c9 .75 | vox('oof1') | -7 | .4 | out
#c9 .5 | hiss(.9) | -15
#c9>-.12 .1 | birdy() | -8 | .6
#c9>-.12 .55 | flap(5,.5) | -15
#c10 .1 | whoosh(.35) | -12
#c10 .7 | fsnap() | -12
#c10@5 .25 | snoreB(1) | -4 | .3
#c11 .1 | page() | -8
#c11@5 .05 | page() | -11
c11@10 -.1 | scribble(1.1) | -3
#c12 .1 | tok(260) | -14
#c12@6 .6 | wobble(1) | -9
#c13 .35 | mix((clapB(1),0),(squish(),.02,.4)) | -4
c13> .02 | kaching() | -9
#c14 .25 | meowB(0) | -1 | 0 | hall
#c14@3 .1 | steps(5,.20) | -11 | -.4
#c14@6 .2 | purr(1.8) | -9 | .4
#c15 .02 | dcreak(1.0) | -8
#c15 .5 | footsteps(4,.30) | -13
#c15@5 .75 | mix((glass(4,.4,2600,5200,.7),0),(tok(700,.1),0,.4)) | -10
#c16 .3 | bell(2093,1.2,.7) | -15
c16@11 -.05 | shine() | -10
# ---- d: night one
#d1 0 | boom(40,1.8) | 0
#d1 0 | pup(.35) | -9
#d1 0 | lasers(3.45) | -9
d2@4 -.75 | tok(420) | -10 | .5
d2@4 .06 | switch() | 9 | .5 | hall
d2@4 .08 | lasers(.5,1) | -3
d2@4 .10 | pdown(1.0) | 3
#d3 .12 | mix((body(1),0)) | -7 | -.1
#d3 .42 | creak(.4,34,70,1.5) | -9 | -.2
#d3 1.07 | mix((body(2),0)) | -7 | 0
#d3 1.35 | creak(.4,38,76,1.4) | -10 | -.2
#d3 1.97 | mix((body(4),0)) | -7 | .1
#d4 0 | swish() | -11
#d4 0 | lasers(4.6) | -20
#d4 .5 | whoosh(.4) | -10
#d4@7 .1 | tok(600) | -10
#d4@7 .45 | tok(660) | -10
#d4@9 .2 | whoosh(.5,300,1400,500) | -10
#d4@9 .95 | whoosh(.5,300,1500,500) | -10
#d5 .1 | steps(7,.29) | -14
#d5>-.05 .05 | whoosh(.55,300,1500,450) | -6 | -.4
#d5>-.05 .25 | whoosh(.55,320,1700,450) | -7 | 0
#d5>-.05 .42 | whoosh(.55,340,1900,450) | -7 | .4
#d5>-.05 1.2 | step(1) | -9 | -.2
#d5>-.05 1.36 | step(2) | -9 | .1
#d5>1.55 .05 | whoosh(.8,350,1200,400) | -8
#d6 .02 | harp(1,64,14,.045) | -5
#d6 .5 | shine() | -13
d7@5 .247 | clapB(0) | -1 | .1 | hall
d7@5 .541 | clapB(1) | 0 | .1 | hall
d7@5 .835 | clapB(2) | 0 | .1 | hall
#d8 .15 | clapB(1) | 8 | .1 | hall
#d8 .27 | switch() | 1 | 0 | hall
#d8 .21 | scratch() | -5
#d8 .20 | pup(.3) | -12
#d8 .47 | clapB(2) | -3 | .1 | hall
#d8 .78 | clapB(0) | -4 | .1 | hall
#d8 .62 | vox('huh1') | -5 | -.3
#d8 1.09 | clapB(1) | -4 | .1 | hall
#d8 1.40 | clapB(2) | -5 | .1 | hall
#d8@6+.35 .06 | clapB(0) | -5 | .2 | hall
#d8@6+.35 .37 | clapB(1) | -6 | .2 | hall
#d8@6+.35 .68 | clapB(2) | -6 | .2 | hall
#d8@6+.35 .85 | vox('uhoh') | 0 | 0
#d9 0 | mix((slam(1.2),0),(metal(260,1.4,9,.9),.0,.5)) | 4 | 0 | hall
#d9 .28 | blip() | -5 | -.7
#d9@2 0 | walla(1.7,30) | -8
#d9@2 .1 | patter(24,1.5) | -12
#d10 .41 | mix((pop(520),0),(notif(1),.03,.6)) | -5
#d10@5 .1 | mix(*[(mix((pop(430+60*(i%5)),0),(beep(760,.10),.02,.35)),i*.115) for i in range(9)]) | -5
#d10@10 1.59 | mix((click(2600,.04),0,2.0),(tok(900,.08),.0,.6)) | 1
#d10@10 1.68 | whoosh(.3,1500,600,300) | -8
#d10@10 2.0 | snoreB(0) | -6 | -.3
# ---- e: night two
#e1 0 | boom(40,1.8) | -1
#e1@2 0 | notif(0) | -1
#e1@2 .25 | keys(11,1.0) | -10
e1@8 .05 | tada() | -7
e1> -.12 | mix((click(2600,.04),0,2.0),(tok(900,.08),.0,.6)) | -2
#e2 0 | whoosh(.5,500,2600,800) | -7
#e2 .35 | ratchet(9,.45) | -9
#e2@3 .05 | creak(.6,20,50,.9) | -7
#e2@7 .05 | mix((bell(1318,1.0,.8),0),(bell(1046,1.2,.9),.22)) | -4
#e2@7 .55 | dcreak(.6) | -8
#e3 .1 | rustle(3.0,80) | -5
#e3 .5 | pings(18,2.4) | -9
#e3 .3 | snoreB(1) | -10
#e5 0 | dcreak(.7) | -6
#e5 .1 | wheels(3.2) | -3
#e5 .2 | gallop(1.4) | -10
#e5@6 0 | boom(42,1.6) | -3
#e5@6 .25 | creak(1.2,10,24,.6) | -4
#e5@6 1.0 | snoreB(2) | -12 | .4
#e6 .1 | heartb(1.3) | -10
#e6 .5 | shh(.6) | -6
#e6@4 .3 | tok(300) | -9
#e6@4 .6 | tok(330) | -9
#e6@4 .9 | tok(360) | -9
#e6@8 .1 | mix(*[(blip(i%3!=2),i*.21) for i in range(6)]) | -9
e6@16 .1 | mix((click(2600,.04),0,2.0),(tok(900,.08),.0,.6)) | -2
#e7 .5 | page() | -10
#e7@7 .25 | creak(.9,14,40,.8) | -3
#e7@7 .8 | vox('hm1') | -5
#e7@7 1.7 | mix((thud(84,.3),0),(wobble(1),.02,.8)) | -2 | .2
#e8 .60 | tok(260) | -7
#e8@5 .40 | whoosh(.6,300,2200,900) | 1
#e8@5 .45 | slidew(500,1150,1.5) | -11
#e9 .16 | stamp() | 9 | 0 | hall
#e9 .17 | boom(52,1.0) | 1
#e9 .85 | tok(240) | -6
#e9>-.12 .05 | vox('huh0') | -7 | -.3
#e9>-.12 .30 | vox('uhoh') | -2 | .1
#e10 .3 | rustle(.4,5) | -12
#e10@11 .1 | vox('hm0') | -10
#e10@16 .15 | scribble(1.35) | -3
#e11 .05 | wheels(1.0) | -9
e11> -.12 | police(1.5) | -4
#e11>-.05 .02 | dslam() | -2
#e11>-.05 .42 | pile(12,1.1) | -2
#e11>-.05 .55 | pwhistle(.5) | -6 | .3
#e11>-.05 1.1 | blip() | -3 | -.7
# ---- f: night three
#f1 0 | boom(40,1.8) | -1
#f1 1.55 | flap(3,.35) | -4
#f1 1.6 | swish() | -4
#f2 0 | royal() | -5
#f2@4 0 | churchb(62) | -6
#f2@8 .05 | birdy() | -7 | .3
#f2@8 .6 | rustle(.4,5) | -9
#f3 .1 | duck(0) | -5
#f3 .45 | duck(1) | -5
#f3 .8 | duck(0) | -5
#f3@3 .2 | tok(480) | -8
#f3@5 .15 | mix((thud(130,.2),0),(thud(120,.2),.2)) | -4
#f3@7 .15 | duck(2) | 1
#f3@7 .55 | duck(3) | 1
#f3@7 1.0 | duck(1) | 0
#f4 .2 | dcreak(.5) | -11
#f4 .35 | mix(*[(duck(i),i*.33) for i in range(5)]) | -3
#f4 2.15 | vox('huh0') | -4 | -.3
#f4 2.45 | vox('huh1') | -4 | .3
#f5 .55 | mix(*[(pop(330*1.12**i),i*.26) for i in range(8)]) | -7
#f6 .1 | servo(.25) | -16
#f6 .7 | mix((tick(2400),0),(tick(2100),.12)) | -14
#f6@7 .05 | steps(11,.13) | -9
#f6@7 .3 | mix(*[(duck(i),i*.19) for i in range(8)]) | -8
#f7 .1 | mix((squeak(.3,700,1100),0),(squeak(.3,900,650),.38)) | -10
#f7@4 .15 | bubbles(.9,9) | -5
#f7@4 .55 | crunch(3,.25) | -6
#f7@8 .1 | bubbles(1.8,10) | -10
#f7@8 .74 | stamp() | -2
#f7@8 .95 | ding(1568) | -9
#f8 .0 | dcreak(.9) | -7
#f8 .5 | footsteps(4,.27) | -7
#f8@6 .1 | cuffs() | -13
#f9 .05 | whoosh(.3) | -12
f9> .02 | crowd(['me0','me1','me2','me3','me4','me5','me6','me7'],.42) | 2
#f10 .1 | mix((thud(70,.4),0),(thud(78,.4),.25),(thud(86,.4),.5)) | -6
f10@10 0 | pop(400) | -5
f10@13 0 | pop(470) | -5
f10@16 0 | pop(540) | -5
f11@1 0 | mix(*[(tick(2600),i*.05) for i in range(6)]) | -8
f11@3 0 | notif(2) | -8
f11@5 0 | flash() | -8
#f11@6 .52 | ding(1318) | -6
f11@11 0 | ding(1568) | -5
#f11@12 .40 | ding(1318) | -9
#f11@12 1.0 | buzz(.4,130) | -2
#f13 .5 | bones(6,.8) | -9
#f13 1.3 | creak(.7,16,34,.8) | -10
#f14 .1 | snoreB(0) | 3 | 0 | hall
#f14 .9 | blip() | -5 | -.7
# ---- g: night four
#g1 0 | boom(40,1.8) | -1
#g1 .05 | motor(1.4) | -6 | -.3
#g1 1.05 | skid() | -11
#g2 .1 | page() | -7
#g2 .75 | whoosh(.25) | -9
#g2@5 .1 | mix(*[(tick(1800+220*(i%5)),i*.055) for i in range(18)]) | -9
#g2@11 .05 | keys(12,1.3) | -11
#g2@11 .33 | mix(*[(buzz(.10,170),i*.235) for i in range(5)]) | -10
#g3 .05 | pup(.9) | -8
#g3 .3 | vanfan(1.3) | -12
#g3@5 .1 | flap(9,2.2) | -9
#g3@5 .3 | hiss(1.4) | -13
#g3@5 .9 | alarm(4,1300,.30) | -11
#g4 1.05 | vox('uhoh') | -4
#g5 0 | dwoosh(1.2) | -9 | 0 | space
#g5 .2 | chain(26,2.6) | -13 | 0 | space
#g5@5 .3 | whoosh(2.0,200,900,250) | -9
#g6 .35 | mix(*[(st(horn(300*1.09**(i%7),.12),(-1)**i*.6),i*.13) for i in range(11)]) | -12
g6@11 .05 | pdown(1.3,320,32) | -3
g6> .35 | exhale(.6) | -12
#g7 .15 | buzz(.45,110) | -3
#g7@3 .2 | crickN(3) | -9
#g7@3 .8 | vox('hm1',.8) | -8
#g8@4 .1 | purr(1.2) | -13
#g8@9 .15 | steps(3,.10) | -10
#g8@9 .58 | boing(150,.7) | 1
#g8@9 .59 | zap(.3) | -6
#g8@9 1.08 | body(2) | -2 | -.4
#g9 .1 | exhale(1.0) | -9
#g9@7 .1 | page() | -5
#g9@7 .7 | ratchet(18,1.0) | -8
g9> .02 | kaching() | -7
#g10 .1 | pwhistle(.4) | -5 | -.3
#g10 .9 | police(1.0) | -14
#g10>.10 .35 | meowB(2) | -4
#g10>.10 .15 | blip() | -4 | -.7
# ---- h: upstairs
#h1 0 | boom(44,1.4) | -5
#h1 .2 | reel(1.4,10) | -17
h2@7 .02 | dun(38) | -2
#h3 .05 | swish() | -11
h3@2 .0 | pop(420) | -7
h3@4 .15 | page() | -7
h3@7 .0 | mix(*[(tick(2100+90*i),i*.075) for i in range(12)]) | -9
#h3@9 .2 | rustle(.3,4) | -9
#h3@9 .6 | latch() | -8
#h3@13 1.1 | rustle(.3,4) | -10
#h4 .1 | thud(80,.3) | -6
#h4 .4 | steps(4,.28) | -11
#h4@7 .19 | slam(1.0) | -2
#h4@7 .24 | buzz(.4,140) | -7
#h4@12 .15 | crowd(['mine0','mine1','huh0','huh1','huh2'],.25) | 0
#h5 .5 | mix((scribble(.35),0),(pop(400),.02,.7)) | -7
h5@8 .2 | mix((scribble(.3),0),(pop(450),.02,.7)) | -7
h5@8 .5 | mix((scribble(.3),0),(pop(520),.02,.7)) | -7
h6> .05 | snoreB(1) | 0 | 0 | hall
#h7 .05 | rustle(1.3,26) | -5
#h7@5 .1 | page() | -8
h7@7 .12 | shine() | -13
#h8 .3 | dcreak(1.0) | -4 | 0 | out
h8@8 .15 | tok(240) | -5
#h8@10 .1 | mix((tone(5,.09),0),(tone(5,.09),.13),(tone(5,.09),.26),(tone(2,.09),.42),(tone(7,.09),.55),(tone(1,.09),.68)) | -8
h8> .02 | vox('hello') | -8 | .5 | room
# ---- i: night five
#i1 0 | boom(40,1.8) | 0
#i1 .05 | motor(1.5,60) | -4 | -.5
#i1 .45 | motor(1.4,55) | -5 | .5
#i1@4 .238 | mix((tok(500,.12,1),0),(metal(420,.4,6,.3),0,.4),(crackle(.3,8),.02,.6)) | 1
#i1@4 .714 | mix((tok(480,.12,1),0),(metal(410,.4,6,.3),0,.4),(crackle(.3,8),.02,.6)) | 1
#i1@4 1.19 | mix((tok(460,.12,1),0),(smash(.4,30,.5),0,.2),(zap(.3),.02,.4)) | 1
#i1@10 0 | carpass() | 2
#i1@10 .1 | motor(1.3,48) | -4
#i1@10 .75 | horn(311,.35) | -6
#i2 .1 | shine() | -13
#i2@4 .1 | patter(18,1.7) | -9
#i3 .1 | mix(*[(knock(1),i*.26) for i in range(8)]) | -4
#i3 1.05 | vox('push0') | -2 | -.1
#i3 1.55 | vox('push1') | -2 | .2
#i3 .2 | creak(1.9,16,26,.5) | -9
#i4 .05 | motor(2.4,50) | -4 | .3
#i4 .2 | skid(55) | -9 | .3
#i4 .3 | crowd(['push0','push2','push4','push5'],.3) | -1
#i4 1.4 | crowd(['push1','push3','push4','push5'],.3) | -1
#i5 .25 | crowd(['oof2','oof5','oof7','push1'],.7) | -4
#i5@7 .2 | crickN(4) | -9
#i5@7 1.2 | snoreB(2) | -10 | -.5
i6> -.06 | ding(1318) | -2
#i6>-.08 .80 | clapB(1) | 2 | 0 | out
#i6>-.08 .90 | vox('oof2',.85) | -4
#i7 .05 | dcreak(.8) | -6
#i7 .4 | gust(2.0) | -8
#i7 .7 | patter(14,1.6) | -12
i7> -.1 | dslam() | -5
#i8 .1 | dcreak(.5) | -9
#i8 .9 | clothes() | -9
#i8@6 .1 | mix((latch(),0),(chain(6,.3),.02,.4)) | -8
#i8@6 1.0 | pop(480) | -6
i8> .02 | ding(1175) | -8
#i9 .7 | wobble(2) | 3 | -.1 | hall
#i9 1.35 | wobble(3) | 3 | -.1 | hall
#i9>-.08 .15 | wobble(4) | 5 | 0 | hall
#i9>-.08 .85 | wobble(5) | 5 | 0 | hall
#i10 .35 | wobble(2) | -7 | -.3 | hall
#i10 1.1 | wobble(3) | -7 | -.3 | hall
#i11 .3 | mix((tok(520),0),(tok(560),.28),(tok(520),.56)) | -6
#i11 1.2 | saws(1.3) | -9
#i12 .15 | saws(1.65) | -1
#i12@9 .15 | wobble(1) | 1 | -.1 | hall
#i12@9 .75 | wobble(3) | 1 | -.1 | hall
#i12@15 .05 | saws(1.4) | -1
#i12>-.05 .25 | wobble(2) | 1 | -.1 | hall
#i12>-.05 .80 | wobble(4) | 0 | -.1 | hall
#i13 .05 | mix((metal(720,.8,7,.8),0),(boing(300,.5),0,.3)) | -7
#i13@3 .05 | saws(1.75) | -7 | .2
#i13@3 .3 | crunch(4,.5) | -8 | -.4
#i13@3 .9 | snoreB(0) | -12
#i13@10 .05 | mix(*[(tick(1500),i*.055) for i in range(24)]) | -15
#i13@14 .35 | whoosh(.25) | -10
#i13@14 1.05 | crunch(5,.45) | -4
#i13@14 1.65 | crunch(4,.4) | -5
#i14 .1 | birdy() | -9 | -.5
#i14 1.1 | birdy() | -10 | .5
i14@5 .1 | pop(460) | -6
#i15 .20 | wobble(1) | 8 | 0 | hall
#i15 .42 | wobble(3) | 7 | 0 | hall
#i15@2 .45 | vox('waa',.95) | -3 | .1 | hall
#i16 .05 | motor(2.6,43) | -7 | -.3
#i16 .7 | hiss(.9) | -7 | -.3
#i16 1.1 | cuffs() | -8
#i16 1.9 | blip() | -4 | -.7
# ---- j: the good night
#j1 .25 | wobble(1) | 0 | 0 | hall
#j1 .95 | wobble(2) | 0 | 0 | hall
#j1@5 .5 | mix(*[(tick(1900+60*i),i*.05) for i in range(14)]) | -11
#j2 .35 | swish(.25,2400) | -12
#j2 1.15 | swish(.25,2600) | -12
#j2 1.75 | meowB(2) | -6 | .4
#j3 .1 | shine() | -3
#j3@7 1.55 | pop(420) | -5
#j3@7 .9 | rustle(.3,4) | -13
#j4 .45 | creak(.25,40,80) | -6
#j4 .72 | mix((tok(300,.16,.8),0),(thud(110,.25),0,.6),(latch(),.02,.6)) | 5 | 0 | hall
j4@2 .12 | choir(1.9,(60,64,67,72,76,79)) | -3
j4@2 .16 | harp(1,72,12,.05) | -8
#j4>-.12 .3 | exhale(.8) | -7
#j5 .03 | mix(*[(alarm(2,1050,.16),i*.62) for i in range(5)]) | -1
#j5 .05 | pop(300) | -7
#j5@6 .0 | thud(70,.4) | -6
#j5@6 .75 | mix(*[(alarm(2,1050,.16),i*.62) for i in range(5)]) | -7
#j5@11 .1 | buzz(.18,150) | -8
j5@15 .15 | buzz(.18,140) | -8
#j6 .3 | mix(*[(alarm(2,1050,.16),i*.62) for i in range(5)]) | -8
#j6>-.1 .1 | hiss(.8) | -14
#j7 .25 | mix(*[(alarm(2,1050,.16),i*.62) for i in range(6)]) | -4
#j7 .9 | crunch(3,.2) | -9
#j7>-.06 .9 | splat() | -6
#j7>-.06 1.35 | mix(*[(alarm(2,1050,.16),i*.31) for i in range(2)]) | -3
#j8 0 | mix((bell(1318,1.2),0),(bell(1760,1.5),.13)) | 1
#j8 .06 | pdown(.4,500,120) | -12
#j8 .95 | exhale(.9) | -6
#j9 .35 | snoreB(2) | -6
#j9@8 .2 | snoreB(1) | -9
#j9@8 2.2 | mix((tok(600,.1),0),(rustle(.2,3),0,.6)) | -8
#j10 1.55 | meowB(3) | -4
# ---- k: night six
#k1 0 | boom(40,1.8) | -1
#k1 .05 | woo(2.4,294) | -7 | 0 | hall
#k1 .02 | dcreak(.7) | -10
#k1@4 .05 | knock(2,.12) | -8
#k1@9 .05 | mix((churchb(67)[:N(2.2)],0),(churchb(71)[:N(2.0)],.45)) | -9
#k1@9 .5 | flap(4,.5) | -14
#k2 .1 | servo(1.0) | -10 | -.3
#k2 .15 | steps(5,.25) | -16
#k2@5 .1 | bubbles(.8,7) | -9
#k2@8 .1 | snoreB(0) | -9 | -.2
#k2@8 .55 | keys(8,.8) | -7 | .5
#k3 .15 | swish(.18,3400) | -6
#k3 .44 | mix((pop(420),0),(tok(420),.02,.5)) | -5
#k3@2 .69 | latch() | -1
#k3>-.08 .2 | steps(7,.2) | -15
#k3>-.08 1.47 | dslam() | -7 | 0 | big
#k5 .1 | motor(1.4,55) | -13 | .5
#k5 .3 | gull() | -10 | -.5
#k5@6 1.3 | gull() | -14 | .6
#k6 .05 | mix((latch(),0),(latch(),.16)) | -1
k6@3 -.1 | creak(.5,24,40,1.2) | -10
#k6>-.1 .5 | gull() | -15 | -.6
k7@2 -.14 | scratch() | -4
k7> -.08 | wahwah() | -2
#k7>-.05 .8 | gull() | -5 | .5 | out
#k8 .1 | kettle(1.25) | -5
#k8 .2 | hiss(1.0) | -9
#k8@4 .1 | patter(12,1.4) | -8
#k8@4 .35 | vox('nooo1',1.15) | -7 | -.2 | out
#k9 .15 | steps(6,.24) | -12
#k9@10 .15 | bell(2349,1.6,1.1) | -1
#k9@10 .45 | bell(2349,1.6,1.1) | -3
#k9>-.05 .1 | scribble(1.0) | -4
#k9>-.05 1.36 | cuffs() | 2
#k9@10 .75 | blip() | -7 | -.7
# ---- l: night seven
#l1 0 | boom(36,2.0) | 2
#l1 .2 | rustle(.5,8) | -5
#l1@2 .02 | patter(80,2.3) | 0
#l1@2 .02 | walla(2.35,34) | -5
#l1@2 .3 | gallopcrowd(2.0) | -5
#l2 .05 | smash(.6,60,.7) | -3
#l2 .1 | whoosh(.5,2200,900,400) | -6
#l2@3 .19 | mix((pop(180),0),(tok(200,.2,1),.02),(metal(330,.7,6,.6),.03,.4)) | 1
#l2@6 .05 | creak(.3,40,80,1.4) | -8
#l2@6 .65 | mix((body(1),0),(vox('oof6'),.02,.7)) | 1 | .2 | hall
#l2@9 .3 | page() | -9
#l2@9 1.2 | bell(2093,1.0,.7) | -11
#l3 .30 | metal(360,.9,9,.9) | 0 | -.3 | hall
#l3 .62 | metal(340,.9,9,.9) | -2 | -.2 | hall
#l3@4 .55 | pop(250) | -3
#l3@8 .90 | squish() | -5
#l3@8 1.05 | squish() | -6
#l4@5 1.02 | clapB(1) | 10 | 0 | hall
#l4@5 1.12 | switch() | 1 | 0 | hall
#l4@5 1.05 | pdown(.6,500,40) | -7
#l5 .15 | mix(*[(pop(700+90*(i%4),.06),i*.085) for i in range(9)]) | -10
#l5@3 .3 | steps(9,.22) | -13
#l5@3 1.6 | vox('huh1') | -7 | -.4
#l5@3 2.0 | vox('huh2') | -7 | .4
#l6 .0 | whack() | -1
#l6 .1 | rustle(.4,6) | -8
#l6 .5 | vox('huh0') | -4
#l6+.88 .0 | whack() | -2
#l6+.88 .1 | mix(*[(mix((whoosh(.14,500,1400,700),0),(thud(150,.16,1.2),.07,.8)),i*.285) for i in range(3)]) | -3
#l6+1.76 .0 | body(2) | 0
#l6+1.76 .15 | vox('oof5',.9) | -4
#l6+1.76 .3 | laugh(.55) | -6
#l6+2.64 .0 | whack() | -3
#l6+2.64 .15 | vox('police') | 0
#l6+2.64 .60 | cuffs() | -3
#l6+3.52 .0 | patter(30,.85) | -3
#l6+3.52 .05 | crowd(['mine0','oof4','huh1','moo'],.4) | -5
#l7 .1 | chain(9,1.6) | -8 | .3
#l7 .3 | stretch(1.4) | -9 | .3
#l7 1.7 | vox('push1',1.1) | -8 | .3
#l8 1.18 | pop(520) | -3
#l8 1.2 | shine() | -10
#l8@10 .1 | chain(7,1.0) | -9 | .3
#l9 .05 | patter(20,1.9) | -7
#l9 .1 | chain(18,1.8) | -8
#l9 .5 | stretch(1.4) | -7
#l10 .2 | mix(*[(beep(392*2**(i/12*1.0),.07),i*.13) for i in range(13)]) | -11
#l10@6 .05 | ratchet(16,.8) | -8
#l10@10 .1 | mix(*[(pop(380*1.09**i),i*.24) for i in range(10)]) | -8
#l11 .5 | creak(1.3,7,24,.55) | 3 | 0 | hall
l11@5 .1 | mix((metal(2300,.3,6,.12),0),(metal(2500,.25,6,.10),.13,.7),(metal(2700,.2,6,.08),.21,.5)) | -4
#l11 2.35 | creak(.6,10,30,.6) | 5 | 0 | hall
l12@1 .41 | splat() | 0 | 0 | hall
l12@1 .69 | splat() | -7 | 0 | hall
#l13 .15 | creak(1.0,18,42,.9) | -1 | 0 | hall
#l13 1.12 | wobble(1) | -2 | 0 | hall
#l13+1.40 .05 | creak(.55,12,55,.5) | 0 | 0 | hall
#l13+1.40 .62 | snap() | 12 | 0 | hall
#l13+2.40 .35 | vox('uhoh') | 3 | 0 | hall
#l13+3.60 .02 | bombf(1.75,1900,430) | 5
#l13+3.60 .10 | crowd(['oof4','nooo1','nooo0','moo','waa'],.15,(1.0,1.2)) | -2
#l13+4.80 .30 | snoreB(0) | -7
#l13+4.80 .62 | bigcrash() | 19 | 0 | hall
#l13+4.80 .62 | cine() | 3
#l13+5.62 .95 | spindown(1.4) | -4 | .5 | hall
#l13+5.62 .7 | chain(6,1.2) | -13 | .3 | hall
#l14 0 | swish() | -9
#l14 .35 | slidew(1500,190,.75) | -3
#l14 1.08 | mix((slam(1.1),0),(pile(5,.35),.02,.6)) | 0
#l14>-.05 .05 | wahwah() | -2
#l15 .3 | rustle(.3,4) | -11
#l15 .7 | snoreB(2) | -5
#l16 .43 | clapB(0) | 9 | -.2 | hall
#l16 .97 | clapB(2) | 10 | -.2 | hall
#l16 1.08 | switch() | 1 | 0 | hall
#l16 1.02 | pup(.3) | -12
#l16>-.08 .05 | crowd(['oof2','oof5','oof0','oof7','oof1'],.5,(.85,1.0)) | -2
#l16>-.08 .3 | pwhistle(.4) | -7 | .5
l17@0 .0 | cuffs() | -4
l17@0 .1 | ding(1046) | -4
l17@1 .0 | cuffs() | -4
l17@1 .1 | ding(1175) | -3
l17@2 .0 | cuffs() | -4
l17@2 .1 | ding(1318) | -2
#l18 .2 | page() | -9
l18> .02 | vox('hm0') | -5
# ---- m: upstairs again
#m1 .05 | whoosh(1.9,150,700,300) | -11
#m2 .1 | laugh(1.0,50) | -8
#m2 1.05 | mix((stamp(),0),(boom(50,1.0),0,.8)) | 3
#m3 .05 | keys(22,1.5) | -5
#m3 .12 | mix(*[(pop(360*1.05**i,.06),i*.124) for i in range(12)]) | -11
#m3@7 .2 | coins(26,1.4) | -6
#m3@7 1.2 | laugh(1.2,48) | -4
#m4 .05 | buzz(.6,98) | 2
#m4 .08 | pdown(1.1,420,34) | -3
#m4 .75 | vox('nooo0') | 3 | 0 | tower
#m5@2 .1 | ratchet(34,2.4) | -11
#m5@2 0 | swish() | -11
#m6 .10 | pup(.9,120,900) | -10
#m6 1.08 | ding(1568) | 0
#m6@7 0 | whoosh(.4) | -9
#m6@7 .15 | pings(22,1.0) | -6
#m6@10 .15 | cheer(1.7) | -2
#m6@10 .5 | kaching() | -7
#m7 .1 | mix(*[(mix((click(2500,.04),0,2),(pop(420+50*i),.01,.6)),i*.12) for i in range(6)]) | -4
#m7@5 .05 | buzz(.4,130) | -2
#m7@10 .1 | gust(.6) | -13
#m7@13 .25 | mix((beep(425,.2),0),(beep(425,.2),.38)) | -7
m7@19 -.05 | mix((stamp(),0),(boom(48,1.2),0,.8)) | 7
#m8 .1 | footsteps(3,.24) | -10
#m8 .2 | mix(*[(tick(1700),i*.3) for i in range(5)]) | -16
#m8>-.05 .5 | mix((bubble(),0),(bubble(),.12,.6)) | -3
#m8>-.05 1.0 | drip() | -6
#m9 .70 | flash() | 2
m9@2 .05 | mix((blip(),0),(bell(1568,1.4),.12,.7),(bell(2093,1.6),.26,.7)) | 1 | -.4
m9> .02 | mix((slam(1.2),0),(metal(260,1.6,9,1.0),0,.5)) | 2 | 0 | hall
# ---- n: who sent it back
#n1 .02 | walla(1.05,30) | -9
#n1 .1 | chain(12,.8) | -11
#n1@3 .0 | mix(*[(mix((click(3000,.03),0,1.5),(fwoosh(1.2)[:N(.2)].mean(1),0,.3)),i*.115) for i in range(7)]) | -5
#n1@5 .15 | snoreB(1) | -3
#n1@5 1.4 | wobble(2) | -4
#n2 .02 | cheer(2.5) | -1
#n2 .10 | crowd(['ty0','ty1','ty2','ty3','ty4','ty5','ty6','ty7'],.10) | -1
n2@12 .07 | mix((slam(.9),0),(tok(200),0,.6)) | 2 | -.4
n2@14 .07 | mix((slam(.9),0),(horn(233,.5),.03,.5)) | 3 | 0
n2@16 .07 | mix((slam(.9),0),(kaching(),.05,.6)) | -3 | .4
#n3 .5 | vox('hm0') | -1
#n3@4 .1 | crickN(6) | -7
#n3@4 1.3 | vox('hm1',.7) | -9 | -.4
n4> -.1 | mix((pop(260),0),(boing(180,.6),.02,.6)) | -1
#n4>-.05 .25 | exhale(.9) | -3
#n5 .05 | swish() | -11
#n5 .5 | rustle(.3,4) | -12
#n6 0 | rewind(.55) | -1
#n6 .28 | ding(1175) | -6
#n6@3-.10 0 | rewind(.45,1.1) | -4
#n6@3-.10 .35 | ding(1318) | -6
#n6@6 0 | rewind(.45,1.0) | -5
#n6@6 .35 | ding(1397) | -6
#n6@9 0 | rewind(.45,1.1) | -5
#n6@9 .30 | ding(1568) | -5
#n6>+.05 0 | rewind(.40,1.2) | -6
#n6>+.05 .28 | ding(1760) | -4
#n7 .1 | steps(2,.3) | -13
#n7@5 .1 | shine() | -4
#n7@10 .1 | latch() | -7
n8@0 .0 | tone(1,.16) | -4
n8@1 .0 | tone(2,.16) | -4
n8@2 .0 | tone(3,.16) | -4
n8@3 .0 | tone(4,.16) | -4
n8@3 .45 | mix((bell(1318,1.0),0),(bell(1760,1.3),.11)) | -3
n8> .02 | crickN(2) | -11
#n9 .05 | reel(2.3,20) | -10
#n9 .8 | shh(.7) | -8 | .5
#n9@7 .3 | mix((pop(400),0),(latch(),.03,.7)) | -5
#n9@7 .8 | mix((pop(500),0),(latch(),.03,.7)) | -5
#n9@13 .30 | mix((slam(.5),0),(metal(300,.5,7,.4),0,.4)) | -3
#n9@13 .8 | ratchet(24,1.2) | -9
n9> -.1 | shh(.6) | -7
#n10 .10 | stamp() | 1
#n10 .2 | ding(1568) | -4
#n10@4 .05 | keys(5,.4) | -8
#n10@4 .3 | pop(440) | -7
#n11 .3 | purr(3.0) | -11 | .1
#n11 .5 | mix(*[(tick(3100+200*(i%2)),i*.31) for i in range(10)]) | -13 | -.2
#n11 2.4 | mix((glass(4,.4,2600,5200,.7),0),(tok(700,.1),0,.4)) | -12
#n12 .55 | pings(30,1.6) | -2
#n12@8-.10 .1 | notif(0) | -5
n12@10 .1 | pop(400) | -7
n12@13 .1 | pop(500) | -7
#n13 .1 | latch() | -6
#n13 .9 | chain(5,.4) | -7 | .3
#n13@8 .1 | page() | -7
n13> -.35 | shine() | -13
#n14 .1 | mix(*[(tick(3100+200*(i%2)),i*.27) for i in range(5)]) | -10
#n14@6 .45 | mix((tok(300,.16,.8),0),(thud(110,.25),0,.6)) | 0
n14> .02 | meowB(1) | -8 | .4
#n15 1.0 | pop(420) | -5 | -.4
#n15 1.40 | pop(480) | -5 | .4
#n15 1.80 | pop(540) | -5 | -.4
#n15 1.5 | snoreB(0) | -11 | .2
#n16 .9 | shh(.9) | -4
#n16 2.6 | snoreB(1) | -9 | .2
#n16 5.4 | snoreB(2) | -10 | .2
#n16 8.2 | snoreB(0) | -11 | .2
#n16 4.6 | purr(3.0) | -15 | -.1
#n16 11.1 | snoreB(1) | -12 | .2
"""
# (start, end, theme, options, level dB, how it stops: cut | fade | tape | ring)
MU = [
('#a1 0', '#a6 .05', 'tense', dict(bpm=100), 1, 'cut'),
('#a7 0', '#a9 .10', 'sneak', dict(bpm=126, light=1), 1, 'ring'),
('#b1 0', '#c1 -.05', 'explain', dict(bpm=116), 0, 'ring'),
('#c1 0', '#c3 0', 'bank', dict(bpm=118), 0, 'tape'),
('#c4 0', '#c5 -.02', 'bank', dict(bpm=118), 0, 'cut'),
('#c6 0', '#c10@5 .05', 'explain', dict(bpm=118, tr=5, lead=0), 0, 'ring'),
('#c11 0', '#c12@6 .02', 'bank', dict(bpm=112, tr=2), 0, 'cut'),
('#c13 .0', '#c14 0', 'bank', dict(bpm=124, tr=2), 0, 'ring'),
('#c14 0', '#c15 0', 'sneak', dict(bpm=104, light=1), 0, 'ring'),
('#c15 0', '#d1 -.02', 'home', dict(bpm=92), 1, 'fade'),
('d2@4 .5', '#d5>-.05 0', 'sneak', dict(bpm=112), 0, 'cut'),
('#d5>-.05 0', '#d8 .17', 'ballet', dict(bpm=168), 5, 'cut'),
('#d9 .1', '#d10 0', 'sneak', dict(bpm=120, light=1), 0, 'ring'),
('#d10 0', '#e1 -.02', 'explain', dict(bpm=116), 0, 'tape'),
('#e1 .1', '#e2 0', 'sneak', dict(bpm=112, tr=2, lead=70), 0, 'ring'),
('#e2 0', '#e3 .1', 'explain', dict(bpm=118, tr=2), 0, 'ring'),
('#e3 .1', '#e6@4 0', 'sneak', dict(bpm=112, tr=2, lead=70), 0, 'ring'),
('#e6@4 0', '#e7 0', 'explain', dict(bpm=118, tr=2, lead=0), 0, 'ring'),
('#e7 0', '#e9 .14', 'mystery', dict(bpm=104, tr=2), 1, 'cut'),
('#e10 0', 'e11> -.2', 'sneak', dict(bpm=116, tr=2, lead=70), 0, 'cut'),
('#f1 .1', '#f8 0', 'jazz', dict(bpm=132), 0, 'ring'),
('#f8 .1', '#f9 1.6', 'mystery', dict(bpm=100, tr=-5), 0, 'cut'),
('#f10 0', '#f12 .3', 'explain', dict(bpm=116, tr=-2), 0, 'ring'),
('#f12 .3', '#f14 .05', 'mystery', dict(bpm=92, tr=-5), 0, 'fade'),
('#g1 .1', '#g4 .0', 'tech', dict(bpm=124), 0, 'cut'),
('#g5 0', '#g7 0', 'space', dict(bpm=72), 3, 'cut'),
('#g8 0', '#g9 0', 'tech', dict(bpm=124), 0, 'ring'),
('#g9 0', '#h1 -.02', 'sneak', dict(bpm=100, tr=-2), 0, 'ring'),
('#h1 0', '#h3 0', 'villain', dict(bpm=120), 0, 'ring'),
('#h3 0', '#h5 0', 'explain', dict(bpm=116, tr=-3), 0, 'ring'),
('#h5 0', '#h7@5 1.0', 'villain', dict(bpm=120), 0, 'cut'),
('#h8 0', '#i1 -.02', 'villain', dict(bpm=126), 0, 'ring'),
('#i1 .05', '#i6 .0', 'bikers', dict(bpm=104), 0, 'cut'),
('#i7 0', '#i9 .5', 'sneak', dict(bpm=108, tr=-1), 0, 'fade'),
('#i11 0', '#i14 0', 'country', dict(bpm=120), 0, 'ring'),
('#i14 0', '#i15 .1', 'morning', dict(bpm=84), 1, 'cut'),
('#i16 0', '#j1 0', 'bikers', dict(bpm=104), -1, 'ring'),
('#j1 0', '#j4 .5', 'sneak', dict(bpm=104, light=1, dr=0), 0, 'cut'),
('#j5 .3', '#j7>-.06 .8', 'mystery', dict(bpm=116), 0, 'cut'),
('#j9 0', '#k1 -.05', 'home', dict(bpm=88, lead=73), 2, 'fade'),
('#k1 .1', '#k5 0', 'ghost', dict(bpm=92), 1, 'fade'),
('#k5 0', 'k7@2 -.08', 'island', dict(bpm=108), 0, 'tape'),
('#k8@4 .0', '#l1 -.03', 'sneak', dict(bpm=118, tr=-3), 0, 'ring'),
('#l1 0', '#l2@9 0', 'fight', dict(bpm=138), 3, 'cut'),
('#l3 0', '#l4@5 1.0', 'tense', dict(bpm=100, tr=2), 1, 'cut'),
('#l6 0', '#l7 0', 'fight', dict(bpm=150, tr=1), 2, 'cut'),
('#l7 0', 'l12@1 .38', 'bubble', dict(), 2, 'cut'),
('#l15 0', '#l16 .4', 'mystery', dict(bpm=88), -1, 'cut'),
('#l17 .0', '#m1 0', 'sneak', dict(bpm=120, light=1), 0, 'ring'),
('#m1 0', '#m4 .03', 'villain', dict(bpm=126), 1, 'cut'),
('#m5@2 0', '#m6 0', 'mystery', dict(bpm=104), 0, 'ring'),
('#m6 0', '#m7 0', 'explain', dict(bpm=122, tr=3), 1, 'cut'),
('#m7 0', '#m7@17 .4', 'villain', dict(bpm=104, tr=-2), 0, 'tape'),
('#m8 0', 'm8> .05', 'mystery', dict(bpm=92, tr=1), 0, 'cut'),
('#m9 .0', 'm9> .0', 'sneak', dict(bpm=126, light=1), 1, 'cut'),
('#n1 0', '#n3 0', 'victory', dict(bpm=126), 1, 'ring'),
('#n4>-.05 .0', '#n5 0', 'home', dict(bpm=100), 1, 'ring'),
('#n5 0', '#n7 0', 'mystery', dict(bpm=100), 1, 'ring'),
('#n7 0', '#n9 -.05', 'sneak', dict(bpm=104, tr=0, lead=71), 1, 'ring'),
('#n9 0', '#n10@4 1.0', 'spy', dict(bpm=112), 1, 'ring'),
('#n11 0', '#n14@6 2.2', 'home', dict(bpm=88), 2, 'ring'),
('#n15 0', '#n16 .3', 'sneak', dict(bpm=108, light=1), 0, 'ring'),
('#n16 .5', 'END -.02', 'lullaby', dict(bpm=74), 5, 'fade'),
]
# room tones by set
AM = dict(hall=('hallair', -43), front=('street', -39), tower=('officeair', -43), van=('vanair', -39), kitchen=('kitchenair', -43), island=('beach', -27), space=('spaceair', -40), y73=('labair', -42), cell=('hallair', -40), police=('dayair', -38), desk=('officeair', -43), vault=('hallair', -40))
NIGHTSET = {'#c8', '#c8@7', '#g1', '#a8', '#a8@3', '#d9@2', '#h8', '#i1', '#i1@10', '#i2', '#i2@4', '#i3', '#i4', '#i5', '#i5@7', '#i6', '#i6>-.08', '#l1', '#l1@2', '#m1'}
