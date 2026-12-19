"""Horizon Pathways logo: one geometry, three outputs.

  * SVG files (text converted to outlines, so no font is needed)
  * per-layer SVGs that render.logo.mjs turns into PNG layers for the layered PSDs
  * build_logo_in_photoshop.jsx, which draws the same logo in Photoshop as vector shape
    layers and live, editable type

Usage: python3 gen_logo.py <assetRoot>
"""
import json
import math
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(sys.argv[1])
OUT = ROOT / "07_logo_final"
FONTS = ROOT / "fonts_install_for_photoshop"
BUILD = ROOT / ".logo_build"
OUT.mkdir(exist_ok=True)
BUILD.mkdir(exist_ok=True)

NAVY, GOLD, WHITE = "#1B2A4A", "#E3A72F", "#F7F5F0"

# ---------------------------------------------------------------- mark geometry
# Design units. The mark occupies x 10..190, y 30..200.
CX, HY = 100.0, 118.0          # sun centre sits on the horizon
SUN_R = 44.0
RAY_IN, RAY_OUT, RAY_HALF = 52.0, 80.0, 6.0
K = 0.5522847498               # bezier circle constant


def pt(r, deg):
    a = math.radians(deg)
    return (CX + r * math.cos(a), HY - r * math.sin(a))


# Eight rays, as on the sun of the Philippine flag, fanned across the sky.
RAYS = []
for k in range(8):
    deg = 168.75 - 22.5 * k
    a = math.radians(deg)
    tx, ty = -math.sin(a), -math.cos(a)  # tangent (screen space)
    bx, by = pt(RAY_IN, deg)
    RAYS.append([(bx + tx * RAY_HALF, by + ty * RAY_HALF), pt(RAY_OUT, deg), (bx - tx * RAY_HALF, by - ty * RAY_HALF)])

# Sun: half disc above the horizon, as bezier anchors (anchor, in-handle, out-handle).
SUN = [
    ((CX - SUN_R, HY), (CX - SUN_R, HY), (CX - SUN_R, HY - K * SUN_R)),
    ((CX, HY - SUN_R), (CX - K * SUN_R, HY - SUN_R), (CX + K * SUN_R, HY - SUN_R)),
    ((CX + SUN_R, HY), (CX + SUN_R, HY - K * SUN_R), (CX + SUN_R, HY)),
]
HORIZON = [(16, HY - 3), (184, HY - 3), (184, HY + 3), (16, HY + 3)]
ROAD = [(97, HY + 3), (103, HY + 3), (132, 198), (68, 198)]


def road_x(y, side):  # road edge x at height y
    t = (y - (HY + 3)) / (198 - (HY + 3))
    return (97 + (68 - 97) * t) if side < 0 else (103 + (132 - 103) * t)


def dash(y0, y1, frac):
    out = []
    for y in (y0, y1):
        half = (road_x(y, 1) - road_x(y, -1)) * frac / 2
        out.append((CX - half, y))
        out.append((CX + half, y))
    return [out[0], out[1], out[3], out[2]]


MARKINGS = [dash(128, 134, 0.10), dash(144, 156, 0.10), dash(168, 188, 0.10)]

# ---------------------------------------------------------------- wordmark
CAP = 0.70  # Montserrat cap height / em


def font(name):
    return TTFont(FONTS / name)


F_HEAVY, F_SEMI = font("Montserrat-ExtraBold.ttf"), font("Montserrat-SemiBold.ttf")


def text_width(f, s, size, track):
    upm, cmap, hmtx = f["head"].unitsPerEm, f.getBestCmap(), f["hmtx"]
    adv = sum(hmtx[cmap[ord(c)]][0] for c in s) * size / upm
    return adv + track * size * (len(s) - 1)


def text_path(f, s, size, track, x, baseline):
    upm, cmap, gs, hmtx = f["head"].unitsPerEm, f.getBestCmap(), f.getGlyphSet(), f["hmtx"]
    sc = size / upm
    pen = SVGPathPen(gs)
    for c in s:
        g = cmap[ord(c)]
        gs[g].draw(TransformPen(pen, (sc, 0, 0, -sc, x, baseline)))
        x += hmtx[g][0] * sc + track * size
    return pen.getCommands()


