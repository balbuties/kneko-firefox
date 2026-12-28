# Checks the finished download in a Firefox ESR that was installed next to another Firefox, as the steps
# in "READ ME FIRST.txt" say:  python package.py <folder with Kneko's files> <firefox.exe of the other one>
# Only for GitHub's machines: it starts both with their usual profiles.
import configparser, glob, json, os, subprocess, sys, time
if not os.environ.get("GITHUB_ACTIONS"): sys.exit("Not on a person's computer: it uses the usual profiles.")
KNEKO, OTHER = os.path.join(sys.argv[1], "firefox.exe"), sys.argv[2]
HOME = os.path.join(os.environ["APPDATA"], "Mozilla", "Firefox")
ID = "newtab@kneko.local"

def profiles():
    ini = configparser.ConfigParser(); ini.read(os.path.join(HOME, "profiles.ini"), encoding="utf-8")
    return {os.path.join(HOME, ini[s]["Path"]) for s in ini.sections() if s.startswith("Profile")}
def used(folder): return os.path.exists(os.path.join(folder, "extensions.json"))
def has_kneko(folder):
    addons = json.load(open(os.path.join(folder, "extensions.json"), encoding="utf-8"))["addons"]
    return any(a["id"] == ID and a["active"] for a in addons)
# The program that is started may hand over to another process and end, so ask for all of this folder.
def processes(exe, then=""):
    ask = f"@(Get-Process firefox -ErrorAction SilentlyContinue | Where-Object Path -eq '{exe}')"
    return int(subprocess.run(["pwsh", "-NoProfile", "-Command", f"$p = {ask}; {then}; $p.Count"], capture_output=True, text=True, check=True).stdout.split()[-1])
def run(exe, seconds, picture=None):
    subprocess.Popen([exe]); time.sleep(seconds)
    if picture:
        subprocess.run(["pwsh", "-NoProfile", "-Command", "Add-Type -AssemblyName System.Windows.Forms, System.Drawing;"
            "$s = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object Drawing.Bitmap $s.Width, $s.Height;"
            "[Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save('" + picture + "')"], check=True)
    assert processes(exe, "$p | ForEach-Object { $null = $_.CloseMainWindow() }"), f"{exe} ended by itself"
    time.sleep(6); processes(exe, "$p | Stop-Process -Force -ErrorAction SilentlyContinue"); time.sleep(2)

run(OTHER, 20); before = {p for p in profiles() if used(p)}
print("the usual Firefox:", before)
assert before and not any(map(has_kneko, before))
run(KNEKO, 30, os.path.abspath("kneko.png")); new = {p for p in profiles() if used(p)} - before
print("Kneko:", new)
assert len(new) == 1 and has_kneko(new.pop()), "Kneko needs a profile of its own, with its new tab page"
run(OTHER, 15); assert not any(map(has_kneko, before)), "the usual Firefox must stay as it is"
print("ok")
