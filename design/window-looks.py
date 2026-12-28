import re,base64
import os; L=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","..","kneko"))
def cols(name):
    t=open(L+r"\ui\shared\tokens.css",encoding="utf-8").read(); b=t[t.index(f':root[data-theme="{name}"] {{'):]; return dict(re.findall(r"--([a-z-]+): ([^;]+);",b[:b.index("}")]))
d,n=cols("sakura-light"),cols("sakura")
ld=lambda k: f"light-dark({d[k]}, {n[k]})"
cat="data:image/png;base64,"+base64.b64encode(open(L+r"\assets\icons\kneko-48.png","rb").read()).decode()
K={"frame":"bg-chrome","page":"bg-page","text":"text-primary","soft":"text-secondary","field":"bg-input","hover":"bg-hover","active":"bg-active","line":"border-subtle","line2":"border-strong","tab":"bg-elevated"}
def ear(fill,line,inner,flip):
    a=["....x....",]; rows=["..##.....","..#x#....","..#xx#...",".#xixx#..",".#xiixx#.","#xxiiixx#","#xxiiixxx"]
    r="".join(f"<rect x='{(8-x) if flip else x}' y='{y}' width='1.02' height='1.02' fill='{ {'#':line,'x':fill,'i':inner}[c]}'/>" for y,row in enumerate(rows) for x,c in enumerate(row) if c!=".")
    import urllib.parse; return "url(\"data:image/svg+xml,"+urllib.parse.quote(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 7' shape-rendering='crispEdges'>{r}</svg>")+"\")"
def var(c,accent,on,line): return "".join(f"--k-{k}:{c[v]};" for k,v in K.items())+f"--k-accent:{accent};--k-on:{on};--k-earline:{line};--k-ear1:{ear(c['bg-elevated'],line,accent,False)};--k-ear2:{ear(c['bg-elevated'],line,accent,True)};"
LIGHT=var(d,"#c43f6c","#fff","#d49bae"); DARK=var(n,"#f27aa5","#2a0f1a","#895873")
BASE=f"""@-moz-document url("chrome://browser/content/browser.xhtml") {{
:root {{ {LIGHT} }} @media (prefers-color-scheme: dark) {{ :root {{ {DARK} }} }}
:root {{
  --toolbox-background-color:var(--k-frame)!important; --toolbox-background-color-inactive:var(--k-frame)!important; --toolbox-text-color:var(--k-text)!important; --toolbox-text-color-inactive:var(--k-soft)!important; --focus-outline-color:var(--k-accent)!important; --chrome-content-separator-color:var(--k-line)!important; --toolbarbutton-border-radius:8px!important; --tab-border-radius:9px!important; --toolbarbutton-background-color-hover:var(--k-hover)!important; --toolbarbutton-background-color-active:var(--k-active)!important }}
#navigator-toolbox {{ background:var(--k-frame)!important; color:var(--k-text)!important; border-bottom-color:var(--k-line)!important; }}
#nav-bar, #PersonalToolbar {{ background:transparent!important; color:var(--k-text)!important; border-color:transparent!important; box-shadow:none!important; }}
#nav-bar toolbarbutton, #TabsToolbar toolbarbutton, #TabsToolbar .toolbarbutton-1 {{ color:var(--k-soft)!important; }}
.urlbar-background, #searchbar {{ background:var(--k-field)!important; border:1px solid var(--k-line)!important; border-radius:10px!important; box-shadow:none!important; outline-color:var(--k-accent)!important; }}
#urlbar {{ color:var(--k-text)!important; }}
#urlbar-container {{ max-width:none!important; }}
.tab-background {{ box-shadow:none!important; outline:none!important; border:0!important; }}
.tabbrowser-tab {{ color:var(--k-soft)!important; }}
.tabbrowser-tab:hover:not([selected]) .tab-background {{ background:var(--k-hover)!important; }}
.tabbrowser-tab[selected] {{ color:var(--k-text)!important; }}
.tabbrowser-tab[selected] .tab-background {{ background:var(--k-tab)!important; }}
#remote-control-box {{ display:none!important }} #urlbar[remotecontrol] .urlbar-background, :root[remotecontrol] .urlbar-background {{ background-image:none!important; }}
"""
CAT=f"""#firefox-view-button {{ list-style-image:url("{cat}")!important; }} #firefox-view-button .toolbarbutton-icon {{ width:32px!important; height:32px!important; padding:4px!important; fill:none!important; }}
"""
PILL=""".tab-background { border-radius:99px!important; } .urlbar-background, .urlbar-input-container { border-radius:99px!important; } #nav-bar, #TabsToolbar { --toolbarbutton-border-radius:99px!important; }
.tabbrowser-tab[selected] .tab-background { background:var(--k-accent)!important; } .tabbrowser-tab[selected] .tab-content { color:var(--k-on)!important; } .tabbrowser-tab[selected] .tab-close-button { color:var(--k-on)!important; }
"""
EARS=""".tab-background { border-radius:10px!important; } .tab-background { margin-block:12px 4px!important; } .tab-content { padding-top:8px!important; }
.tabbrowser-tab[selected] .tab-background { border:1.5px solid var(--k-earline)!important; }
.tabbrowser-tab[selected] .tab-stack::before, .tabbrowser-tab[selected] .tab-stack::after { content:""; position:absolute; top:3px; width:18px; height:14px; background:var(--k-ear1) 0 0/100% 100% no-repeat; z-index:3; pointer-events:none; }
.tabbrowser-tab[selected] .tab-stack::before { left:9px; } .tabbrowser-tab[selected] .tab-stack::after { right:9px; background-image:var(--k-ear2); }
.tabbrowser-tab[selected] .tab-stack { position:relative; } .tabbrowser-tab, #tabbrowser-tabs, #tabbrowser-arrowscrollbox, .tab-stack { overflow:visible!important; }
"""
LOOKS=[BASE+"}",BASE+CAT+PILL+"}",BASE+CAT+EARS+"}"]
