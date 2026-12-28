src=open("ol1.py").read(); i=src.index("f=Fox("); exec(src[:i].replace("8530","8531"))
f=Fox("ol3",2983,prefs={"ui.systemUsesDarkTheme":1,"network.dns.localDomains":"en.wikipedia.test,uni.test","browser.toolbars.bookmarks.visibility":"always"}); n=0
def add(h,p): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://{h}:8531{p}")
def sh(h=150):
    global n; n+=1; f.shot(S+rf"\q{n}.png")
L="const r=e=>{if(!e) return null; const b=e.getBoundingClientRect(); return [b.x,b.y,b.width,b.height].map(Math.round)}; const d=document.documentElement; return [d.hasAttribute('kneko-line'),'bar',r(gURLBar),'nav',r(document.getElementById('nav-bar')),'tabs',r(gBrowser.tabContainer),'toolbox',r(gNavToolbox)]"
try:
    time.sleep(2.5); f.marks([["Wikipedia","https://www.wikipedia.org/"]]); add("en.wikipedia.test","/a"); add("uni.test","/d"); f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(1); sh(); print("normal",f.chrome(L))
    f.chrome("window.resizeTo(560,700)"); time.sleep(1); sh(); print("narrow",f.chrome(L),f.chrome("return document.getElementById('nav-bar').hasAttribute('overflowing')")); f.chrome("window.resizeTo(1280,850)"); time.sleep(.8); print("wide again",f.chrome(L),f.chrome("return document.getElementById('nav-bar').hasAttribute('overflowing')"))
    f.chrome("Services.prefs.setBoolPref('sidebar.revamp',true); Services.prefs.setBoolPref('sidebar.verticalTabs',true)"); time.sleep(1.5); sh(); print("side tabs",f.chrome(L)); f.chrome("Services.prefs.setBoolPref('sidebar.verticalTabs',false); Services.prefs.setBoolPref('sidebar.revamp',false)"); time.sleep(1); print("back",f.chrome(L))
    f.chrome("gCustomizeMode.enter()"); time.sleep(2.5); sh(); print("customize",f.chrome(L)); f.chrome("gCustomizeMode.exit()"); time.sleep(2); print("back",f.chrome(L))
    f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]; BrowserCommands.fullScreen()"); time.sleep(2); print("full screen",f.chrome("return window.fullScreen"),f.chrome(L)); f.chrome("FullScreen.showNavToolbox()"); time.sleep(.5); print("shown",f.chrome(L)); f.chrome("BrowserCommands.fullScreen()"); time.sleep(1.5); print("back",f.chrome(L)); sh()
    print("popup",f.chrome("const w=OpenBrowserWindow({args:null,features:'toolbar=no,width=500,height=400'}); await new Promise(r=>setTimeout(r,2000)); const o=[w.toolbar.visible,w.document.documentElement.hasAttribute('kneko-line'),w.document.title]; w.close(); return o"))
    print("private",f.chrome("const w=OpenBrowserWindow({private:true}); await new Promise(r=>setTimeout(r,2500)); const o=[w.document.documentElement.hasAttribute('kneko-line'),w.document.title,Math.round(w.gURLBar.getBoundingClientRect().y)]; w.close(); return o"))
    f.chrome("window.openAboutDialog?openAboutDialog():window.openDialog('chrome://browser/content/aboutDialog.xhtml','','chrome')"); time.sleep(1.5); print("about",f.chrome("const w=Services.wm.getMostRecentWindow('Browser:About'); const r=w.document.getElementById('aboutDialogContainer').innerText.replace(/\\s+/g,' '); const bm=await w.browsingContext.currentWindowGlobal.drawSnapshot(null,1,'white'); w.close(); return r"))
    f.chrome("gBrowser.selectedTab=gBrowser.addTrustedTab('about:preferences')"); time.sleep(2.5); sh(); print("settings",f.page("return [document.title,(document.body.innerText.match(/[^\\n]*Firefox[^\\n]*/g)||[]).slice(0,12)]"))
    print("errors",[e[:300] for e in f.chrome("return Services.console.getMessageArray().map(m=>String(m.message||m)).filter(t=>/kneko|look\\.css|line\\.css/i.test(t)&&!/xpi\\t/.test(t)).slice(-12)")])
finally: f.stop()
from PIL import Image
im=Image.new("RGB",(1280,n*190),"white")
for i in range(n):
    a=Image.open(S+rf"\q{i+1}.png").convert("RGB"); im.paste(a.crop((0,0,min(1280,a.width),185)),(0,i*190))
im.save(S+r"\q.png")
