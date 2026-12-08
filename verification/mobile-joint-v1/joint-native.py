import ctypes as C,sys,hashlib,struct,json
U=C.c_uint64; I=C.c_int32; D=C.c_uint32
class Joint(C.Structure):_fields_=[('ticket',U),('epoch',U)]
class Cancel(C.Structure):_fields_=[('ids',U*256),('count',D)]
l=C.CDLL(sys.argv[1]); md=hashlib.sha256()
for n,a in [('eg_open',[U,D,D]),('eg_transition',[U,D,C.POINTER(Cancel)]),('eg_release',[U]),('ja_begin',[U,D,I,C.POINTER(Joint)]),('ja_fail_closed',[U,U,U]),('ja_snapshot',[C.POINTER(U)])]:
 f=getattr(l,n);f.argtypes=a;f.restype=I;globals()[n]=f
high=owner=steps=0; snap=(U*4)(); c=Cancel()
with open(sys.argv[2],'w') as corpus:
 for cap in (1,2,3):
  for h in range(8**5):
   owner+=1;assert eg_open(owner,cap,1)==1;phase=nextid=0;q=[];history=[];x=h;row=[]
   for j in range(5):
    op=x%8;x//=8;out=Joint(777,888);expected=0
    if op in (0,1,7):
     fd=7+(op==1);r=ja_begin(owner+(op==7),0,fd,C.byref(out))
     if op!=7 and phase==0 and len(q)<cap and all(f!=fd for t,e,f in q):
      expected=1;high+=1;entry=(nextid,high,fd);q.append(entry);history.append(entry);nextid+=1;assert (out.ticket,out.epoch)==entry[:2]
     else:assert (out.ticket,out.epoch)==(777,888)
    elif op in (2,3):
     t,e,f=history[0] if history else (999,0,0);r=ja_fail_closed(owner,t,e+(op==3))
     if op==2 and (t,e,f) in q:expected=1;q.remove((t,e,f))
    else:
     target={4:2,5:0,6:3}[op];r=eg_transition(owner,target,C.byref(c));expected=int(phase!=3 or target==3)
     if expected:phase=target;assert c.count==0
    assert r==expected,(owner,op,r,expected)
    assert ja_snapshot(snap)==1 and list(snap)==[len(q),len(q),nextid,high]
    vals=[r,out.ticket,out.epoch,*snap];md.update(struct.pack('<7q',*vals));row.append([op,*vals]);steps+=1
   for t,e,f in q:assert ja_fail_closed(owner,t,e)==1
   assert eg_transition(owner,3,C.byref(c))==1 and eg_release(owner)==1
   corpus.write(json.dumps(row,separators=(',',':'))+'\n')
print('JOINT_NATIVE_PASS',owner,steps,md.hexdigest())
