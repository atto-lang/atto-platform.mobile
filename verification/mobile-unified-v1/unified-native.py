import ctypes as C,sys,hashlib,struct,json
U=C.c_uint64; I=C.c_int32; L=C.c_int64
class Receipt(C.Structure):_fields_=[('epoch',U),('owner',U),('ticket',U),('value',L)]
lib=C.CDLL(sys.argv[1]);md=hashlib.sha256()
for n,args in [('reserve',[U,U,I,C.POINTER(U)]),('request',[U]),('claim',[U,C.POINTER(I)]),('done',[U]),('terminal',[U,L]),('close_claim',[U,C.POINTER(I)]),('closed',[U]),('peek',[U,C.POINTER(Receipt)]),('apply',[U,U,U,L]),('ack',[U,U,U]),('forget',[U,U,U]),('count',[C.POINTER(U)])]:
 f=getattr(lib,'ur_'+n);f.argtypes=args;f.restype=I;globals()[n]=f
# 12 operations: includes foreign ACK and conflicting application.
chain=[0,1,2,3,4,5,6,7,8,9]; count_expected=0; steps=0; histories=0
rng=123456789
with open(sys.argv[2],'w') as corpus:
 def run(ops):
  global count_expected,steps,histories
  h=histories;out=U();assert reserve(1,h,7,C.byref(out))==1;e=out.value;assert e==h+1
  q=[False]*10; live=True; row=[]
  def op(k):
   global count_expected,steps
   nonlocal live
   r=0;exp=0;fd=I(-1);rec=Receipt()
   if k==0:
    r=request(e)
    if live and not q[3]:exp=2 if q[0] else 1;q[0]=True
   elif k==1:
    r=claim(e,C.byref(fd))
    if live and q[0] and not q[1] and not q[3]:exp=1;q[1]=True
   elif k==2:
    r=done(e)
    if live and q[1]:exp=2 if q[2] else 1;q[2]=True
   elif k==3:
    r=terminal(e,42)
    if live:exp=2 if q[3] else 1;q[3]=True
   elif k==4:
    r=close_claim(e,C.byref(fd))
    if live and q[3] and not q[4] and (not q[1] or q[2]):exp=1;q[4]=True
   elif k==5:
    r=closed(e)
    if live and q[4]:exp=2 if q[5] else 1;q[5]=True
   elif k==6:
    r=peek(e,C.byref(rec));exp=int(live and q[5] and not q[8])
   elif k==7:
    r=apply(e,1,h,42)
    if live and q[5]:exp=2 if q[7] else 1;count_expected+=int(not q[7]);q[7]=True
   elif k==8:
    r=ack(e,1,h)
    if live and q[7]:exp=2 if q[8] else 1;q[8]=True
   elif k==9:
    r=forget(e,1,h)
    if live and q[8]:exp=1;live=False
   elif k==10:r=ack(e,2,h)
   else:r=apply(e,1,h,43)
   assert r==exp,(h,k,r,exp,q)
   if k in (1,4) and r==1:assert fd.value==7
   if k==6 and r==1:assert (rec.epoch,rec.owner,rec.ticket,rec.value)==(e,1,h,42)
   assert count(C.byref(out))==1 and out.value==count_expected
   md.update(struct.pack('<qq',r,out.value));row.append([k,r,out.value]);steps+=1
  for k in ops:op(k)
  # Cleanup is part of transcript; no reinitialization shortcut.
  for k in [2,3,4,5,7,8,9]:op(k)
  assert not live
  corpus.write(json.dumps(row,separators=(',',':'))+'\n');histories+=1
 for pre in range(11):
  for x in range(12**3):run(chain[:pre]+[x%12,(x//12)%12,x//144])
 for i in range(10000):
  ops=[]
  for j in range(16):rng=(1664525*rng+1013904223)&0xffffffff;ops.append((rng>>16)%12)
  run(chain[:i%11]+ops)
print('UNIFIED_NATIVE_PASS',histories,steps,md.hexdigest())
