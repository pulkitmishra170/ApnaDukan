"""Checks the ApnaDukan catalogue (js/data.js), photos (img/) and credits (img/CREDITS.md).

Read-only: it never changes a file. Needs Python 3.9+, nothing else to install.
    python tools/check_catalogue.py            (from the project folder)
Exit code: 0 = no errors, 1 = errors found, 2 = the catalogue could not be read.
"""
import hashlib
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
MAX_PHOTO_KB = 200
MIN_PHOTO_PX = 250   # shortest side; most catalogue photos are 500 px wide and not square
SKU = r"[A-Z]{3}\d{3}"
errors, warnings = [], []

TOKEN = re.compile(r"""\s+|//[^\n]*|/\*.*?\*/
    |(?P<str>'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")
    |(?P<num>-?\d+(?:\.\d+)?)|(?P<name>[A-Za-z_$][\w$]*(?:\.\w+)*)|(?P<op>[\[\]{}:,])""", re.X | re.S)


def parse(text, pos, names):
    """Reads one JavaScript literal (array, object, string, number or known name) starting at pos."""
    def tokens(p):
        while True:
            m = TOKEN.match(text, p)
            if not m:
                raise ValueError(f"line {text.count(chr(10), 0, p) + 1}: can't read {text[p:p + 40]!r}")
            p = m.end()
            if m.lastgroup:
                yield m.lastgroup, m.group()
    stream = tokens(pos)

    def value(tok):
        kind, s = tok
        if kind == "str":
            return re.sub(r"\\(.)", r"\1", s[1:-1])
        if kind == "num":
            return float(s) if "." in s else int(s)
        if kind == "name":
            obj = names
            for part in s.split("."):
                obj = obj[part]
            return obj
        if s == "[":
            out, tok = [], next(stream)
            while tok[1] != "]" or tok[0] != "op":
                out.append(value(tok))
                tok = next(stream)
                if tok == ("op", ","):
                    tok = next(stream)
            return out
        if s == "{":
            out, tok = {}, next(stream)
            while tok != ("op", "}"):
                key = tok[1].strip("'\"")
                if next(stream) != ("op", ":"):
                    raise ValueError(f"expected ':' after {key}")
                out[key] = value(next(stream))
                tok = next(stream)
                if tok == ("op", ","):
                    tok = next(stream)
            return out
        raise ValueError(f"unexpected {s!r}")
    return value(next(stream))


def literal(text, name, names=None):
    m = re.search(r"^\s*(?:const\s+)?" + re.escape(name) + r"\s*=\s*", text, re.M)
    if not m:
        raise ValueError(f"{name} not found in js/data.js")
    return parse(text, m.end(), names or {})


def jpeg_size(data):
    if data[:2] != b"\xff\xd8":
        return None
    i = 2
    while i + 9 < len(data):
        if data[i] != 0xFF:
            return None
        marker = data[i + 1]
        if marker == 0xFF:
            i += 1
            continue
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return None


def duplicates(items):
    seen = defaultdict(list)
    for key, label in items:
        seen[key].append(label)
    return {k: v for k, v in seen.items() if len(v) > 1}


def is_num(x):
    return isinstance(x, (int, float))


