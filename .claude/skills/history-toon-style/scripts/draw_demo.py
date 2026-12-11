#!/usr/bin/env python3
"""Draw demo shots in the history-toon style as SVG (no AI model needed).

Writes one SVG per shot to <outdir>/svg/. Render them to PNG with render_svg.js.
These are hand-built vector approximations of the look in SKILL.md: flat ink
characters over blurred, hazy, sun-striped painterly backgrounds.
usage: draw_demo.py <outdir>
"""
import os
import random
import sys

W, H = 720, 1280
INK = "#141018"
SKIN = "#F2A39A"
SKIN_SH = "#E07F78"
BLUSH = "#F58A5C"
VERM = "#E5303A"
PERI = "#6C6FD0"
INDIGO = "#3A3C8C"
NAVY = "#262A5E"
PINK = "#F2449A"
LEMON = "#F7E03A"
ORANGE = "#F57A2A"
MINT = "#A8D8A0"
AMBER = "#FFC46B"
CORAL = "#F0475A"
GOLD = "#F2C230"

DEFS = f"""
<defs>
  <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="brush" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9 0.08" numOctaves="2" seed="9" result="t"/>
    <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 14 -12.3" result="specks"/>
    <feComposite in="specks" in2="SourceGraphic" operator="in" result="s"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge>
  </filter>
  <filter id="dof" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="dof2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="haze" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="paper">
    <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="5"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.16 0"/>
  </filter>
</defs>"""


def svg(body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            f'{DEFS}{body}<rect width="{W}" height="{H}" filter="url(#paper)" style="mix-blend-mode:overlay"/></svg>')


