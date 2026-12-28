from fox import *; import threading,http.server
P={"/a":"Cats in Japanese folklore","/b":"lofi beats to study to","/c":"Pull requests","/d":"Linear algebra notes"}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        b=f"<!doctype html><title>{P.get(s.path,'x')}</title><h1>{P.get(s.path,'x')}</h1>".encode(); s.send_response(200); s.send_header("Content-Type","text/html"); s.end_headers(); s.wfile.write(b)
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1",8530),H).serve_forever,daemon=True).start()
f=Fox("ol1",2982,prefs={"ui.systemUsesDarkTheme":0,"browser.toolbars.bookmarks.visibility":"never","network.dns.localDomains":"en.wikipedia.test,www.youtube.test,github.test,uni.test"})
def add(h,p): f.chrome("gBrowser.addTrustedTab(args[0])",f"http://{h}:8530{p}")
n=0
def sh():
    global n; n+=1; f.shot(S+rf"\o{n}.png")
try:
    time.sleep(3); print("title",f.chrome("return [document.title, document.documentElement.hasAttribute('kneko-line')]"))
    for h,p in (("en.wikipedia.test","/a"),("www.youtube.test","/b"),("github.test","/c"),("uni.test","/d")): add(h,p)
    time.sleep(1.5); f.chrome("gBrowser.selectedTab=gBrowser.tabs[2]"); time.sleep(1); sh()
    f.tab(1.5); sh()
    f.chrome("gBrowser.selectedTab=gBrowser.tabs[1]; gURLBar.focus(); gURLBar.search('lofi')"); time.sleep(1.5); sh()
    f.chrome("gURLBar.view.close(); gURLBar.blur(); gBrowser.pinTab(gBrowser.tabs[1])"); time.sleep(.8); sh()
    for i in range(18): add("uni.test","/d")
    f.chrome("Services.prefs.setIntPref('ui.systemUsesDarkTheme',1); gBrowser.selectedTab=gBrowser.tabs[8]"); time.sleep(1.5); sh()
    f.chrome("gBrowser.tabContainer.arrowScrollbox.scrollByPixels(900,true)"); time.sleep(.6); sh()
    print("errors",[e[:300] for e in f.chrome("return Services.console.getMessageArray().map(m=>String(m.message||m)).filter(t=>/kneko/i.test(t)).slice(-12)")])
finally: f.stop()
from PIL import Image
im=Image.new("RGB",(1280,n*150),"white")
for i in range(n): im.paste(Image.open(S+rf"\o{i+1}.png").convert("RGB").crop((0,0,1280,145)),(0,i*150))
im.save(S+r"\o.png")
