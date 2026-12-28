import threading,http.server,functools,glob
from fox import *
W=S+r"\nsite"; os.makedirs(W,exist_ok=True); N=S+r"\ffnotes"; shutil.rmtree(N,ignore_errors=True)
P="Cats sleep for most of the day, and they do it with great care and much skill. "*4
open(W+r"\a.html","w",encoding="utf-8").write(f"""<!doctype html><meta charset=utf-8><title>Cats: a *short* guide | Site</title><meta name=author content="M. Neko"><nav><a href=/x>Menu</a></nav><article><h1>Cats: a *short* guide</h1><p>{P}<a href="https://user:pw@example.com/a(b)">link</a> <a href="javascript:alert(1)">bad</a> <script>1</script></p><h2>List</h2><ul><li>one<li>two<ol><li>deep</ol></ul><p>{P}<b>bold </b>and <i>soft</i> &lt;script&gt;x&lt;/script&gt; [[x]] 5_a $5</p><pre><code>let a = 1;
  b()</code></pre><table><tr><th>A<th>B<tr><td>1<td>2|3</table><blockquote><p>{P}</p><p>second</p></blockquote><p>1. not a list. {P}</p><math><semantics><mi>x</mi><annotation encoding="application/x-tex">x^2</annotation></semantics></math><img src=/p.png alt="A cat"></article><script>JSON.stringify=()=>'hacked';Node.prototype.cloneNode=()=>{{throw 1}};window.Readability=function(){{return{{parse:()=>({{title:'hacked'}})}}}}</script>""")
open(W+r"\b.html","w").write("<title>Empty</title><p>hi")
open(W+r"\c.html","w",encoding="utf-8").write(f"<!doctype html><meta charset=utf-8><title>CON</title><meta http-equiv=content-security-policy content=\"default-src 'none'; require-trusted-types-for 'script'\"><article><p>{P}<p>{P}<p>{P}")
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1",8511),functools.partial(H,directory=W)).serve_forever,daemon=True).start()
f=Fox("notes",2971,prefs={"kneko.notes.folder":N,"intl.locale.requested":"en-US"})
def go(u,w=2): f.chrome("gBrowser.selectedBrowser.fixupAndLoadURIString(args[0],{triggeringPrincipal:Services.scriptSecurityManager.getSystemPrincipal()})",u); time.sleep(w)
def menu(click=True):
    r=f.chrome("""const b=gBrowser.selectedBrowser, m=document.getElementById('contentAreaContextMenu'); const s=new Promise(r=>m.addEventListener('popupshown',r,{once:true}));
      const a=b.browsingContext.currentWindowGlobal; const box=b.getBoundingClientRect(); const u=window.windowUtils; 
      b.browsingContext.currentWindowGlobal; EventUtilsLike: { const x=box.x+300,y=box.y+120; u.sendMouseEvent?u.sendMouseEvent('contextmenu',x,y,2,1,0):window.synthesizeMouseEvent('contextmenu',x,y,{button:2,clickCount:1}); }
      await Promise.race([s,new Promise(r=>setTimeout(r,4000))]); const i=[...m.children].find(e=>/note/i.test(e.label||'')); const l=i&&[i.label,i.hidden]; if(args[0]&&i&&!i.hidden) m.activateItem(i); else m.hidePopup(); return l""",click); time.sleep(2.5); return r
BAR="const n=gBrowser.getNotificationBox().currentNotification; return n&&[n.getAttribute('value'),n.messageText?.textContent||n.message, [...n.querySelectorAll('button')].map(b=>b.label||b.textContent)]"
try:
    time.sleep(5)
    for u in ("a","a","b","c"):
        go(f"http://127.0.0.1:8511/{u}.html"); print(u,menu(),f.chrome(BAR),os.listdir(N) if os.path.isdir(N) else None)
    go("http://127.0.0.1:8511/a.html"); f.chrome("document.getElementById('reader-mode-button').click()"); time.sleep(3)
    print("reading view",f.chrome("return gBrowser.currentURI.spec"),menu(),f.chrome(BAR),os.listdir(N)); f.shot(S+r"\n1.png")
    print("errors",[e[:300] for e in f.chrome(ERRORS)])
finally: f.stop()
for n in os.listdir(N): print("=====",n); print(open(N+"\\"+n,encoding="utf-8").read()[:2600])
