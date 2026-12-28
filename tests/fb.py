src=open("ol1.py").read(); i=src.index("f=Fox("); exec(src[:i].replace("8530","8541"))
f=Fox("fb",2995,looks=False,prefs={"ui.systemUsesDarkTheme":0,"network.dns.localDomains":"en.wikipedia.test,uni.test"})
def add(h,p): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://{h}:8541{p}")
def combo(mod,k): f.ctx("chrome"); f.cmd("WebDriver:PerformActions",{"actions":[{"type":"key","id":"k","actions":[{"type":"keyDown","value":mod},{"type":"keyDown","value":k},{"type":"keyUp","value":k},{"type":"keyUp","value":mod}]}]})
def typ(t): f.ctx("chrome"); f.cmd("WebDriver:PerformActions",{"actions":[{"type":"key","id":"k","actions":[x for c in t for x in ({"type":"keyDown","value":c},{"type":"keyUp","value":c})]}]})
R="const r=e=>{const b=e.getBoundingClientRect(); return [b.x,b.y,b.width,b.height].map(Math.round)}; "
try:
    time.sleep(2); add("en.wikipedia.test","/a"); add("uni.test","/d"); f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(1); f.mouse(400,400,0,.3)
    combo("\ue009","f"); time.sleep(1); typ("japan"); time.sleep(1); print("find bar, page:",f.chrome(R+"return [r(gFindBar),r(gBrowser.selectedBrowser),gFindBar.hidden,gFindBar._findField.value,gFindBar._foundMatches?.value||gFindBar._foundMatches?.textContent,innerHeight]")); f.shot(S+r"\w1.png")
    typ("\ue00c"); time.sleep(.8); print("closed:",f.chrome(R+"return [gFindBar.hidden,r(gBrowser.selectedBrowser)]"))
    for _ in range(18): add("uni.test","/d")
    time.sleep(1); f.chrome("gBrowser.selectedTab=gBrowser.tabs[2]; gBrowser.tabContainer.arrowScrollbox.scrollByPixels(1200,true)"); time.sleep(.7); combo("\ue009","l"); time.sleep(.6); print("Ctrl+L:",f.chrome(R+"return [gURLBar.focused,r(gURLBar),r(gBrowser.selectedTab)]")); typ("\ue00c\ue00c")
    f.chrome("while(gBrowser.tabs.length>4) gBrowser.removeTab(gBrowser.tabs.at(-1),{animate:false}); gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(.8)
    for who in ("another tab","tab in front"):
        a=f.chrome(R+"const t=args[0]?gBrowser.selectedTab:gBrowser.tabs[2]; const b=r(t); return [t._tPos,b[0]+18,30,r(gBrowser.tabs[3])]",who=="tab in front"); x,y,e=a[1],a[2],a[3][0]+a[3][2]-4
        f.ctx("chrome"); f.cmd("WebDriver:PerformActions",{"actions":[{"type":"pointer","id":"m","parameters":{"pointerType":"mouse"},"actions":[{"type":"pointerMove","x":x,"y":y,"duration":0},{"type":"pointerDown","button":0}]+[{"type":"pointerMove","x":int(x+(e-x)*q/8),"y":y,"duration":40} for q in range(1,9)]+[{"type":"pause","duration":200},{"type":"pointerUp","button":0}]}]}); time.sleep(.8)
        print("drag",who,"from",a[0],"order now:",f.chrome("return [gBrowser.tabs.map(t=>t.label.slice(0,8)),gBrowser.selectedTab._tPos,gBrowser.tabContainer.hasAttribute('movingtab')]"))
finally: f.stop()
