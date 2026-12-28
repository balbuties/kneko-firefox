# Puts Prism's own add-on into the browser:
#   python prism.py <folder of Prism>\\extension\\firefox <folder of Firefox> [--cookies]
# It is a copy, so a new version of Prism changes nothing here until this runs again.
import json, os, re, shutil, sys
SOURCE, FIREFOX = sys.argv[1:3]
COOKIES = "--cookies" in sys.argv
OUT = os.path.join(FIREFOX, "kneko", "prism")
ID = "prism@prismdl.site"

manifest = json.load(open(os.path.join(SOURCE, "manifest.json"), encoding="utf-8"))
assert manifest["browser_specific_settings"]["gecko"]["id"] == ID, "this is not Prism's add-on"
code = open(os.path.join(SOURCE, "background.js"), encoding="utf-8").read()
# A built-in add-on gets no question about the websites it may see, so its manifest says it.
manifest["granted_host_permissions"] = True
# Never in private windows, as in Kneko Light.
manifest["incognito"] = "not_allowed"
if not COOKIES:
    # One function collects the cookies for Prism, from the browser or from the request. It gives none.
    code, found = re.subn(r"(async function (\w+)\(\w+,\w+,\w+,\w+\)\{)(?=if\(\w+\(\w+\)\)return\"\";let \w+=\"\";try\{[^{}]*(?:\{[^{}]*\}[^{}]*)?cookies\.getAll)", r'\1return"";', code)
    assert found == 1, "Prism's add-on has changed: look at how it collects cookies first"
    manifest["permissions"].remove("cookies")
# Another number for another copy: Firefox reads the add-on again only then.
manifest["version"] += ".2" if COOKIES else ".1"

if os.path.isdir(OUT): shutil.rmtree(OUT)
shutil.copytree(SOURCE, OUT)
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8", newline="\n"), indent=2)
open(os.path.join(OUT, "background.js"), "w", encoding="utf-8", newline="\n").write(code)
print("Prism", manifest["version"], "with cookies" if COOKIES else "without cookies")
