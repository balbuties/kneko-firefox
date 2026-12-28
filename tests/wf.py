# The girl in: a brand-new profile without own pictures, one with them, and a profile that had an older version.
from fox import *; import re
CFG=APP+r"\kneko.cfg"
Q="const c=document.querySelector('.scene-face'); let ink=0; if(c&&c.width){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; for(let i=3;i<d.length;i+=4) if(d[i]) ink++;} return [location.href.replace(/[0-9a-f-]{36}/,'…'),document.querySelector('#ntp')?.dataset.scene,document.querySelector('#ntp')?.dataset.sceneSize,ink,[...document.querySelectorAll('#ntp-scenes button')].map(b=>b.dataset.scene)]"
def look(label,f,i):
    print(label,"first tab:",f.page(Q)); f.shot(S+rf"\wf{i}a.png"); f.tab(2.5); print("   new tab:",f.page(Q)); f.shot(S+rf"\wf{i}b.png")
for i,(label,looks) in enumerate((("new, no own pictures",False),("new, own pictures",True))):
    f=Fox("wf"+str(i),2941+i,looks=looks)
    try: time.sleep(4); look(label,f,i)
    finally: f.stop()
t=open(CFG,encoding="utf-8").read(); m=re.search(r'VERSION\s*=\s*"([^"]+)"',t); print("version",m and m.group(1))
