# A profile that knows an older version of the page (higher number, no notes), then today's version.
from fox import *; import re
T0=time.time()
def st(*a): print(round(time.time()-T0,1),*a,flush=True)
_c=Fox.cmd
def cmd(s,n,a={}):
    t=time.time()
    try: return _c(s,n,a)
    finally:
        if time.time()-t>2: st('  slow:',n,round(time.time()-t,1))
Fox.cmd=cmd
_s=Fox.stop
def stop(s): st('stopping'); _s(s); st('stopped')
Fox.stop=stop
T=APP; CFG=T+r"\kneko.cfg"; MAN=T+r"\kneko\newtab\manifest.json"
cfg=open(CFG,encoding="utf-8").read(); man=open(MAN,encoding="utf-8").read(); now=re.search(r'const VERSION = "([^"]+)"',cfg).group(1); old="1.0.240024099"
Q="return [document.querySelector('#ntp')?.dataset.sceneSize,document.querySelector('.scene-face')?.width]"
I="const {AddonManager}=ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'); const a=await AddonManager.getAddonByID('newtab@kneko.local'); const p=WebExtensionPolicy.getByID(a.id); return [a.version,p.extension.manifest.permissions,p.extension.manifest.background?.scripts]"
try:
    open(CFG,"w",encoding="utf-8",newline="").write(cfg.replace(now,old)); m=json.loads(man); m["version"]=old; m["permissions"]=[p for p in m["permissions"] if p!="menus"]; m.pop("background",None); json.dump(m,open(MAN,"w"))
    f=Fox("up",2947)
    try: time.sleep(4); print("before:",f.chrome(I))
    finally: f.stop()
finally:
    open(CFG,"w",encoding="utf-8",newline="").write(cfg); open(MAN,"w",encoding="utf-8",newline="").write(man)
for i in (1,2):
    
    for _ in range(60):
        n=subprocess.run(["powershell","-NoProfile","-Command","@(Get-CimInstance Win32_Process -Filter \"Name='firefox.exe'\" | Where-Object { $_.CommandLine -match 'ff_up' }).Count"],capture_output=True,text=True).stdout.strip()
        if n=="0": break
        time.sleep(.5)
    st("old one gone, left:",n); f=Fox("up",2936+i,fresh=False); st("connected")
    try: time.sleep(4); print("start",i,"with today's version",now,":",f.chrome(I),"| first tab",f.page(Q),f.chrome("return document.documentElement.hasAttribute('kneko-line')"))
    finally: f.stop()
