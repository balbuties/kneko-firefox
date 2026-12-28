# Makes the download:  python pack.py <folder of Kneko Light> <new folder> <version>
# Only Kneko's own files go in. People get Firefox from Mozilla themselves (package/READ ME FIRST.txt),
# and Prism's add-on belongs to Prism. Neither is ever part of it.
import os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
LIGHT, OUT, VERSION = sys.argv[1:4]

name = f"Kneko-Firefox-{VERSION}"
top = os.path.join(OUT, name); files = os.path.join(top, "files")
os.makedirs(os.path.join(files, "defaults", "pref")); os.makedirs(os.path.join(files, "distribution"))
subprocess.run([sys.executable, "-X", "utf8", os.path.join(HERE, "build.py"), LIGHT, files], check=True)
shutil.copy(os.path.join(HERE, "firefox", "policies.json"), os.path.join(files, "distribution"))
shutil.copy(os.path.join(HERE, "LICENSE"), top)
# Notepad of older Windows needs both characters at the end of a line.
text = open(os.path.join(HERE, "package", "READ ME FIRST.txt"), encoding="ascii").read()
open(os.path.join(top, "READ ME FIRST.txt"), "w", encoding="ascii", newline="\r\n").write(text)
assert sorted(os.listdir(files)) == ["defaults", "distribution", "kneko", "kneko.cfg"], os.listdir(files)
assert sorted(os.listdir(os.path.join(files, "kneko"))) == ["kneko.ico", "newtab"], "only Kneko's own files"
print(shutil.make_archive(os.path.join(OUT, name), "zip", OUT, name))
