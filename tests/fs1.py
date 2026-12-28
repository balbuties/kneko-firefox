# Which tabs may sleep? Local pages only.
from fox import *
import threading,http.server,math,struct,io,wave
def tone():
    b=io.BytesIO(); w=wave.open(b,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b"".join(struct.pack("<h",int(20*math.sin(i*.3))) for i in range(8000*4))); return b.getvalue()
T=tone()
P={"plain":"<p style='height:5000px'>long</p>","noted":"<textarea id=f></textarea>","cleared":"<textarea id=f></textarea>","search":"<form role=search><input id=f name=q></form>","rich":"<div id=f contenteditable style='height:80px'></div>",
"tick":"<input id=f type=checkbox>","choice":"<form method=post action=/answer><input id=f name=a><button id=b>go</button></form>","leave":"<input id=f type=search name=q><script>onbeforeunload=e=>{e.preventDefault();return 1}</script>",
"sound":"<audio id=a src=/tone.wav loop></audio><button id=b onclick='a.play()'>play</button>","call":"<script>const x=new RTCPeerConnection(),y=new RTCPeerConnection();x.createDataChannel('c');x.onicecandidate=e=>e.candidate&&y.addIceCandidate(e.candidate);y.onicecandidate=e=>e.candidate&&x.addIceCandidate(e.candidate);(async()=>{await x.setLocalDescription();await y.setRemoteDescription(x.localDescription);await y.setLocalDescription();await x.setRemoteDescription(y.localDescription)})()</script>",
"frame":"<iframe id=i src='http://localhost:%d/noted'></iframe>","opener":"<button id=b onclick=\"window.w=window.open('/opened')\">open</button>","opened":"signed in?","pinned":"pinned","script":"<textarea id=f></textarea><script>f.value='set by the page';f.dispatchEvent(new Event('input',{bubbles:true}))</script>","shadow":"<div id=h></div><script>const r=h.attachShadow({mode:'open'});r.innerHTML='<textarea></textarea>';</script>"}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        n=s.path.strip("/"); wav=n=="tone.wav"; b=T if wav else ("<title>%s</title>"%n+(P.get(n,"?")%s.server.server_port if n=="frame" else P.get(n,"?"))).encode()
        s.send_response(200); s.send_header("Content-Type","audio/wav" if wav else "text/html; charset=utf-8"); s.send_header("Content-Length",str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_POST(s): s.rfile.read(int(s.headers["Content-Length"])); s.path="/answer"; s.do_GET()
    def log_message(s,*a): pass
W=http.server.ThreadingHTTPServer(("127.0.0.1",0),H); threading.Thread(target=W.serve_forever,daemon=True).start(); BASE=f"http://127.0.0.1:{W.server_port}/"
import sys; PART=sys.argv[1]; f=Fox("sleep"+PART,2991+(PART=="b"),looks=False,prefs={"media.volume_scale":"0.0"} if 0 else {})
S1="const {Sleep}=ChromeUtils.importESModule('resource://kneko-newtab/sleep/sleep.sys.mjs');"
STATE="return Object.fromEntries([...gBrowser.tabs].filter(t=>/^http/.test(t.linkedBrowser.currentURI.spec)||!t.linkedBrowser.isConnected).map(t=>[t.label,t.linkedBrowser.isConnected?'awake':'ASLEEP']))"
def sel(css): return f.cmd("WebDriver:FindElement",{"using":"css selector","value":css})["value"]
eid=lambda e:list(e.values())[0]
def click(css): f.cmd("WebDriver:ElementClick",{"id":eid(sel(css))})
def keys(css,t): click(css); f.cmd("WebDriver:ElementSendKeys",{"id":eid(sel(css)),"text":t})
def go(n):
    f.ctx("content"); h=f.cmd("WebDriver:NewWindow",{"type":"tab","focus":True})["handle"]; f.cmd("WebDriver:SwitchToWindow",{"handle":h,"focus":True}); f.cmd("WebDriver:Navigate",{"url":BASE+n})
try:
    time.sleep(3); print("running:",f.chrome(S1+"return Sleep.state()"))
    for n in (("plain","noted","cleared","search","rich","tick","choice","leave") if PART=="a" else ("plain","sound","call","frame","opener","script","shadow","pinned")):
        go(n)
        if n in("noted","rich","search","leave"): keys("#f","hello there")
        elif n=="cleared": keys("#f","x\ue003")
        elif n=="tick": click("#f")
        elif n=="choice": keys("#f","a"); click("#b")
        elif n in("sound","opener"): click("#b")
        elif n=="frame": f.cmd("WebDriver:SwitchToFrame",{"element":sel("#i"),"id":sel("#i")}) if 0 else (f.cmd("WebDriver:SwitchToFrame",{"id":0}),keys("#f","in a frame"),f.cmd("WebDriver:SwitchToFrame",{"id":None}))
        elif n=="shadow": f.mouse(60,30+f.chrome('return gBrowser.selectedBrowser.getBoundingClientRect().top'),0,.3); f.ctx("chrome"); f.cmd("WebDriver:PerformActions",{"actions":[{"type":"key","id":"k","actions":[{"type":"keyDown","value":"h"},{"type":"keyUp","value":"h"}]}]}),print("shadow text typed:",repr(f.page("return document.querySelector('#h').shadowRoot.querySelector('textarea').value")))
        if n=="plain": f.cmd("WebDriver:ExecuteScript",{"script":"scrollTo(0,3000)","args":[]})
    time.sleep(1.5); f.chrome("{const t=[...gBrowser.tabs].find(t=>t.label=='pinned'); if(t) gBrowser.pinTab(t);} BrowserCommands.openTab()"); time.sleep(1.5)
    print("before:",f.chrome(STATE))
    f.chrome(S1+"Sleep.setMinutes(5)"); time.sleep(.5); print("too early:",sum(v=="ASLEEP" for v in f.chrome(STATE).values()),"asleep")
    # As if everything had been left 4 min 52 s ago: they have to sleep by themselves about 8 s later.
    f.chrome("for(const t of gBrowser.tabs) if(!t.selected) t._lastAccessed=Date.now()-292000;"+S1+"Sleep.setMinutes(5)")
    time.sleep(4); print("after 4 s:",sum(v=="ASLEEP" for v in f.chrome(STATE).values()),"asleep"); time.sleep(9); r=f.chrome(STATE)
    r=f.chrome(STATE); want={"plain":1,"cleared":1,"search":1,"script":1}
    for n,v in r.items(): print(f"  {n:9} {v:7}", "ok" if (v=="ASLEEP")==(n in want) else "WRONG")
    if PART=="a": print("errors",len(f.chrome(ERRORS))); raise SystemExit
    # Waking up: address, history and place come back.
    f.chrome("gBrowser.selectedTab=[...gBrowser.tabs].find(t=>t.label=='plain')"); time.sleep(2); print("woken:",f.page("return [location.pathname, Math.round(scrollY)]"))
    f.ctx("content"); f.chrome("gBrowser.selectedTab=[...gBrowser.tabs].find(t=>t.label=='sound')"); time.sleep(.5); f.page("document.querySelector('audio').pause()"); time.sleep(3.5)
    f.chrome("gBrowser.selectedTab=[...gBrowser.tabs].at(-1); for(const t of gBrowser.tabs) if(t.label=='sound') t._lastAccessed=Date.now()-900000;"+S1+"Sleep.setMinutes(5)"); time.sleep(6.5); print("music just stopped:",f.chrome(STATE)["sound"],"(should be awake)")
    f.tab(1.5); f.mouse(200,600,2,.8); print("panel:",f.page("const e=document.querySelector('#ntp-sleep'); e.scrollIntoView({block:'end'}); return e.innerText+' | checked '+e.querySelector('input:checked')?.value")); f.shot(S+r"\sl1.png")
    f.mouse(*f.spot("#ntp-sleep input[value=\"30\"] + span"),0,.5); print("changed to:",f.chrome("return Services.prefs.getIntPref('kneko.sleep.minutes')"))
    f.mouse(*f.spot("#ntp-sleep-now"),0,2.5); print("after Sleep now:",f.page("return document.querySelector('#ntp-sleep-count').textContent"),f.chrome(STATE)); f.shot(S+r"\sl2.png")
    f.chrome(S1+"Sleep.setMinutes(0)"); print("errors",[e[:260] for e in f.chrome("return Services.console.getMessageArray().map(m=>String(m.message||m)).filter(t=>/kneko|KnekoUnsaved|sleep/i.test(t)).slice(-12)")])
finally: f.stop()