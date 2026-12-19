"""Assembles the layered logo PSDs (groups: Mark, Wordmark) from render_logo.mjs output.

Usage: python3 make_logo_psd.py <assetRoot>
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image
from psd_tools import PSDImage
from psd_tools.api.layers import Group, PixelLayer
from psd_tools.constants import Compression

root = Path(sys.argv[1])
build = root / ".logo_build"
for job in json.loads((build / "jobs.json").read_text()):
    psd = PSDImage.new("RGBA", (job["w"], job["h"]), color=(0, 0, 0, 0))
    groups = {}
    for layer in job["layers"]:
        im = Image.open(layer["svg"].replace(".svg", ".png")).convert("RGBA")
        box = im.getbbox()
        if not box:
            continue
        parent = psd
        if layer["group"]:
            if layer["group"] not in groups:
                groups[layer["group"]] = Group.new(psd, name=layer["group"])
            parent = groups[layer["group"]]
        parent.append(PixelLayer.frompil(im.crop(box), psd, layer["name"], top=box[1], left=box[0], compression=Compression.RLE))
    target = root / "07_logo_final" / f"{job['name']}.psd"
    psd.save(target)
    # Reopen, then embed the flattened preview (a fresh document's first save writes its own).
    psd = PSDImage.open(target)
    comp = psd.composite(force=True).convert("RGBA")
    white = Image.new("RGBA", comp.size, (255, 255, 255, 255))
    white.alpha_composite(comp)
    r, g, b, _ = white.split()
    rec = psd._record.image_data
    rec.compression = Compression.RLE
    rec.set_data([c.tobytes() for c in (r, g, b, comp.getchannel("A"))], psd._record.header)
    psd.save(target)
    print("psd", job["name"])
shutil.rmtree(build)
