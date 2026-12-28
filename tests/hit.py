src=open("ol1.py").read(); i=src.index("f=Fox("); exec(src[:i].replace("8530","8532"))
import ctypes; from ctypes import wintypes as w
u=ctypes.windll.user32; u.SetProcessDPIAware(); u.SendMessageW.restype=ctypes.c_ssize_t
f=Fox("hit",2984,headless=False,prefs={"network.dns.localDomains":"en.wikipedia.test,uni.test"})
def add(h,p): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://{h}:8532{p}")
try:
    time.sleep(2); add("en.wikipedia.test","/a"); add("uni.test","/d"); f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]"); time.sleep(1.2); hs=[]
    @ctypes.WINFUNCTYPE(w.BOOL,w.HWND,w.LPARAM)
    def cb(h,l):
        p=w.DWORD(); u.GetWindowThreadProcessId(h,ctypes.byref(p)); c=ctypes.create_unicode_buffer(99); u.GetClassNameW(h,c,99)
        if c.value=="MozillaWindowClass" and u.IsWindowVisible(h): hs.append((h,p.value))
        return True
    u.EnumWindows(cb,0); pid=f.chrome("return Services.appinfo.processID"); h=[a for a,p in hs if p==pid][0]
    pts=f.chrome("const s=devicePixelRatio, c=(e,dx)=>{const r=e.getBoundingClientRect(); return [Math.round((mozInnerScreenX+r.x+(dx??r.width/2))*s),Math.round((mozInnerScreenY+r.y+r.height/2)*s)]}; const g=i=>document.getElementById(i); const last=gBrowser.tabs[2].getBoundingClientRect(); return {'tab behind':c(gBrowser.tabs[2]),'tab in front, icon':c(gBrowser.tabs[1],10),'address':c(gURLBar.inputField),'back':c(g('reload-button')),'menu':c(g('PanelUI-menu-button')),'cat':c(g('firefox-view-button')),'new tab':c(g('tabs-newtab-button')),'free place':[Math.round((mozInnerScreenX+g('alltabs-button').getBoundingClientRect().right+8)*s),Math.round((mozInnerScreenY+30)*s)],'close':c(document.querySelector('#TabsToolbar .titlebar-close'))}")
    N={1:"page",2:"MOVES WINDOW",20:"close",9:"max",8:"min",12:"edge"}
    for k,(x,y) in pts.items(): r=u.SendMessageW(h,0x84,0,ctypes.c_long((y<<16)|(x&0xFFFF)).value); print(f"{k:20}",(x,y),N.get(r,r))
finally: f.stop()
