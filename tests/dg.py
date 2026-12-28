import sys; ON=sys.argv[1]=="on"; PT=8545+(not ON)
src=open("ol1.py").read(); i=src.index("f=Fox("); exec(src[:i].replace("8530",str(PT)))
f=Fox("dg"+sys.argv[1],2989+(not ON),looks=False,prefs={"kneko.window.oneLine":ON})
DRAG="""
const [from,dx]=args; const wu=windowUtils, ds=Cc['@mozilla.org/widget/dragservice;1'].getService(Ci.nsIDragService); const wait=t=>new Promise(r=>setTimeout(r,t));
const t=gBrowser.tabs[from]; const b=t.getBoundingClientRect(); const x0=b.x+18,y0=30; let dt=null;
const bad=[]; const note=e=>bad.push(String(e.message||e.error).slice(0,160)+' '+e.lineno); window.addEventListener('error',note); const grab=e=>{dt=e.dataTransfer; dt.dropEffect='move';}; window.addEventListener('dragstart',grab,true);
ds.startDragSessionForTests(window,Ci.nsIDragService.DRAGDROP_ACTION_MOVE);
const mouse=(type,x)=>(window.synthesizeMouseEvent?window.synthesizeMouseEvent(type,x,y0,{button:0,clickCount:1,buttons:type=='mouseup'?0:1},{}):wu.sendMouseEvent(type,x,y0,0,1,0));
mouse('mousedown',x0); await wait(60); mouse('mousemove',x0+6); mouse('mousemove',x0+14); await wait(120); window.removeEventListener('dragstart',grab,true);
if(!dt) { ds.getCurrentSession(window)?.endDragSession(false); mouse('mouseup',x0); return 'no drag started'; }
const fire=(type,x,el)=>{const e=new DragEvent(type,{bubbles:true,cancelable:true,view:window,clientX:x,clientY:y0,screenX:mozInnerScreenX+x,screenY:mozInnerScreenY+y0,dataTransfer:dt}); return wu.dispatchDOMEventViaPresShellForTesting(el,e);};
const box=gBrowser.tabContainer; let mid=null;
for(let q=1;q<=10;q++){const x=x0+dx*q/10; fire('dragover',x,box); await wait(40); if(q==6) mid=[box.hasAttribute('movingtab'),getComputedStyle(gURLBar).visibility,gBrowser.tabs.map(t=>Math.round(t.getBoundingClientRect().x))];}
dt.dropEffect='move'; const types=dt.mozItemCount+':'+[...dt.mozTypesAt?.(0)??[]].join(','); fire('drop',x0+dx,box); await wait(500); ds.getCurrentSession(window)?.endDragSession(true); fire('dragend',x0+dx,t); mouse('mouseup',x0+dx); await wait(900); window.removeEventListener('error',note); return [mid,types,bad];"""
R="const r=e=>{const b=e.getBoundingClientRect(); return [b.x,b.y,b.width,b.height].map(Math.round)}; "
ST=R+"return [gBrowser.tabs.map(t=>t.label.slice(0,6)).join(' | '),'front '+gBrowser.selectedTab.label.slice(0,6),'moving '+gBrowser.tabContainer.hasAttribute('movingtab'),getComputedStyle(gURLBar).visibility,r(gBrowser.selectedTab),r(gURLBar)]"
try:
    time.sleep(2)
    for q in "abcd": f.chrome("gBrowser.addTrustedTab(args[0])",f"http://127.0.0.1:{PT}/{q}")
    time.sleep(1.5); f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(.8); print("start",f.chrome(ST))
    for what,a in (("front to the right",(1,330)),("front to the left",(3,-420)),("another one to the left",(3,-560))):
        if what!="another one to the left": a=(f.chrome("return gBrowser.selectedTab._tPos"),a[1])
        print(what,a,"mid:",f.chrome(DRAG,*a)); print("   ",f.chrome(ST))
    for _ in range(16): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://127.0.0.1:{PT}/d")
    f.chrome("gBrowser.selectedTab=gBrowser.tabs[6]"); time.sleep(1.2)
    for what,a in (("many tabs, front to the right",(6,160)),("many tabs, front to the left",(None,-200))):
        if a[0] is None: a=(f.chrome("return gBrowser.selectedTab._tPos"),a[1])
        r=f.chrome(DRAG,*a); s=f.chrome(ST); print(what,a,"now at",f.chrome("return gBrowser.selectedTab._tPos"),s[2:],r[2] if isinstance(r,list) else r)
    f.shot(S+rf"\dg_{sys.argv[1]}.png")
    print("first tab, brand-new profile:",f.chrome("const b=gBrowser.tabs[0].linkedBrowser; return [b.currentURI.spec,b.contentTitle,Services.prefs.getStringPref('browser.startup.homepage',''),Services.prefs.getBoolPref('browser.newtabpage.activity-stream.feeds.section.topstories',false)]"))
    print("window opened now:",f.chrome("const w=OpenBrowserWindow(); await new Promise(r=>setTimeout(r,2500)); const o=w.gBrowser.currentURI.spec.replace(/[0-9a-f-]{36}/,'…'); w.close(); return o"))
finally: f.stop()
