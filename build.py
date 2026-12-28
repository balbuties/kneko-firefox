# Puts the new tab page together:  python build.py <folder of Kneko Light> <folder of Firefox>
# The page comes from Kneko Light without changes; only src/ belongs to this add-on.
import hashlib, json, os, re, shutil, sys, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
LIGHT, FIREFOX = sys.argv[1:3]
OUT = os.path.join(FIREFOX, "kneko", "newtab")

def read(*p): return open(os.path.join(*p), encoding="utf-8").read().replace("\r\n", "\n")
def between(text, a, b=None):
    i = text.index(a); return text[i:text.index(b, i) if b else len(text)]

files = {}
css = read(LIGHT, "ui/chrome/styles.css")
files["styles.css"] = read(HERE, "src/page.css") + between(css, "/* ---------- Buttons", "/* ---------- Tabs") + between(css, "/* ---------- New Tab page")
for name in ("tokens.css", "motion.css", "common.js", "scene.js"): files["shared/" + name] = read(LIGHT, "ui/shared", name)
files["ntp.js"] = read(LIGHT, "ui/chrome/ntp.js")
for name in ("bridge.js", "first.js", "manifest.json", "api/schema.json", "api/parent.js", "sleep.js", "sleep/sleep.sys.mjs", "sleep/unsaved.sys.mjs", "notes/menu.js", "notes/notes.sys.mjs", "notes/find.sys.mjs", "notes/article.sys.mjs", "window/window.sys.mjs", "window/icon.sys.mjs", "window/look.sys.mjs", "window/line.sys.mjs", "window/line.css", "window/brand.sys.mjs"): files[name] = read(HERE, "src", name)
texts = {}; own = json.loads(read(HERE, "src/texts.json"))
for name in ("en", "pt-BR", "fr", "ru"):
    t = json.loads(read(LIGHT, "ui/locales", name + ".json")); texts[name] = {"newtab": t["newtab"], "chrome": {"close": t["chrome"]["close"]}, "sleep": own[name], "notes": {"save": t["contextMenu"]["saveNote"], "saved": t["chrome"]["noteSaved"], "nothing": t["chrome"]["noArticle"], "failed": t["chrome"]["noteFailed"], "show": t["reader"]["showNote"]}}
files["texts.js"] = "window.KNEKO_TEXTS = " + json.dumps(texts, ensure_ascii=False, separators=(",", ":")) + ";\n"
# `module` and `define` are named so that a page can't take the library through its own.
files["notes/find.js"] = "function knekoFind(module, define) {\nvar UNSAVED = false;\n" + read(LIGHT, "ui/vendor/readability.js") + "\n" + read(LIGHT, "ui/vendor/extract.js") + "\n}\n"
# The colours of the window, and the two ears in them.
EAR = ["..##.....", "..#x#....", "..#xx#...", ".#xixx#..", ".#xiixx#.", "#xxiiixx#", "#xxiiixxx"]
def colours(name, accent, line):
    found = dict(re.findall(r"--([a-z-]+): ([^;]+);", between(read(LIGHT, "ui/shared/tokens.css"), f':root[data-theme="{name}"] {{', "}")))
    used = {"frame": "bg-chrome", "text": "text-primary", "soft": "text-secondary", "field": "bg-input", "hover": "bg-hover", "active": "bg-active", "line": "border-subtle", "line2": "border-strong", "tab": "bg-elevated"}
    out = {k: found[v] for k, v in used.items()} | {"accent": accent, "earline": line}
    paint = {"#": line, "x": out["tab"], "i": accent}
    for n, flip in ((1, False), (2, True)):
        dots = "".join(f"<rect x='{8 - x if flip else x}' y='{y}' width='1.02' height='1.02' fill='{paint[c]}'/>" for y, row in enumerate(EAR) for x, c in enumerate(row) if c != ".")
        svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 7' shape-rendering='crispEdges'>{dots}</svg>"
        out[f"ear{n}"] = f'url("data:image/svg+xml,{urllib.parse.quote(svg)}")'
    return " ".join(f"--k-{k}: {v};" for k, v in out.items())
