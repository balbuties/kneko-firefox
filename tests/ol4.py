src=open("ol1.py").read(); i=src.index("f=Fox("); exec(src[:i].replace("8530","8534"))
f=Fox("ol4",2987,prefs={"ui.systemUsesDarkTheme":0,"network.dns.localDomains":"en.wikipedia.test,uni.test","dom.disable_open_during_load":False})
def add(h,p): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://{h}:8534{p}")
C="const r=e=>{const b=e.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]}; "
def key(*ks):
    a=[]
    for k in ks: a+=[{"type":"keyDown","value":k},{"type":"keyUp","value":k}]
    f.ctx("chrome"); f.cmd("WebDriver:PerformActions",{"actions":[{"type":"key","id":"k","actions":a}]})
try:
    time.sleep(2.5); add("en.wikipedia.test","/a"); add("uni.test","/d"); f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(1)
    f.chrome("window.resizeTo(700,700)"); time.sleep(1); f.shot(S+r"\z1.png"); print("narrow: one line",f.chrome("return document.documentElement.hasAttribute('kneko-line')")); f.chrome("window.resizeTo(1280,850)"); time.sleep(1); print("wide: one line",f.chrome("return document.documentElement.hasAttribute('kneko-line')"))
    f.mouse(*f.chrome(C+"return r(gURLBar.inputField)"),0,.4); key(*f"http://uni.test:8534/c"); key("\ue007"); time.sleep(1.5); print("typed address opens:",f.chrome("return [gBrowser.currentURI.spec,gBrowser.tabs.length,document.getElementById('kneko-site').innerText]"))
    # drag the tab in front by its icon to the end
    a=f.chrome(C+"const t=gBrowser.selectedTab.getBoundingClientRect(); return [t.x+20,30]"); b=f.chrome("const t=gBrowser.tabs[2].getBoundingClientRect(); return [t.right-5,30]")
    f.mouse(*f.chrome(C+"return r(gBrowser.tabs[2])"),0,.8); print("click selects the other tab:",f.chrome("return gBrowser.selectedTab._tPos"))
    f.mouse(*f.chrome(C+"return r(gBrowser.selectedTab.querySelector('.tab-close-button'))"),0,1); print("x closes:",f.chrome("return gBrowser.tabs.length"))
    print("icon can be dragged:",f.chrome(C+"const t=gBrowser.selectedTab.getBoundingClientRect(); const e=document.elementFromPoint(t.x+10,30); return e?.closest('tab')===gBrowser.selectedTab"))
    f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]; gBrowser.selectedTab.setAttribute('muted','true')"); time.sleep(.5); print("sound tab, place and bar:",f.chrome("const x=e=>{const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.right)]}; return [x(gBrowser.selectedTab.querySelector('.tab-audio-button')),x(gURLBar)]")); f.shot(S+r"\z2.png"); f.chrome("gBrowser.selectedTab.removeAttribute('muted')")
    f.chrome("gBrowser.selectedTab=gBrowser.addTrustedTab('about:preferences')"); time.sleep(2); print("settings label:",f.chrome("return document.getElementById('identity-icon-label').value"))
    f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]; gBrowser.removeTab(gBrowser.tabs.at(-1))"); time.sleep(.5)
    f.page("window.open('/b','_blank','width=520,height=400')"); time.sleep(2.5); print("popup:",f.chrome("const w=Services.wm.getMostRecentWindow('navigator:browser'); const o=[w===window,w.toolbar.visible,w.document.documentElement.hasAttribute('kneko-line'),w.gURLBar.value,Math.round(w.gURLBar.getBoundingClientRect().width)]; if(w!==window) w.close(); return o"))
    pass
    print("Firefox left in the menu:",f.chrome("document.getElementById('PanelUI-menu-button').click(); await new Promise(r=>setTimeout(r,1500)); const t=[...document.querySelectorAll('#appMenu-popup [label],#mainPopupSet [label],#main-menubar [label]')].map(e=>e.getAttribute('label')).filter(l=>/firefox/i.test(l)); PanelUI.hide(); return t"))
finally: f.stop()
