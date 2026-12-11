#!/usr/bin/env python3
"""Generate parallax city layers (SVG) for a walking shot: sky, far, mid, ground.
usage: gen_city.py <outdir>   then: node render_layers.js <outdir>
Warm sunset palette + thick ink outlines to match a flat cel illustration."""
import os, random, sys
H = 1152
INK = "#2B2118"
BASE = 880  # building base / sidewalk back edge

DEFS = f"""<defs>
<filter id="ink" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="blur30"><feGaussianBlur stdDeviation="30"/></filter><filter id="blur6"><feGaussianBlur stdDeviation="5"/></filter>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6F8FD6"/><stop offset="0.35" stop-color="#C9A0C8"/>
<stop offset="0.62" stop-color="#F7A98A"/><stop offset="0.8" stop-color="#FFD08A"/><stop offset="1" stop-color="#FFE3A8"/></linearGradient>
<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D98B4E"/><stop offset="1" stop-color="#F0B26A"/></linearGradient>
</defs>"""

def wrap(w, body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{H}" viewBox="0 0 {w} {H}">{DEFS}{body}</svg>'

def sky(w=1300):
    r = random.Random(1); b = [f'<rect width="{w}" height="{H}" fill="url(#sky)"/>']
    b.append(f'<circle cx="760" cy="720" r="260" fill="#FFF0B8" opacity="0.55" filter="url(#blur30)"/><circle cx="760" cy="720" r="62" fill="#FFF6D0"/>')
    for i in range(7):
        x, y = r.randint(0, w), r.randint(120, 560); s = r.uniform(0.8, 1.7)
        for dx, dy, rx in [(0, 0, 90), (70, -14, 70), (-70, 8, 60), (130, 10, 50)]:
            b.append(f'<ellipse cx="{x+dx*s:.0f}" cy="{y+dy*s:.0f}" rx="{rx*s:.0f}" ry="{26*s:.0f}" fill="#FFB7A6" opacity="0.85"/>')
        b.append(f'<ellipse cx="{x:.0f}" cy="{y+16*s:.0f}" rx="{150*s:.0f}" ry="{12*s:.0f}" fill="#E7849A" opacity="0.6"/>')
    return wrap(w, "".join(b))

def far(w=1500):
    r = random.Random(2); b = []; x = -20
    while x < w:
        bw = r.randint(70, 170); bh = r.randint(260, 640); col = r.choice(["#B58AAE", "#C497B4", "#A97EA6", "#BD8FA0"])
        b.append(f'<rect x="{x}" y="{BASE-bh}" width="{bw}" height="{bh+40}" fill="{col}"/>')
        if r.random() < .35: b.append(f'<rect x="{x+bw/2-3}" y="{BASE-bh-90}" width="6" height="90" fill="{col}"/>')
        for wy in range(BASE - bh + 24, BASE - 20, 34):
            for wx in range(x + 14, x + bw - 14, 26):
                if r.random() < .22: b.append(f'<rect x="{wx}" y="{wy}" width="9" height="14" fill="#FFD9A0" opacity=".9"/>')
        x += bw - 8
    b.append(f'<rect x="0" y="{BASE-40}" width="{w}" height="120" fill="#D5A2B0" opacity=".7" filter="url(#blur30)"/>')
    return wrap(w, "".join(b))

def tree(x, base, s, r):
    o = [f'<rect x="{x-9*s}" y="{base-150*s}" width="{18*s}" height="{150*s}" fill="#5A3A28" stroke="{INK}" stroke-width="4"/>']
    for dx, dy, rad, c in [(0, -190, 95, "#7E8F3E"), (-70, -150, 70, "#6C7E34"), (72, -155, 72, "#8A9B46"), (10, -245, 70, "#97A84E")]:
        o.append(f'<circle cx="{x+dx*s}" cy="{base+dy*s}" r="{rad*s}" fill="{c}" stroke="{INK}" stroke-width="5"/>')
    o.append(f'<circle cx="{x+30*s}" cy="{base-220*s}" r="{40*s}" fill="#E2B64C" opacity=".55"/>')
    return "".join(o)

def mid(w=1900):
    r = random.Random(5); b = []; x = 0
    pal = [("#D9825A", "#B8603E"), ("#EBC98F", "#CFA66B"), ("#8EA6CB", "#6C84AE"), ("#C2655A", "#9E463F"), ("#F1DDB0", "#D3B887"), ("#7FA39A", "#5C8379")]
    while x < w:
        bw = r.randint(240, 380); bh = r.randint(430, 640); c, d = r.choice(pal); top = BASE - bh
        b.append(f'<rect x="{x}" y="{top}" width="{bw}" height="{bh}" fill="{c}" stroke="{INK}" stroke-width="6"/>')
        b.append(f'<rect x="{x+bw-46}" y="{top}" width="46" height="{bh}" fill="{d}" opacity=".6"/>')
        b.append(f'<rect x="{x-10}" y="{top-16}" width="{bw+20}" height="26" fill="{d}" stroke="{INK}" stroke-width="5"/>')
        for wy in range(top + 50, BASE - 190, 100):
            for wx in range(x + 30, x + bw - 60, 70):
                lit = r.random() < .45
                b.append(f'<rect x="{wx}" y="{wy}" width="44" height="64" fill="{"#FFD27A" if lit else "#46598A"}" stroke="{INK}" stroke-width="4"/>')
                b.append(f'<line x1="{wx+22}" y1="{wy}" x2="{wx+22}" y2="{wy+64}" stroke="{INK}" stroke-width="3"/><line x1="{wx}" y1="{wy+30}" x2="{wx+44}" y2="{wy+30}" stroke="{INK}" stroke-width="3"/>')
                b.append(f'<rect x="{wx-6}" y="{wy+64}" width="56" height="9" fill="{d}" stroke="{INK}" stroke-width="3"/>')
        # shop front
        aw = r.choice(["#E5303A", "#2E6F9E", "#E8A53A"])
        b.append(f'<rect x="{x+16}" y="{BASE-170}" width="{bw-32}" height="170" fill="#FFD890" stroke="{INK}" stroke-width="5"/>')
        b.append(f'<rect x="{x+34}" y="{BASE-130}" width="{bw-110}" height="124" fill="#FFE9B0" stroke="{INK}" stroke-width="4"/>')
        b.append(f'<rect x="{x+bw-70}" y="{BASE-135}" width="38" height="135" fill="#5A3A28" stroke="{INK}" stroke-width="4"/>')
        for k in range(8):
            b.append(f'<path d="M{x+10+k*(bw-20)/8:.0f},{BASE-196} l{(bw-20)/8:.0f},0 l-6,40 l-{(bw-20)/8:.0f},0 Z" fill="{aw if k%2==0 else "#FFF4DD"}" stroke="{INK}" stroke-width="3"/>')
        x += bw
        if r.random() < .5:
            b.append(tree(x + 40, BASE + 6, 0.9, r)); x += 120
    return wrap(w, f'<g filter="url(#ink)">{"".join(b)}</g>')

def lamp(x, base, s=1.0):
    return (f'<g filter="url(#ink)"><rect x="{x-11}" y="{base-640*s}" width="22" height="{640*s}" fill="#2F3A52" stroke="{INK}" stroke-width="4"/>'
            f'<path d="M{x},{base-640*s} q0,-60 70,-62" fill="none" stroke="#2F3A52" stroke-width="14"/><rect x="{x+54}" y="{base-716*s}" width="56" height="24" fill="#2F3A52" stroke="{INK}" stroke-width="4"/>'
            f'<ellipse cx="{x+82}" cy="{base-690*s}" rx="40" ry="26" fill="#FFE9A8" opacity=".5" filter="url(#blur6)"/><rect x="{x-22}" y="{base-24}" width="44" height="30" fill="#2F3A52" stroke="{INK}" stroke-width="4"/></g>')

def ground(w=2900):
    r = random.Random(8); b = [f'<rect x="0" y="{BASE}" width="{w}" height="{H-BASE}" fill="url(#gr)"/>']
    b.append(f'<rect x="0" y="{BASE}" width="{w}" height="26" fill="#9C5B3A" stroke="{INK}" stroke-width="5"/>')
    for i in range(-1, w // 230 + 2):
        x = i * 230 + 40
        b.append(f'<path d="M{x},{BASE+26} L{x-60},{H}" stroke="#A9683E" stroke-width="4" opacity=".7"/>')
    for y, sw in [(960, 4), (1050, 5), (1140, 6)]: b.append(f'<line x1="0" y1="{y}" x2="{w}" y2="{y}" stroke="#A9683E" stroke-width="{sw}" opacity=".7"/>')
    for i in range(0, w, 520):  # sun/shadow bands, as in the source floor
        b.append(f'<path d="M{i},{H} L{i+160},{BASE+26} L{i+300},{BASE+26} L{i+170},{H} Z" fill="#5A4A9E" opacity=".28"/>')
        b.append(f'<path d="M{i+300},{H} L{i+400},{BASE+26} L{i+470},{BASE+26} L{i+420},{H} Z" fill="#FFE29A" opacity=".35"/>')
    for x in range(380, w, 920): b.append(lamp(x, BASE + 30))
    return wrap(w, "".join(b))

if __name__ == "__main__":
    out = os.path.join(sys.argv[1], "svg"); os.makedirs(out, exist_ok=True)
    for n, f in [("sky", sky), ("far", far), ("mid", mid), ("ground", ground)]:
        open(os.path.join(out, n + ".svg"), "w").write(f()); print("wrote", n)
