# The Customize button is there without hovering, opens the panel and the first own picture shows.
from fox import *
f=Fox("cb",2966)
try:
    time.sleep(4); B="const b=document.querySelector('#ntp-customize-btn'),r=b.getBoundingClientRect(),n=document.querySelector('#ntp');"
    print("button",f.page(B+"return [b.innerText.trim(),getComputedStyle(b).opacity,Math.round(r.x),Math.round(r.y),Math.round(r.width),innerWidth,innerHeight,n.dataset.sceneSize]"))
    print("panel",f.page("document.querySelector('#ntp-customize-btn').click(); return [].map.call(document.querySelectorAll('#ntp-scenes button'),b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':''))"))
finally: f.stop()