def main():
    js = (ROOT / "js/data.js").read_text(encoding="utf-8-sig")
    names = {n: literal(js, n) for n in ("V", "SW", "SP", "SEED")}
    cats = {c["id"] for c in literal(js, "AD.CATEGORIES")}
    units, slabs = literal(js, "AD.UNITS"), literal(js, "AD.GST_SLABS")
    listed, sweet = literal(js, "PHOTOS"), literal(js, "SWEET")
    raw = literal(js, "RAW", names)

    start = js.index("const RAW = [")
    expected = len(re.findall(rf"^\s*\['{SKU}'", js[start:js.index("\n  ];", start)], re.M))
    if not raw or len(raw) != expected:
        raise ValueError(f"read {len(raw)} products but the file has {expected}")

    # products
    for r in raw:
        who = f"{r[0]} {r[1]}" if len(r) > 1 else str(r)
        if len(r) != 12:
            errors.append(f"{who}: has {len(r)} fields, should be 12")
            continue
        sku, name, alt, cat, unit, price, mrp, gst, stock, packs, _, _ = r
        if not re.fullmatch(SKU, str(sku)):
            errors.append(f"{who}: product code should look like ABC123")
        if not str(name).strip():
            errors.append(f"{who}: no name")
        if not str(alt).strip():
            warnings.append(f"{who}: no search words")
        if cat not in cats:
            errors.append(f"{who}: unknown category {cat!r}")
        if unit not in units:
            errors.append(f"{who}: unknown unit {unit!r}")
        if gst not in slabs:
            errors.append(f"{who}: GST {gst}% is not one of {slabs}")
        if not is_num(price) or price <= 0:
            errors.append(f"{who}: wrong price {price!r}")
        elif not is_num(mrp) or mrp < price:
            errors.append(f"{who}: price Rs {price} is above MRP Rs {mrp}")
        elif (mrp - price) / mrp > 0.5:
            warnings.append(f"{who}: more than 50% below MRP (Rs {price} / Rs {mrp}), check for a typing mistake")
        if not is_num(stock) or stock < 0:
            errors.append(f"{who}: wrong stock {stock!r}")
        elif stock == 0:
            warnings.append(f"{who}: starts out of stock")
        if not packs:
            errors.append(f"{who}: no pack sizes")
        for v in packs:
            if not v.get("l") or not is_num(v.get("m")) or v["m"] <= 0 or not 0 <= v.get("d", 0) < 100:
                errors.append(f"{who}: wrong pack size {v}")
        for label in duplicates((v.get("l"), 1) for v in packs):
            errors.append(f"{who}: pack size {label!r} is there twice")
        if cat == "sweets" and sku.startswith("SWT") and sku not in sweet:
            warnings.append(f"{who}: no description, ingredients or shelf life")
    skus = {r[0] for r in raw}
    for sku in duplicates((r[0], 1) for r in raw):
        errors.append(f"{sku}: product code used more than once")
    for name, who in duplicates((str(r[1]).strip().lower(), r[0]) for r in raw).items():
        warnings.append(f"Same name {name!r}: {', '.join(who)}")

    # photos
    img = ROOT / "img"
    files = {p.name: p for p in img.iterdir() if p.is_file()}
    photos = {n[:-4]: p for n, p in files.items() if re.fullmatch(SKU + r"\.jpg", n)}
    for sku in duplicates((s, 1) for s in listed):
        warnings.append(f"{sku}: in the PHOTOS list twice")
    for sku in sorted(set(listed) - set(photos)):
        errors.append(f"{sku}: in the PHOTOS list, but img/{sku}.jpg is missing")
    for sku in sorted(set(listed) - skus):
        errors.append(f"{sku}: in the PHOTOS list, but there is no such product")
    for sku in sorted(set(photos) - set(listed)):
        warnings.append(f"img/{sku}.jpg: not in the PHOTOS list, so the shop doesn't show it")
    no_photo = sorted(skus - set(listed))
    for sku in no_photo:
        warnings.append(f"{sku}: no photo, shows a drawing")
    for n in sorted(set(files) - {s + ".jpg" for s in photos} - {"CREDITS.md", "hero.jpg"}):
        warnings.append(f"img/{n}: not a product photo, but would be published with the site")
    hashes = []
    for sku, p in sorted(photos.items()):
        data = p.read_bytes()
        hashes.append((hashlib.sha256(data).hexdigest(), sku))
        size = jpeg_size(data)
        if not size:
            errors.append(f"img/{p.name}: not a readable JPEG")
        elif min(size) < MIN_PHOTO_PX:
            warnings.append(f"img/{p.name}: low resolution ({size[0]}x{size[1]}), may look blurred")
        elif max(size) / min(size) > 2:
            warnings.append(f"img/{p.name}: very long or wide ({size[0]}x{size[1]}), check how it is cropped")
        if len(data) > MAX_PHOTO_KB * 1024:
            warnings.append(f"img/{p.name}: large file ({len(data) // 1024} KB)")
    for who in duplicates(hashes).values():
        warnings.append(f"Same photo used for {', '.join(who)}")

    # credits
    text = (img / "CREDITS.md").read_text(encoding="utf-8-sig")
    m = re.search(r"The photos for (.*?) were added by the shop", text, re.S)
    own = set(re.findall(SKU, m.group(1))) if m else set()
    rows = re.findall(rf"^\|\s*({SKU})\.jpg\s*\|([^|]*)\|([^|]*)\|([^|]*)\|", text, re.M)
    credited = {r[0] for r in rows}
    for sku, author, licence, source in rows:
        if not author.strip() or not licence.strip() or "http" not in source:
            errors.append(f"{sku}: credit has no author, licence or source link")
        if re.search(r"\bNC\b|\bND\b|all rights", licence, re.I):
            errors.append(f"{sku}: licence {licence.strip()!r} may not allow use in a shop")
    for sku in duplicates((r[0], 1) for r in rows):
        warnings.append(f"{sku}: credited twice")
    for sku in sorted(set(photos) - own - credited):
        errors.append(f"{sku}: photo has no credit and is not listed as the shop's own")
    for sku in sorted(own & credited):
        warnings.append(f"{sku}: listed as the shop's own photo and also credited to someone else")
    for sku in sorted((own | credited) - set(photos)):
        warnings.append(f"{sku}: in CREDITS.md, but has no photo")

    print(f"Checked {len(raw)} products, {len(photos)} photos, {len(credited)} credits, {len(own)} shop photos")
    for title, items in (("ERRORS", errors), ("WARNINGS", warnings)):
        print(f"\n{title}: {len(items)}")
        for line in items:
            print("  - " + line)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.exit(main())
    except (ValueError, KeyError, OSError, StopIteration) as e:
        print(f"Could not read the catalogue: {e!r}")
        sys.exit(2)