def P(d, fill, sw=5, stroke=INK, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'


def L(d, sw=3.5, col=INK):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


# --------------------------------------------------------------- characters
def heroine_full(cx, top, s):
    """Full-body heroine walking toward the camera. s = height in px."""
    k = s / 600.0
    def T(x, y):
        return f"{cx + x * k:.1f},{top + y * k:.1f}"
    sw = max(2.0, 4 * k)
    out = []
    # hair behind
    out.append(P(f"M{T(-40,20)} C{T(-70,120)} {T(-75,230)} {T(-60,300)} L{T(60,300)} C{T(75,230)} {T(70,120)} {T(40,20)} Z", INK, sw, extra='filter="url(#brush)"'))
    # dress with train
    out.append(P(f"M{T(-45,110)} C{T(-80,250)} {T(-95,420)} {T(-120,600)} L{T(150,600)} C{T(110,560)} {T(95,420)} {T(60,250)} L{T(45,110)} Z", CORAL, sw))
    # phoenix pattern
    for (x, y, r) in [(-50, 300, 26), (40, 360, 30), (-30, 470, 34), (60, 520, 28), (0, 200, 20)]:
        out.append(f'<path d="M{T(x-r,y)} q{r*k:.1f},{-r*k:.1f} {2*r*k:.1f},0 q{-r*0.6*k:.1f},{r*0.8*k:.1f} {-2*r*k:.1f},0" fill="{GOLD}" stroke="{INK}" stroke-width="{sw*0.4:.1f}"/>')
    # sleeves
    out.append(P(f"M{T(-45,110)} C{T(-95,170)} {T(-105,270)} {T(-85,330)} L{T(-45,320)} C{T(-50,250)} {T(-40,190)} {T(-25,150)} Z", CORAL, sw))
    out.append(P(f"M{T(45,110)} C{T(95,170)} {T(105,270)} {T(85,330)} L{T(45,320)} C{T(50,250)} {T(40,190)} {T(25,150)} Z", CORAL, sw))
    # V neckline skin
    out.append(P(f"M{T(-20,100)} L{T(0,175)} L{T(20,100)} Z", SKIN, sw * 0.7))
    # sash
    out.append(P(f"M{T(-48,200)} L{T(52,200)} L{T(55,240)} L{T(-50,240)} Z", LEMON, sw))
    out.append(P(f"M{T(0,235)} L{T(-12,330)} L{T(10,330)} Z", LEMON, sw * 0.7))
    # neck + face
    out.append(P(f"M{T(-10,70)} L{T(-10,102)} L{T(10,102)} L{T(10,70)} Z", SKIN, sw * 0.7))
    out.append(P(f"M{T(-26,20)} C{T(-28,60)} {T(-12,82)} {T(0,84)} C{T(12,82)} {T(28,60)} {T(26,20)} C{T(22,-8)} {T(-22,-8)} {T(-26,20)} Z", SKIN, sw))
    # bangs + top
    out.append(P(f"M{T(-30,30)} C{T(-34,-14)} {T(34,-14)} {T(30,30)} L{T(-30,30)} Z", INK, sw * 0.6))
    # eyes, lips
    out.append(L(f"M{T(-17,44)} L{T(-6,42)}", sw * 0.9))
    out.append(L(f"M{T(6,42)} L{T(17,44)}", sw * 0.9))
    out.append(f'<ellipse cx="{cx:.1f}" cy="{top + 66 * k:.1f}" rx="{6*k:.1f}" ry="{3*k:.1f}" fill="{VERM}"/>')
    # feet
    out.append(P(f"M{T(-20,600)} l{8*k:.1f},{-14*k:.1f} l{8*k:.1f},{14*k:.1f} Z", GOLD, sw * 0.5))
    return f'<g filter="url(#ink)">{"".join(out)}</g>'


def soldier(x, y, s, flip=1):
    k = s / 100.0
    def T(a, b):
        return f"{x + a * k * flip:.1f},{y + b * k:.1f}"
    sw = max(1.4, 3.2 * k)
    o = []
    o.append(P(f"M{T(-26,40)} L{T(-30,100)} L{T(30,100)} L{T(26,40)} Z", "#1E2140", sw, extra='filter="url(#brush)"'))
    o.append(P(f"M{T(-30,95)} L{T(-28,120)} L{T(-6,120)} L{T(-6,95)} Z", "#B6F03C", sw * 0.7))
    o.append(P(f"M{T(6,95)} L{T(6,120)} L{T(28,120)} L{T(30,95)} Z", "#B6F03C", sw * 0.7))
    o.append(P(f"M{T(-30,45)} L{T(-40,80)} L{T(-26,84)} Z", "#B6F03C", sw * 0.7))
    o.append(P(f"M{T(-17,20)} C{T(-18,44)} {T(18,44)} {T(17,20)} C{T(16,4)} {T(-16,4)} {T(-17,20)} Z", SKIN, sw))
    o.append(P(f"M{T(-19,18)} C{T(-18,-4)} {T(18,-4)} {T(19,18)} Z", "#2A2E52", sw))
    o.append(P(f"M{T(18,35)} L{T(48,40)} L{T(48,118)} L{T(18,112)} Z", VERM, sw))
    o.append(P(f"M{T(24,44)} L{T(42,47)} L{T(42,108)} L{T(24,104)} Z", "#1A1020", sw * 0.5))
    o.append(L(f"M{T(-38,-40)} L{T(-38,110)}", sw * 0.8, "#2A2440"))
    o.append(P(f"M{T(-38,-62)} l{-6*k*flip:.1f},{18*k:.1f} l{6*k*flip:.1f},{6*k:.1f} l{6*k*flip:.1f},{-6*k:.1f} Z", GOLD, sw * 0.6))
    return f'<g filter="url(#ink)">{"".join(o)}</g>'


# --------------------------------------------------------------- shots
def shot_hall():
    vx, vy = 360, 470
    b = [f'<rect width="{W}" height="{H}" fill="{NAVY}"/>']
    # palace facade at the back (soft)
    b.append(f'<g filter="url(#dof2)"><rect x="170" y="170" width="380" height="300" fill="{PERI}"/>'
             f'<rect x="200" y="140" width="320" height="40" fill="#8A8CE0"/>'
             + "".join(f'<rect x="{200+i*46}" y="230" width="30" height="80" fill="#5355AE"/>' for i in range(7))
             + "".join(f'<line x1="170" y1="{330+i*22}" x2="550" y2="{330+i*22}" stroke="#7C7FD8" stroke-width="4"/>' for i in range(6))
             + '</g>')
    # floor
    b.append(f'<path d="M0,{vy} L{W},{vy} L{W},{H} L0,{H} Z" fill="{INDIGO}"/>')
    # sun stripes on the floor (diagonal, warm)
    for i in range(7):
        y0 = vy + 40 + i * i * 22 + i * 30
        b.append(f'<path d="M0,{y0} L{W},{y0 - 160 - i*10} L{W},{y0 - 130 + i*6} L0,{y0 + 22 + i*9} Z" fill="{VERM}" opacity="0.72"/>')
    # columns receding
    for side in (-1, 1):
        for i in range(6):
            t = i / 6.0
            x = vx + side * (340 - 300 * t) ** 1.0
            w = 70 * (1 - t) + 10
            top = 0
            bot = vy + (H - vy) * (1 - t) * 0.55 + 20
            b.append(f'<rect x="{x - w/2:.1f}" y="{top}" width="{w:.1f}" height="{bot:.1f}" fill="{VERM}"/>')
            b.append(f'<rect x="{x - w/2:.1f}" y="{top}" width="{w*0.28:.1f}" height="{bot:.1f}" fill="#B81E2C"/>')
    # haze and light shaft
    b.append(f'<path d="M80,0 L260,0 L620,1000 L300,1000 Z" fill="#FF8A80" opacity="0.28" filter="url(#haze)"/>')
    b.append(f'<ellipse cx="{vx}" cy="{vy+30}" rx="330" ry="120" fill="#9A9CF0" opacity="0.35" filter="url(#haze)"/>')
    # soldiers rows
    rows = []
    for side in (-1, 1):
        for i in range(8, -1, -1):
            t = i / 9.0
            s = 150 * (1 - t) + 22
            x = vx + side * (110 + 210 * (1 - t))
            y = vy + 10 + (H - vy - 330) * (1 - t) ** 1.25
            rows.append(soldier(x, y, s, flip=-side))
    b.extend(rows)
    # heroine in the centre with a long shadow
    b.append(f'<path d="M330,1040 L250,1200 L300,1210 L390,1040 Z" fill="#1A1C48" opacity="0.6"/>')
    b.append(heroine_full(360, 600, 440))
    return svg("".join(b))


def shot_king():
    b = [f'<rect width="{W}" height="{H}" fill="{VERM}"/>']
    # blurred background: emperor robe blobs and red carpet
    b.append('<g filter="url(#dof)">')
    b.append(f'<rect x="0" y="0" width="{W}" height="560" fill="#C53A52"/>')
    b.append(f'<ellipse cx="200" cy="300" rx="260" ry="230" fill="{PINK}"/>')
    for (x, y, r, c) in [(120, 250, 70, LEMON), (260, 200, 60, ORANGE), (220, 380, 80, LEMON), (90, 420, 50, ORANGE), (330, 330, 40, LEMON)]:
        b.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')
    b.append(f'<rect x="520" y="60" width="120" height="420" fill="#E9B14A"/>')
    b.append(f'<rect x="0" y="560" width="{W}" height="720" fill="#D3283A"/>')
    b.append('</g>')
    f = []
    # robe mint + black collar
    f.append(P("M-20,1300 L-20,1060 C80,980 220,960 360,1000 C500,960 640,980 740,1060 L740,1300 Z", MINT, 6))
    f.append(P("M60,1300 L250,960 L360,1230 L470,960 L660,1300 Z", INK, 6, extra='filter="url(#brush)"'))
    # neck
    f.append(P("M250,820 L230,1010 C300,1060 420,1060 490,1010 L470,820 Z", SKIN, 6))
    f.append(L("M300,900 L325,980", 3)); f.append(L("M430,890 L412,975", 3)); f.append(L("M340,1050 q20,14 40,0", 3))
    # ears
    f.append(P("M168,430 C120,420 120,520 175,540 Z", SKIN, 6))
    f.append(P("M552,430 C600,420 600,520 545,540 Z", SKIN, 6))
    # long angular face
    f.append(P("M180,300 L175,560 L250,860 L470,860 L545,560 L540,300 C470,230 250,230 180,300 Z", SKIN, 6))
    # hair cap + topknot + pin
    f.append(P("M172,420 C150,250 230,190 360,190 C490,190 570,250 548,420 C530,330 470,290 360,288 C250,290 190,330 172,420 Z", INK, 6, extra='filter="url(#brush)"'))
    f.append(P("M300,110 C300,70 420,70 420,110 L425,200 L295,200 Z", INK, 6))
    f.append(P("M180,118 L640,118 L645,140 L180,138 Z", GOLD, 5))
    f.append(L("M330,95 L350,160", 5, "#C9CCFF")); f.append(L("M230,260 L260,240", 5, "#C9CCFF")); f.append(L("M470,240 L500,262", 5, "#C9CCFF"))
    # blush
    f.append(f'<ellipse cx="255" cy="560" rx="45" ry="32" fill="{BLUSH}" opacity="0.75"/>')
    f.append(f'<ellipse cx="465" cy="560" rx="45" ry="32" fill="{BLUSH}" opacity="0.75"/>')
    # brows + eyes (heavy-lidded, pale blue)
    f.append(L("M200,415 L320,445", 6)); f.append(L("M400,445 L520,415", 6))
    f.append(P("M205,470 C240,450 290,452 320,478 C285,492 235,492 205,470 Z", "#BFD9F2", 5))
    f.append(P("M400,478 C430,452 480,450 515,470 C485,492 435,492 400,478 Z", "#BFD9F2", 5))
    f.append('<circle cx="262" cy="476" r="12" fill="#141018"/><circle cx="458" cy="476" r="12" fill="#141018"/>')
    f.append(L("M200,468 C240,446 295,448 324,476", 7)); f.append(L("M396,476 C425,448 480,446 520,468", 7))
    # nose (single long line), shading
    f.append(f'<path d="M352,440 L340,610 L380,612 Z" fill="{BLUSH}" opacity="0.55"/>')
    f.append(L("M360,420 L360,600 C350,612 340,618 330,612", 4)); f.append(L("M370,612 C385,620 395,612 398,604", 4))
    # wrinkles
    f.append(L("M345,340 L340,390", 3)); f.append(L("M375,340 L380,390", 3)); f.append(L("M215,600 L240,690", 3)); f.append(L("M505,600 L480,690", 3))
    # mustache, mouth, goatee
    f.append(P("M290,690 C320,660 350,660 360,676 C370,660 400,660 430,690 C405,676 380,676 360,688 C340,676 315,676 290,690 Z", INK, 3))
    f.append(L("M318,720 L402,720", 4))
    f.append(P("M346,790 L374,790 L360,850 Z", INK, 3))
    f.append(L("M250,860 L470,860", 6))
    b.append(f'<g filter="url(#ink)">{"".join(f)}</g>')
    return svg("".join(b))


def shot_emperor():
    b = [f'<rect width="{W}" height="{H}" fill="#C8243A"/>']
    # blurred palace lattice background
    b.append('<g filter="url(#dof)">')
    for i in range(6):
        for j in range(4):
            b.append(f'<rect x="{i*130-20}" y="{j*130+20}" width="100" height="100" fill="none" stroke="{GOLD}" stroke-width="14"/>')
    b.append(f'<rect x="0" y="560" width="{W}" height="720" fill="{INDIGO}"/>')
    b.append('</g>')
    f = []
    # robe with dragon pattern
    f.append(P("M-30,1300 L-30,900 C100,800 250,780 360,800 C470,780 620,800 750,900 L750,1300 Z", PINK, 6))
    rnd = random.Random(4)
    for _ in range(46):
        x, y, r = rnd.randint(-20, 740), rnd.randint(830, 1290), rnd.randint(18, 50)
        c = rnd.choice([LEMON, LEMON, ORANGE, "#FF6FB5"])
        f.append(f'<path d="M{x},{y} c{r},{-r*0.6} {r*1.6},{r*0.2} {r*0.6},{r*0.9} c{-r*0.5},{r*0.4} {-r*1.2},{-r*0.1} {-r*0.6},{-r*0.9}" fill="{c}" stroke="{INK}" stroke-width="2"/>')
    f.append(P("M150,860 C250,960 470,960 570,860 L600,900 C480,1010 240,1010 120,900 Z", LEMON, 6))
    # round fat face
    f.append(P("M150,500 C140,760 250,900 360,900 C470,900 580,760 570,500 C560,380 160,380 150,500 Z", SKIN, 6))
    f.append(P("M130,500 C100,480 100,600 150,610 Z", "#141018", 6, extra='filter="url(#brush)"'))
    f.append(P("M590,500 C620,480 620,600 570,610 Z", "#141018", 6, extra='filter="url(#brush)"'))
    # crown: hat body + board + beads
    f.append(P("M215,470 L215,250 L505,250 L505,470 C430,430 290,430 215,470 Z", INK, 6, extra='filter="url(#brush)"'))
    f.append(L("M270,300 l20,-14", 5, "#B7A8FF")); f.append(L("M420,320 l22,-10", 5, "#B7A8FF"))
    f.append(P("M90,215 L630,215 L640,250 L80,250 Z", INK, 6))
    for i in range(12):
        x = 105 + i * 46
        f.append(L(f"M{x},250 L{x},{420 + (i % 3) * 18}", 2, "#2A2440"))
        for j in range(7):
            f.append(f'<circle cx="{x}" cy="{268 + j*22}" r="7" fill="#9FDDC2" stroke="{INK}" stroke-width="2"/>')
    # eyes, sleepy smug
    f.append(P("M235,560 C270,540 320,545 335,565 C300,580 260,578 235,560 Z", "#FFFFFF", 5))
    f.append(P("M385,565 C400,545 450,540 485,560 C460,578 420,580 385,565 Z", "#FFFFFF", 5))
    f.append('<circle cx="300" cy="563" r="11" fill="#141018"/><circle cx="420" cy="563" r="11" fill="#141018"/>')
    f.append(L("M228,556 C270,528 320,532 340,560", 8)); f.append(L("M380,560 C400,532 450,528 492,556", 8))
    f.append(f'<ellipse cx="240" cy="660" rx="42" ry="28" fill="{BLUSH}" opacity="0.6"/><ellipse cx="480" cy="660" rx="42" ry="28" fill="{BLUSH}" opacity="0.6"/>')
    # nose + long curled whip mustache
    f.append(L("M360,560 L345,660 C355,672 375,672 382,662", 4))
    f.append(L("M355,700 C300,690 220,700 150,760 C110,790 90,760 110,745", 7))
    f.append(L("M365,700 C420,690 500,700 570,760 C610,790 630,760 610,745", 7))
    f.append(L("M330,770 C350,780 370,780 390,770", 4))
    f.append(L("M300,840 l6,6 M330,850 l6,6 M380,850 l6,6 M410,840 l6,6", 3))
    b.append(f'<g filter="url(#ink)">{"".join(f)}</g>')
    return svg("".join(b))


def shot_gate():
    b = [f'<rect width="{W}" height="{H}" fill="{PERI}"/>']
    # wall bricks
    rnd = random.Random(2)
    for _ in range(140):
        x, y = rnd.randint(0, W), rnd.randint(0, 560)
        b.append(f'<path d="M{x},{y} l{rnd.randint(16,40)},0" stroke="#4E51A8" stroke-width="3" stroke-linecap="round"/>')
    b.append(f'<rect x="0" y="0" width="{W}" height="40" fill="#5558B4"/>')
    for i in range(10):
        b.append(f'<rect x="{i*76}" y="0" width="44" height="60" fill="#5558B4"/>')
    # lintel and glowing opening
    b.append(f'<rect x="80" y="420" width="560" height="26" fill="#3E40A0"/>')
    b.append(f'<path d="M120,446 L600,446 L600,1000 L120,1000 Z" fill="{AMBER}"/>')
    b.append(f'<path d="M120,446 L600,446 L560,520 L160,520 Z" fill="{VERM}"/>')
    b.append(f'<ellipse cx="360" cy="760" rx="260" ry="300" fill="#FFE7A8" filter="url(#glow)"/>')
    # open doors in perspective
    b.append(P("M120,446 L20,380 L20,1080 L120,1000 Z", "#3A3C8C", 5))
    b.append(P("M600,446 L700,380 L700,1080 L600,1000 Z", "#3A3C8C", 5))
    for r in range(6):
        for c in range(3):
            b.append(f'<circle cx="{40+c*28}" cy="{460+r*95}" r="6" fill="#262A5E"/><circle cx="{680-c*28}" cy="{460+r*95}" r="6" fill="#262A5E"/>')
    # ground with long shadows
    b.append(f'<rect x="0" y="1000" width="{W}" height="280" fill="#C6584A"/>')
    b.append(f'<path d="M0,1000 L{W},1000 L{W},1280 L0,1280 Z" fill="url(#none)"/>')
    for x0 in (270, 360, 450):
        b.append(f'<path d="M{x0-18},1010 L{x0-120 + (x0-360)*1.6},1280 L{x0+60 + (x0-360)*1.6},1280 L{x0+18},1010 Z" fill="#3A2240" opacity="0.7"/>')
    # rows of halberds in the distance
    for i in range(14):
        x = 200 + i * 24
        b.append(f'<line x1="{x}" y1="610" x2="{x}" y2="900" stroke="#2A1E28" stroke-width="4" opacity="0.65"/>')
    # three soldiers walking out
    b.append(soldier(270, 840, 140, 1))
    b.append(soldier(450, 840, 140, -1))
    b.append(soldier(360, 820, 175, 1))
    # dust haze
    b.append(f'<ellipse cx="360" cy="1010" rx="420" ry="90" fill="#FFD9A0" opacity="0.55" filter="url(#haze)"/>')
    return svg("".join(b))


def shot_reveal():
    b = []
    b.append('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'
             '<stop offset="0" stop-color="#8FB4E0"/><stop offset="0.45" stop-color="#F7B6A8"/>'
             '<stop offset="0.7" stop-color="#C9C3EA"/><stop offset="1" stop-color="#6E7CC4"/></linearGradient></defs>')
    b.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
    b.append('<g filter="url(#dof)">')
    b.append('<path d="M-40,640 L120,470 L260,600 L420,430 L600,610 L760,520 L760,760 L-40,760 Z" fill="#6F78C8"/>')
    b.append('<circle cx="130" cy="560" r="70" fill="#FFF3D6"/>')
    b.append(f'<rect x="0" y="740" width="{W}" height="540" fill="#7E8CCC"/>')
    b.append('</g>')
    b.append('<ellipse cx="140" cy="560" rx="260" ry="200" fill="#FFE2C4" opacity="0.75" filter="url(#haze)"/>')
    b.append('<ellipse cx="360" cy="800" rx="520" ry="130" fill="#F3E8FF" opacity="0.6" filter="url(#haze)"/>')
    f = []
    # hair behind, long
    f.append(P("M130,380 C90,700 70,1000 40,1290 L680,1290 C650,1000 630,700 590,380 C560,150 160,150 130,380 Z", INK, 6, extra='filter="url(#brush)"'))
    # robe
    f.append(P("M60,1290 C80,1120 170,1050 250,1030 L470,1030 C550,1050 640,1120 660,1290 Z", CORAL, 6))
    for (x, y) in [(150, 1150), (560, 1160), (110, 1250), (610, 1250), (360, 1260)]:
        f.append(f'<path d="M{x-30},{y} q30,-34 60,0 q-20,26 -60,0" fill="{GOLD}" stroke="{INK}" stroke-width="3"/>')
    f.append(P("M250,1030 L360,1200 L470,1030 Z", SKIN, 5))
    f.append(P("M250,1030 L275,1030 L360,1170 L445,1030 L470,1030 L360,1215 Z", GOLD, 4))
    # neck + face
    f.append(P("M300,820 L295,1035 L425,1035 L420,820 Z", SKIN, 6))
    f.append(P("M200,520 C195,720 280,880 360,885 C440,880 525,720 520,520 C510,330 210,330 200,520 Z", SKIN, 6))
    # bangs, sharp blunt cut
    f.append(P("M180,560 C160,300 280,250 360,250 C440,250 560,300 540,560 L520,560 L505,470 L480,520 L460,455 L430,515 L405,450 L380,510 L360,445 L335,510 L312,452 L290,515 L262,458 L240,520 L215,470 L200,560 Z", INK, 6, extra='filter="url(#brush)"'))
    f.append(L("M300,300 l40,-12", 6, "#C9CCFF")); f.append(L("M420,292 l40,14", 6, "#C9CCFF"))
    # eyes: almond, heavy liner, half-lidded
    for sx in (-1, 1):
        cx = 360 + sx * 85
        f.append(P(f"M{cx-48},{612} C{cx-20},{590} {cx+20},{590} {cx+48},{606} C{cx+20},{628} {cx-20},{630} {cx-48},{612} Z", "#FFFFFF", 4))
        f.append(f'<circle cx="{cx + sx*4}" cy="612" r="15" fill="#1A1218"/><circle cx="{cx + sx*4 - 5}" cy="606" r="4" fill="#FFF"/>')
        f.append(L(f"M{cx-52},{608} C{cx-20},{584} {cx+24},{584} {cx+58},{600} L{cx+66},{592}" if sx > 0 else f"M{cx+52},{608} C{cx+20},{584} {cx-24},{584} {cx-58},{600} L{cx-66},{592}", 8))
        f.append(L(f"M{cx-44},{578} C{cx-10},{566} {cx+20},{566} {cx+44},{574}", 4))
    # blush, nose, lips
    f.append(f'<ellipse cx="262" cy="700" rx="48" ry="26" fill="#F27C8A" opacity="0.55"/><ellipse cx="458" cy="700" rx="48" ry="26" fill="#F27C8A" opacity="0.55"/>')
    f.append(L("M366,640 L356,720 C362,728 372,728 378,722", 3.5))
    f.append(P("M312,788 C330,768 352,770 360,780 C368,770 390,768 408,788 C390,818 330,818 312,788 Z", "#D8283E", 4))
    f.append(L("M314,788 C340,796 380,796 406,788", 3))
    f.append(f'<circle cx="430" cy="760" r="4" fill="{INK}"/>')
    # earrings
    f.append(L("M196,700 L196,780", 4, GOLD)); f.append(P("M186,780 L206,780 L196,830 Z", GOLD, 3))
    f.append(L("M524,700 L524,780", 4, GOLD)); f.append(P("M514,780 L534,780 L524,830 Z", GOLD, 3))
    b.append(f'<g filter="url(#ink)">{"".join(f)}</g>')
    # warm rim light
    b.append('<ellipse cx="80" cy="500" rx="160" ry="320" fill="#FFD9B0" opacity="0.35" filter="url(#haze)"/>')
    return svg("".join(b))


SHOTS = {
    "01_hall": shot_hall,
    "02_king": shot_king,
    "03_emperor": shot_emperor,
    "04_gate": shot_gate,
    "05_reveal": shot_reveal,
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "output/demo"
    os.makedirs(os.path.join(out, "svg"), exist_ok=True)
    for name, fn in SHOTS.items():
        with open(os.path.join(out, "svg", name + ".svg"), "w") as fh:
            fh.write(fn())
        print("wrote", name)