H_SIZE, H_TRACK = 74.0, 0.06
H_W = text_width(F_HEAVY, "HORIZON", H_SIZE, H_TRACK)
P_SIZE = 47.0
# Track PATHWAYS so both words are the same width (classic stacked lockup).
P_TRACK = (H_W - text_width(F_SEMI, "PATHWAYS", P_SIZE, 0)) / (P_SIZE * 7)

LOCKUPS = {
    # name: (mark offset, text x, HORIZON baseline, canvas w, canvas h)
    "horizontal": dict(mx=0, my=0, tx=214, hb=104, pb=104 + 24 + P_SIZE * CAP, w=214 + H_W + 16, h=230, align="left"),
    "stacked": dict(mx=None, my=0, tx=None, hb=284, pb=284 + 22 + P_SIZE * CAP, w=max(H_W, 180) + 40, h=284 + 22 + P_SIZE * CAP + 30, align="center"),
}
for L in LOCKUPS.values():
    if L["align"] == "center":
        L["mx"] = (L["w"] - 200) / 2
        L["tx"] = (L["w"] - H_W) / 2


# ---------------------------------------------------------------- svg helpers
def poly_d(pts, dx=0, dy=0):
    return "M" + " L".join(f"{x + dx:.2f} {y + dy:.2f}" for x, y in pts) + " Z"


def sun_d(dx=0, dy=0):
    (a0, _, o0), (a1, i1, o1), (a2, i2, _) = SUN
    f = lambda p: f"{p[0] + dx:.2f} {p[1] + dy:.2f}"
    return f"M{f(a0)} C{f(o0)} {f(i1)} {f(a1)} C{f(o1)} {f(i2)} {f(a2)} Z"


def layers_for(lockup, scheme, with_text=True):
    """Ordered (bottom→top) list of (group, name, svg fragment)."""
    ink = {"light": NAVY, "dark": WHITE, "mono_navy": NAVY, "mono_white": WHITE}[scheme]
    sun = ink if scheme.startswith("mono") else GOLD
    accent = ink if scheme.startswith("mono") else GOLD
    L = LOCKUPS[lockup] if lockup in LOCKUPS else dict(mx=0, my=0)
    dx, dy = L["mx"], L["my"]
    out = [
        ("Mark", "Rays (8, Philippine sun)", f'<path fill="{sun}" d="{" ".join(poly_d(r, dx, dy) for r in RAYS)}"/>'),
        ("Mark", "Sun", f'<path fill="{sun}" d="{sun_d(dx, dy)}"/>'),
        ("Mark", "Horizon", f'<path fill="{ink}" d="{poly_d(HORIZON, dx, dy)}"/>'),
        ("Mark", "Pathway (road)", f'<path fill="{ink}" d="{poly_d(ROAD, dx, dy)}"/>'),
    ]
    if not scheme.startswith("mono"):
        out.append(("Mark", "Road markings", f'<path fill="{GOLD}" d="{" ".join(poly_d(m, dx, dy) for m in MARKINGS)}"/>'))
    if with_text and lockup in LOCKUPS:
        tx = L["tx"]
        p_x = tx
        out.append(("Wordmark", "HORIZON", f'<path fill="{ink}" d="{text_path(F_HEAVY, "HORIZON", H_SIZE, H_TRACK, tx, L["hb"])}"/>'))
        out.append(("Wordmark", "PATHWAYS", f'<path fill="{accent}" d="{text_path(F_SEMI, "PATHWAYS", P_SIZE, P_TRACK, p_x, L["pb"])}"/>'))
    return out


def canvas(lockup):
    if lockup in LOCKUPS:
        L = LOCKUPS[lockup]
        return (0, 20, L["w"], L["h"] - 20 + (0 if lockup == "horizontal" else 0))
    return (10, 30, 180, 175)  # mark only


VARIANTS = [
    ("logo_horizontal_on_light", "horizontal", "light", None),
    ("logo_horizontal_on_dark", "horizontal", "dark", None),
    ("logo_stacked_on_light", "stacked", "light", None),
    ("logo_stacked_on_dark", "stacked", "dark", None),
    ("logo_mark_on_light", "mark", "light", None),
    ("logo_mark_on_dark", "mark", "dark", None),
    ("logo_horizontal_mono_navy", "horizontal", "mono_navy", None),
    ("logo_horizontal_mono_white", "horizontal", "mono_white", None),
    ("logo_app_icon", "mark", "dark", NAVY),
]

