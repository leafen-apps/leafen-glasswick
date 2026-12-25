"""Cuts the Korean face of the titles to what is written in it.

    python3 tests/letters.py <a folder with hahmlet-*-800-normal.woff2>

It takes the 2,350 everyday syllables and any other that ui/locales/ko.json uses.
"""
import glob, io, sys
from pathlib import Path
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
need = {ord(each) for each in (root / "ui/locales/ko.json").read_text() if 0xAC00 <= ord(each) <= 0xD7A3}
for first in range(0xB0, 0xC9):
    for second in range(0xA1, 0xFF):
        try:
            need.add(ord(bytes([first, second]).decode("euc-kr")))
        except UnicodeDecodeError:
            pass
parts, tmp = [], Path(sys.argv[1]) / "cut"
tmp.mkdir(exist_ok=True)
have = set()
for file in sorted(glob.glob(f"{sys.argv[1]}/hahmlet-[0-9]*-800-normal.woff2")):
    font = TTFont(file)
    mine = (set(font.getBestCmap()) & need) - have
    if not mine:
        continue
    have |= mine
    options = subset.Options(layout_features=[], hinting=False, name_IDs=[0, 1, 2], notdef_outline=True)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=mine)
    cut.subset(font)
    font.flavor = None
    parts.append(str(tmp / f"{len(parts)}.ttf"))
    font.save(parts[-1])
whole = Merger().merge(parts)
whole.flavor = "woff2"
whole.save(root / "ui/fonts/hahmlet-ko-800.woff2")
print(len(have), "of", len(need), "letters,", (root / "ui/fonts/hahmlet-ko-800.woff2").stat().st_size, "bytes")
