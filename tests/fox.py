# Drives the test copy of Firefox (Marionette protocol).
import socket,json,subprocess,os,shutil,time,base64
S=os.path.dirname(os.path.abspath(__file__)); APP=os.path.normpath(os.path.join(S,"..","..","test-app")); EXE=os.path.join(APP,"firefox.exe"); LOOKS=os.environ.get("KNEKO_LOOKS") or os.path.normpath(os.path.join(S,"..","..","..","kneko","private","looks")) # own pictures, never in the repository
class Fox:
    def __init__(s,name,port,headless=True,looks=True,exe=EXE,fresh=True,prefs={}):
        s.dir=os.path.join(S,"ff_"+name)
        if fresh and os.path.isdir(s.dir): shutil.rmtree(s.dir)
        os.makedirs(s.dir,exist_ok=True)
        if looks and fresh: shutil.copytree(LOOKS,s.dir+r"\looks")
        p={"marionette.port":port,"browser.aboutwelcome.enabled":False,"datareporting.policy.dataSubmissionPolicyBypassNotification":True,"browser.dom.window.dump.enabled":True,**prefs}
        open(s.dir+r"\user.js","w").write("".join(f"user_pref({json.dumps(k)}, {json.dumps(v)});\n" for k,v in p.items()))
        s.p=subprocess.Popen([exe,"-no-remote","-profile",s.dir,"-marionette","-remote-allow-system-access"]+(["-headless","-width","1280","-height","850"] if headless else []),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(150):
            try: s.k=socket.create_connection(("127.0.0.1",port),2); break
            except OSError: time.sleep(.2)
        s.k.settimeout(20); s.b=b""; s.n=0; s.read(); s.cmd("WebDriver:NewSession",{"capabilities":{"alwaysMatch":{"unhandledPromptBehavior":"ignore"}}})
    def read(s):
        while b":" not in s.b:
            more=s.k.recv(65536)
            if not more: raise ConnectionError("the browser closed the connection")
            s.b+=more
        n,r=s.b.split(b":",1); n=int(n)
        while len(r)<n: r+=s.k.recv(65536)
        s.b=r[n:]; return json.loads(r[:n])
    def cmd(s,name,a={}):
        s.n+=1; m=json.dumps([0,s.n,name,a]).encode(); s.k.sendall(str(len(m)).encode()+b":"+m)
        r=s.read()
        if r[2]: raise RuntimeError(f"{name}: {r[2]['error']}: {r[2]['message'][:500]}")
        return r[3]
    def ctx(s,c): s.cmd("Marionette:SetContext",{"value":c})
    def chrome(s,js,*a):
        s.ctx("chrome"); v=s.cmd("WebDriver:ExecuteAsyncScript",{"script":"const [done]=[arguments[arguments.length-1]]; const args=arguments; (async()=>{"+js+"})().then(v=>done(v),e=>done('ERR '+e+' '+(e&&e.stack)));","args":list(a),"sandbox":"system","newSandbox":False}); return v.get("value")
    def page(s,js,*a):
        # In the tab in front, whatever its kind.
        return s.chrome("const b=gBrowser.selectedBrowser; return await SpecialPowersLike(b);" if 0 else """
          const b=gBrowser.selectedBrowser; return await new Promise((ok,no)=>{ const id='k'+Math.random(); const mm=b.messageManager;
          mm.addMessageListener(id,function f(m){mm.removeMessageListener(id,f); ok(m.data);});
          mm.loadFrameScript('data:application/javascript;charset=utf-8,'+encodeURIComponent(`(async()=>{let r; try{ const w=content; r=await (w.wrappedJSObject.eval?Cu.evalInSandbox(${JSON.stringify("(async()=>{"+args[0]+"})()")}, Object.assign(Cu.Sandbox(w,{sandboxPrototype:w,wantXrays:false}))):null); }catch(e){r='ERR '+e} sendAsyncMessage('${id}', JSON.parse(JSON.stringify(r===undefined?null:r)));})()`),false); setTimeout(()=>no('timeout'),15000); });""",js)
    def shot(s,path,full=True):
        d=s.chrome("""const w=window; const wg=w.browsingContext.currentWindowGlobal; const r=args[0]?null:gBrowser.selectedBrowser.getBoundingClientRect();
          const bm=await (args[0]?wg:gBrowser.selectedBrowser.browsingContext.currentWindowGlobal).drawSnapshot(null,1,'white'); const c=new OffscreenCanvas(bm.width,bm.height); c.getContext('2d').drawImage(bm,0,0); const b=await c.convertToBlob(); const u=new Uint8Array(await b.arrayBuffer()); let t=''; for(let i=0;i<u.length;i+=8192) t+=String.fromCharCode.apply(null,u.subarray(i,i+8192)); return btoa(t);""",full)
        if str(d).startswith("ERR"): print(d); return
        open(path,"wb").write(base64.b64decode(d))
    def mouse(s,x,y,button=None,wait=.3):
        s.ctx("chrome"); a=[{"type":"pointerMove","x":int(x)-4,"y":int(y),"duration":0},{"type":"pointerMove","x":int(x),"y":int(y),"duration":0}]
        if button is not None: a+=[{"type":"pointerDown","button":button},{"type":"pause","duration":60},{"type":"pointerUp","button":button}]
        s.cmd("WebDriver:PerformActions",{"actions":[{"type":"pointer","id":"m","parameters":{"pointerType":"mouse"},"actions":a}]}); time.sleep(wait)
    def marks(s,names): s.chrome("const {PlacesUtils:P}=ChromeUtils.importESModule('resource://gre/modules/PlacesUtils.sys.mjs'); for(const n of args[0]) await P.bookmarks.insert({parentGuid:'toolbar_____',url:n[1],title:n[0]});",names)
    def spot(s,css):
        a=s.page(f"const b=document.querySelector('{css}').getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]"); t=s.chrome("return gBrowser.selectedBrowser.getBoundingClientRect().top"); return a[0],a[1]+t
    def tab(s,t=1.5): s.chrome("BrowserCommands.openTab();"); time.sleep(t)
    def stop(s):
        try: s.cmd("Marionette:Quit",{"flags":["eForceQuit"]})
        except Exception: pass
        try: s.p.wait(15)
        except Exception: subprocess.run(["taskkill","/PID",str(s.p.pid),"/T","/F"],capture_output=True)
ERRORS="return Services.console.getMessageArray().map(m=>String(m.message||m)).filter(t=>/kneko|newtab@|bridge\\.js|ntp\\.js|scene\\.js/i.test(t)).slice(-15)"