SCALE = 8  # PNG/PSD pixels per design unit
jobs = []
for name, lockup, scheme, bg in VARIANTS:
    x, y, w, h = canvas(lockup)
    if bg:  # square icon with padding
        side = 260
        x, y, w, h = 100 - side / 2, 116 - side / 2, side, side
    lays = layers_for(lockup, scheme)
    if bg:
        lays.insert(0, ("", "Background", f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{bg}"/>'))
    vb = f"{x:.2f} {y:.2f} {w:.2f} {h:.2f}"
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w * 4:.0f}" height="{h * 4:.0f}">'
    body, cur = [], None
    for grp, lname, frag in lays:
        if grp != cur:
            if cur:
                body.append("</g>")
            if grp:
                body.append(f'<g id="{grp}">')
            cur = grp
        body.append(frag.replace("<path ", f'<path id="{lname.split(" ")[0]}" ', 1) if frag.startswith("<path") else frag)
    if cur:
        body.append("</g>")
    (OUT / f"{name}.svg").write_text(head + "<title>Horizon Pathways</title>" + "".join(body) + "</svg>\n")
    pw, ph = round(w * SCALE), round(h * SCALE)
    full = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{pw}" height="{ph}">'
    layer_files = []
    for i, (grp, lname, frag) in enumerate(lays):
        f = BUILD / f"{name}__{i:02d}.svg"
        f.write_text(full + frag + "</svg>")
        layer_files.append(dict(svg=str(f), group=grp, name=lname))
    jobs.append(dict(name=name, w=pw, h=ph, layers=layer_files, full=str(OUT / f"{name}.svg")))
(BUILD / "jobs.json").write_text(json.dumps(jobs))


# ---------------------------------------------------------------- Photoshop script
def js_pts(pts, s, ox, oy):
    return "[" + ",".join(f"[{(x - ox) * s:.2f},{(y - oy) * s:.2f}]" for x, y in pts) + "]"


def jsx_doc(title, lockup, scheme):
    s = SCALE
    x0, y0, w, h = canvas(lockup)
    L = LOCKUPS[lockup]
    ink = NAVY if scheme == "light" else WHITE
    mx, my = L["mx"], L["my"]
    off = lambda pts: [(px + mx, py + my) for px, py in pts]
    sun = [[[(a[0] + mx - x0) * s, (a[1] + my - y0) * s] for a in trip] for trip in SUN]
    rays = ",".join(js_pts(off(r), s, x0, y0) for r in RAYS)
    marks = ",".join(js_pts(off(m), s, x0, y0) for m in MARKINGS)
    tx = (L["tx"] - x0) * s
    return f"""
  buildDoc({json.dumps(title)}, {w * s:.0f}, {h * s:.0f}, {json.dumps(scheme)}, {{
    rays: [{rays}],
    sun: {json.dumps(sun)},
    horizon: {js_pts(off(HORIZON), s, x0, y0)},
    road: {js_pts(off(ROAD), s, x0, y0)},
    markings: [{marks}],
    ink: {json.dumps(ink)},
    hText: {{ x: {tx:.2f}, y: {(L["hb"] - y0) * s:.2f}, size: {H_SIZE * s:.2f}, tracking: {H_TRACK * 1000:.0f} }},
    pText: {{ x: {tx:.2f}, y: {(L["pb"] - y0) * s:.2f}, size: {P_SIZE * s:.2f}, tracking: {P_TRACK * 1000:.0f} }}
  }});"""


JSX = (Path(__file__).parent / "build_logo_template.jsx").read_text()
calls = "".join(
    jsx_doc(t, lk, sc)
    for t, lk, sc in [
        ("Horizon Pathways logo - horizontal on light", "horizontal", "light"),
        ("Horizon Pathways logo - horizontal on dark", "horizontal", "dark"),
        ("Horizon Pathways logo - stacked on light", "stacked", "light"),
    ]
)
(OUT / "build_logo_in_photoshop.jsx").write_text(JSX.replace("/*__CALLS__*/", calls))
print("svg + jsx written;", len(jobs), "variants")
