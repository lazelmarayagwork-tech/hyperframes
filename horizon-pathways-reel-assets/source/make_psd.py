"""Builds a layered Photoshop .psd for every asset from the layers render.mjs exported.

Usage: python3 make_psd.py <outDir>
Needs: pip install psd-tools
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image
from psd_tools import PSDImage
from psd_tools.api.layers import PixelLayer
from psd_tools.constants import Compression

out = Path(sys.argv[1])


def ascii_name(label):
    # Legacy PSD layer names are MacRoman; keep them plain ASCII so every Photoshop version reads them.
    for a, b in (("\u2013", "-"), ("\u2014", "-"), ("\u00b7", "|"), ("\u00d7", "x"), ("\u2019", "'")):
        label = label.replace(a, b)
    return label.encode("ascii", "ignore").decode()[:60]



def set_preview(psd):
    # Embed a real flattened preview (thumbnails, Quick Look, "Maximize Compatibility" readers), RLE-compressed.
    comp = psd.composite(force=True).convert("RGBA")
    rec = psd._record.image_data
    rec.compression = Compression.RLE
    # Photoshop stores a transparent document's merged colours blended onto white.
    white = Image.new("RGBA", comp.size, (255, 255, 255, 255))
    white.alpha_composite(comp)
    r, g, b, _ = white.split()
    rec.set_data([ch.tobytes() for ch in (r, g, b, comp.getchannel("A"))], psd._record.header)


root = out / ".layers"
for manifest in sorted(root.glob("*/*/layers.json")):
    d = manifest.parent
    meta = json.loads(manifest.read_text())
    psd = PSDImage.new("RGBA", (meta["w"], meta["h"]), color=(0, 0, 0, 0))
    for i, label in enumerate(meta["labels"]):
        im = Image.open(d / f"{i:02d}.png").convert("RGBA")
        box = im.getbbox()
        if not box:
            continue
        layer = PixelLayer.frompil(im.crop(box), psd, ascii_name(label), top=box[1], left=box[0], compression=Compression.RLE)
        psd.append(layer)
    # Store the flattened preview (used by thumbnails and "Maximize Compatibility" readers) RLE-compressed.
    target = out / d.parent.name / f"{d.name}.psd"
    psd.save(target)
    psd = PSDImage.open(target)  # a fresh document's first save writes its own preview
    set_preview(psd)
    psd.save(target)
    print("psd", target.relative_to(out))
shutil.rmtree(root)
