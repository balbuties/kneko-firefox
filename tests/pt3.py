import threading,http.server,functools
from fox import *
W=S+r"\nsite"; N=S+r"\ffnotes4"; shutil.rmtree(N,ignore_errors=True); G=S+r"\fakefox\got.txt"
open(W+r"\d.html","w").write("<title>Files</title><p style='margin:60px'><a id=l href=/big.zip>zip</a>")
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path.startswith("/big.zip"):
            b=b"x"*3000000; s.send_response(200); s.send_header("Content-Type","application/zip"); s.send_header("Content-Length",str(len(b))); s.send_header("Content-Disposition",'attachment; filename="big.zip"'); s.end_headers()
            try: s.wfile.write(b)
            except OSError: pass
            return
        super().do_GET()
    def end_headers(s):
        s.send_header("Set-Cookie","secret=TOPSECRET; Path=/; HttpOnly"); super().end_headers()
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1",8514),functools.partial(H,directory=W)).serve_forever,daemon=True).start()
f=Fox("cookies",2974,prefs={"kneko.notes.folder":N,"browser.download.folderList":2,"browser.download.dir":S+r"\ffdl4"})
def go(u,w=2): f.chrome("gBrowser.selectedBrowser.fixupAndLoadURIString(args[0],{triggeringPrincipal:Services.scriptSecurityManager.getSystemPrincipal()})",u); time.sleep(w)
got=lambda: open(G,encoding="utf-8").read().splitlines() if os.path.exists(G) else []
try:
    time.sleep(5)
    print("add-ons",f.chrome("const {AddonManager}=ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'); const r=[]; for(const a of await AddonManager.getAddonsByTypes(['extension'])) if(!a.hidden){const p=WebExtensionPolicy.getByID(a.id); r.push([a.name,a.version,a.isActive,a.permissions&AddonManager.PERM_CAN_DISABLE?'can be turned off':'fixed',p?.allowedOrigins.patterns.length,'private:'+p?.privateBrowsingAllowed])} return r"))
    go("http://127.0.0.1:8514/d.html",3); f.mouse(*f.spot("#l"),0,4); print("after click:"); [print("  ",g[:700]) for g in got()]
    print("cookie passed on:",any("TOPSECRET" in g for g in got()),"| cookie in browser:",f.chrome("return Services.cookies.cookies.length"),"| downloaded here:",os.path.exists(S+r"\ffdl4") and os.listdir(S+r"\ffdl4"))
    go("http://127.0.0.1:8514/a.html"); 
    r=f.chrome("""const {Notes}=ChromeUtils.importESModule('resource://kneko-newtab/notes/notes.sys.mjs'); const b=gBrowser.selectedBrowser; const r=await Notes.save(b,{saved:'Note saved in {folder}',nothing:'n',failed:'f',show:'Show note'}); await new Promise(r=>setTimeout(r,700)); const x=gBrowser.getNotificationBox(b); return [r,x.currentNotification?.getAttribute('value'),x.stack?.childElementCount,x.stack?.isConnected,document.querySelectorAll('notification-message').length, x.stack?.outerHTML.slice(0,500)]"""); print(r)
    f.shot(S+r"\p1.png")
    print("errors",[e[:300] for e in f.chrome("return Services.console.getMessageArray().map(m=>String(m.message||m)).filter(t=>/kneko|prism|notif/i.test(t)).slice(-12)")])
finally: f.stop()
