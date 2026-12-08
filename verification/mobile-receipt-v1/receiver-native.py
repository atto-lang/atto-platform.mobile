import ctypes as C,sys,hashlib,struct
U=C.c_uint64; L=C.c_int64; I=C.c_int
lib=C.CDLL(sys.argv[1]); md=hashlib.sha256()
for n,args in [('reserve',[U,U,U]),('apply',[U,U,U,L]),('forget',[U,U,U]),('count',[C.POINTER(U)])]:
 f=getattr(lib,'rx_'+n);f.restype=I;f.argtypes=args;globals()[n]=f
def emit(v):md.update(struct.pack('<q',v))
expected_count=steps=0;out=U()
for h in range(6**6):
 e=h+1;assert reserve(e,1,h)==1;state=1;value=0;x=h
 for j in range(6):
  op=x%6; x//=6;expected=0
  if op<2:
   val=42 if op==0 else -7;r=apply(e,1,h,val)
   if state==1:state=2;value=val;expected_count+=1;expected=1
   elif state==2 and val==value:expected=2
  elif op==2:
   r=forget(e,1,h)
   if state==2:state=0;expected=1
  elif op==3:r=apply(e,2,h,42)
  elif op==4:r=forget(e,1,h+1)
  else:r=reserve(e,1,h)
  assert r==expected;emit(r);assert count(C.byref(out))==1 and out.value==expected_count;emit(out.value);steps+=1
 if state==1:assert apply(e,1,h,0)==1;expected_count+=1;state=2
 if state==2:assert forget(e,1,h)==1
print('RECEIVER_NATIVE_PASS',6**6,steps,md.hexdigest())
