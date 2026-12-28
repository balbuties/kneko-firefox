from fox import *
f=Fox("nw",2963,looks=False)
try:
    time.sleep(3); f.tab(1.5)
    for w in (820,880,920,1000):
        f.chrome("window.resizeTo(args[0],700)",w); time.sleep(1.2); print(w,f.chrome("const b=e=>{const r=e.getBoundingClientRect(); return [Math.round(r.x),Math.round(r.right)]}; const t=gBrowser.selectedTab; return ['one line',document.documentElement.hasAttribute('kneko-line'),'front tab',b(t),'its x',b(t.querySelector('.tab-close-button')),'tabs',b(gBrowser.tabContainer)]"))
finally: f.stop()
