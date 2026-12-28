from fox import *
from PIL import Image
Q="const c=document.querySelector('.scene-face'); let ink=0; const cols=new Set(); if(c&&c.width){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; for(let i=0;i<d.length;i+=4) if(d[i+3]){ink++; cols.add(d[i]+','+d[i+1]+','+d[i+2]);}} return [document.querySelector('#ntp')?.dataset.scene,document.querySelector('#ntp')?.dataset.sceneSize,'drawn',ink,'colours',cols.size]"
f=Fox("wf2",2945,looks=True)
try:
    time.sleep(4); print("nobody chosen, first tab:",f.page(Q)); f.shot(S+r"\wg0.png"); f.tab(2); print("new tab:",f.page(Q))
    f.mouse(200,600,2,1); print("choices:",f.page("return [...document.querySelectorAll('#ntp-scenes [data-scene]')].map(b=>b.dataset.scene+(b.getAttribute('aria-pressed')==='true'||b.classList.contains('active')?'*':''))"))
    for i,n in ((1,"own2"),(2,"own3"),(3,"cream")):
        f.page(f"document.querySelector('#ntp-scenes [data-scene={n}]').click()"); time.sleep(.8); f.tab(2); print("chose",n,"-> a new tab shows",f.page(Q)); f.shot(S+rf"\wg{i}.png")
        f.mouse(200,600,2,1)
finally: f.stop()
a=Image.new("RGB",(1300,870),"white")
for i in range(4): m=Image.open(S+rf"\wg{i}.png").convert("RGB"); m.thumbnail((645,430)); a.paste(m,(655*(i%2),435*(i//2)))
a.save(S+r"\wg.png")
