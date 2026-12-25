#!/usr/bin/env python3
"""Lays the small paintings together on large sheets, so that the app has few
files and a whole deck comes with one fetch.

    python3 tests/pack.py <folder with single paintings> [more folders]

Writes ui/art/sheet-*.webp and ui/stage/pictures.js, which says where on them
each painting is. A later folder's painting takes the place of an earlier one's.
What isn't laid on a sheet (rooms, fires, frames) stays a file of its own.
"""
import io, json, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
art = root / "ui/art"
tower = json.loads((root / "worker/tower.json").read_text())
found = {}
for folder in sys.argv[1:]:
    for file in sorted(pathlib.Path(folder).glob("*.webp")):
        found[file.stem] = file
for old in art.glob("sheet-*.webp"):
    old.unlink()

grids, bodies = {}, {}

def cover(img, w, h):
    """The middle of a painting, as large as fills the place."""
    much = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * much), round(img.height * much)), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))

hands, saving = ThreadPoolExecutor(4), []
def save(img, to, quality=55):
    """As light as it can be and look the same: beside the colors, how clear each point is weighs much."""
    saving.append(hands.submit(img.save, to, "WEBP", quality=quality, alpha_quality=20, method=6))

def scene(file, to):
    said = file.read_bytes()
    if len(said) > 40000:
        again = io.BytesIO(); Image.open(file).save(again, "WEBP", quality=60, alpha_quality=40, method=6)
        if len(again.getvalue()) < len(said) * .9: said = again.getvalue()
    to.write_bytes(said)

def grid(name, names, w, h, cols, rows, quality):
    """Sheets of equal places: found again by column and row, at any size."""
    names = [each for each in names if each in found]
    for n in range(0, len(names), cols * rows):
        some = names[n:n + cols * rows]
        high = (len(some) + cols - 1) // cols
        alpha = w == h
        sheet = Image.new("RGBA" if alpha else "RGB", (w * cols, h * high))
        title = f"sheet-{name}-{n // (cols * rows) + 1}"
        for i, each in enumerate(some):
            img = Image.open(found[each]).convert("RGBA")
            if not alpha:
                flat = Image.new("RGBA", img.size, (16, 12, 16, 255)); flat.alpha_composite(img); img = flat.convert("RGB")
            sheet.paste(cover(img, w, h), (i % cols * w, i // cols * h))
            grids[each] = [title, i % cols, i // cols, cols, high]
        save(sheet, art / f"{title}.webp", quality)

heroes = list(tower.get("heroes", {"wick": {}}))
cards = tower["cards"]
of = {hero: [] for hero in [*heroes, "any"]}
for name, card in cards.items():
    of[card.get("hero") if card.get("hero") in of else "any"].append(f"card-{name}")
for hero, names in of.items():
    if hero in ("wick", "any") and "slash" in cards:
        at = names.index("card-slash") + 1 if "card-slash" in names else -1
        if at > 0: names[at:at] = ["card-slash-2", "card-slash-3"]
    grid(f"card-{hero}", names, 306, 361, 6, 5, 58)
singles = sorted(found)
grid("keep", [each for each in singles if each.startswith("keep-")], 160, 160, 10, 10, 58)
grid("sign", [each for each in singles if re.match(r"(vial|act|sign)-", each)], 160, 160, 10, 10, 58)

def body(kind, names):
    """All of one being's poses, each cut to what is drawn, on one sheet."""
    pieces = [(each, Image.open(found[each]).convert("RGBA")) for each in names]
    x = y = row = wide = 0
    spots = []
    for each, img in pieces:
        if x + img.width > 1 << 11:
            x, y, row = 0, y + row + 2, 0
        spots.append((each, img, x, y)); x += img.width + 2; row = max(row, img.height); wide = max(wide, x)
    sheet = Image.new("RGBA", (wide, y + row))
    for each, img, a, b in spots:
        sheet.paste(img, (a, b)); bodies[each] = [f"sheet-{kind}", a, b, img.width, img.height]
    save(sheet, art / f"sheet-{kind}.webp")

kinds = [*heroes, *[name for name, foe in tower["foes"].items() if "art" not in foe]]
for kind in kinds:
    names = [each for each in singles if each == kind or each.startswith(f"{kind}-") and not any(other != kind and other.startswith(kind) and (each == other or each.startswith(f"{other}-")) for other in kinds)]
    if names: body(kind, names)

for each in [*grids, *bodies]:
    (art / f"{each}.webp").unlink(missing_ok=True)
for each, file in found.items():
    if each not in grids and each not in bodies and not re.search(r"-ref\d*$", each):
        saving.append(hands.submit(scene, file, art / f"{each}.webp"))
for each in saving: each.result()
alone = sorted(file.stem for file in art.glob("*.webp") if not file.stem.startswith("sheet-"))
line = lambda name, held: f"export const {name} = {{\n" + ",\n".join(f' "{key}": {json.dumps(value, separators=(",", ":"))}' for key, value in held.items()) + "\n};\n"
(root / "ui/stage/pictures.js").write_text("// Where each painting is. Made by tests/pack.py: change nothing here.\n" + line("grids", grids) + line("bodies", bodies) + "export const alone = new Set([\n" + "".join(f' "{each}",\n' for each in alone) + "]);\n")
total = sum(file.stat().st_size for file in art.glob("*.webp"))
print(f"{len(grids)} on grids, {len(bodies)} poses, {len(alone)} alone, {len(list(art.glob('*')))} files, {total / 1e6:.1f} MB")
for name in cards:
    if f"card-{name}" not in grids: print("no picture:", f"card-{name}")
