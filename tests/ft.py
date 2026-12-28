from fox import *
f=Fox("ft",2965,looks=False)
try:
    time.sleep(4); print("first tab of a brand-new profile:",f.chrome("const b=gBrowser.selectedBrowser; return [b.currentURI.spec.replace(/[0-9a-f-]{36}/,'…'),gBrowser.tabs.length,b.canGoBack]"),f.page("return [document.body.innerText.slice(0,40),document.querySelectorAll('canvas').length]")); f.shot(S+r"\ft.png")
finally: f.stop()
