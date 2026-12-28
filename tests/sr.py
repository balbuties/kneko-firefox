from fox import *
from PIL import Image
f=Fox("sr",2961,looks=False)
R="const r=q=>{const e=document.querySelector(q); if(!e||!e.offsetWidth) return null; const b=e.getBoundingClientRect(); return [b.x,b.y,b.width,b.height].map(Math.round)}; "
Q=R+"const a=document.querySelectorAll('.scene-link'); const t=Math.min(...[...a].map(e=>e.getBoundingClientRect().top)), u=Math.max(...[...a].map(e=>e.getBoundingClientRect().bottom)); return ['search',r('#ntp-search'),'ring',Math.round(t),Math.round(u),'page',innerWidth,innerHeight,'scrolls',document.querySelector('#ntp').scrollHeight>document.querySelector('#ntp').clientHeight,'clock',r('#ntp-clock')]"
try:
    time.sleep(3); f.marks([[n,f"https://{n.lower()}.example.com/"] for n in "Uni Notes Library Music Mail Anime Work Home".split()]); f.tab(2)
    for i,(w,h) in enumerate(((1280,850),(1920,1040),(800,560),(500,600))):
        f.chrome("window.resizeTo(args[0],args[1])",w,h); time.sleep(1.5); print((w,h),f.page(Q)); f.shot(S+rf"\sr{i}.png")
    f.chrome("window.resizeTo(1280,850)"); time.sleep(1); b=f.spot("#ntp-query"); f.mouse(b[0],b[1],0,.4); print("click types in:",f.page("return document.activeElement.id"))
    print("links covered by the box:",f.page("return [...document.querySelectorAll('.scene-link')].filter(e=>{const b=e.querySelector('.mono').getBoundingClientRect(); return !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}).length"))
finally: f.stop()
ims=[Image.open(S+rf"\sr{i}.png").convert("RGB") for i in range(4)]
a=Image.new("RGB",(1300,960),"white"); x=0
for i,p in enumerate(((0,0),(655,0),(0,470),(655,470))): m=ims[i].copy(); m.thumbnail((645,460)); a.paste(m,p)
a.save(S+r"\sr.png")