files["window/look.css"] = read(HERE, "src/window/look.css").replace("(build.py fills in @DAY@ and @NIGHT@)", "(build.py)").replace("@DAY@", colours("sakura-light", "#c43f6c", "#d49bae")).replace("@NIGHT@", colours("sakura", "#f27aa5", "#895873"))
files["window/brand.properties"] = "brandShorterName=Kneko\nbrandShortName=Kneko\nbrandFullName=Kneko\n"
files["window/l10n/branding/brand.ftl"] = "".join(f"-brand-{n}-name = Kneko\n" for n in ("shorter", "short", "shortcut", "full", "product")) + "-vendor-short-name = Mozilla\ntrademarkInfo = Firefox and the Firefox logos are trademarks of the Mozilla Foundation.\n"
files["window/l10n/toolkit/branding/brandings.ftl"] = read(HERE, "src/window/brandings.ftl")
files["window/logo.svg"] = read(LIGHT, "assets/icons/cat-mark.svg").replace("#eef1f6", "#e0527f")
files["window/wordmark.svg"] = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 172 48' width='172' height='48'><text x='0' y='36' font-family='Segoe UI,sans-serif' font-size='38' font-weight='700' fill='#e0527f'>Kneko</text></svg>"
files["LICENSE"] = read(LIGHT, "LICENSE")

marks = ""
for mark, path in [("cat-mark", "assets/icons/cat-mark.svg")] + [("ql-" + n, f"assets/icons/quicklinks/{n}.svg") for n in ("wikipedia", "github", "youtube", "hackernews")]:
    body = re.sub(r"<!--.*?-->", "", read(LIGHT, path), flags=re.S).strip(); head = '<svg xmlns="http://www.w3.org/2000/svg"'
    assert body.startswith(head) and body.endswith("</svg>"), path
    marks += f'<symbol id="{mark}"' + body[len(head):-6].replace("#eef1f6", "currentColor") + "</symbol>"
page = between(read(LIGHT, "ui/chrome/index.html"), '  <main id="ntp"', "</body>")
files["newtab.html"] = f"""<!doctype html>
<html lang="en" data-corners="balanced" data-density="comfortable">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <title></title>
  <link rel="icon" href="icons/48.png">
  <script src="texts.js"></script>
  <script src="first.js"></script>
  <link rel="stylesheet" href="shared/tokens.css">
  <link rel="stylesheet" href="shared/motion.css">
  <link rel="stylesheet" href="styles.css">
  <script src="shared/common.js"></script>
  <script src="ntp.js" defer></script>
  <script src="bridge.js" defer></script>
  <script src="sleep.js" defer></script>
</head>
<body>
  <svg hidden aria-hidden="true">{marks}</svg>
{page}</body>
</html>
"""
# A new number whenever something changed: Firefox reads the add-on again only then.
LOOKS = os.path.join(LIGHT, "assets", "looks")
looks = {name: open(os.path.join(LOOKS, name), "rb").read() for name in sorted(os.listdir(LOOKS))}
number = int(hashlib.sha256(json.dumps(files, sort_keys=True).encode() + b"".join(looks.values())).hexdigest()[:7], 16)
manifest = json.loads(files["manifest.json"]); manifest["version"] = version = f'{manifest["version"]}.{number}'
files["manifest.json"] = json.dumps(manifest, indent=2) + "\n"

if os.path.isdir(OUT): shutil.rmtree(OUT)
for name, text in files.items():
    path = os.path.join(OUT, name); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "w", encoding="utf-8", newline="\n").write(text)
os.makedirs(os.path.join(OUT, "looks"))
for name, data in looks.items(): open(os.path.join(OUT, "looks", name), "wb").write(data)
os.makedirs(os.path.join(OUT, "icons"))
for size in (48, 128): shutil.copy(os.path.join(LIGHT, f"assets/icons/kneko-{size}.png"), os.path.join(OUT, f"icons/{size}.png"))
shutil.copy(os.path.join(LIGHT, "assets/icons/kneko.ico"), os.path.join(FIREFOX, "kneko/kneko.ico"))  # for the shortcut
open(os.path.join(FIREFOX, "defaults/pref/kneko.js"), "w", newline="\n").write(read(HERE, "firefox/kneko.js"))
open(os.path.join(FIREFOX, "kneko.cfg"), "w", newline="\n").write(read(HERE, "firefox/kneko.cfg").replace("@VERSION@", version))
print("version", version, "files", len(files) + 2, "size", sum(len(t.encode()) for t in files.values()))