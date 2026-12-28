import sys,struct,json,os
D=os.path.dirname(os.path.abspath(__file__)); i=sys.stdin.buffer; o=sys.stdout.buffer
while 1:
    n=i.read(4)
    if len(n)<4: break
    m=json.loads(i.read(struct.unpack("@I",n)[0])); open(D+"/got.txt","a",encoding="utf-8").write(json.dumps(m)+"\n")
    r={"id":m.get("id"),"accepted":True,"ok":True}
    if m.get("type")=="hello": r.update(type="hello",version="1.4.1",appRunning=True)
    b=json.dumps(r).encode(); o.write(struct.pack("@I",len(b))+b); o.flush()
