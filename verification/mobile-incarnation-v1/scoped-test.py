import ctypes as C,sys,subprocess,sqlite3,tempfile,hashlib,struct
class Inc(C.Structure):_fields_=[('domain',C.c_ubyte*16),('generation',C.c_uint64)]
U=C.c_uint64;I=C.c_int32;L=C.c_int64; lib=C.CDLL(sys.argv[1]); md=hashlib.sha256()
for n,a in [('inc_bind',[C.POINTER(Inc)]),('inc_query',[C.POINTER(Inc),U]),('ur_reserve',[U,U,I,C.POINTER(U)]),('ur_terminal',[U,L]),('ur_close_claim',[U,C.POINTER(I)]),('ur_closed',[U]),('ur_apply',[U,U,U,L]),('ur_ack',[U,U,U]),('ur_forget',[U,U,U])]:
 f=getattr(lib,n);f.restype=I;f.argtypes=a;globals()[n]=f
x=Inc((C.c_ubyte*16)(*([7]*16)),12);assert inc_bind(C.byref(x))==1;assert inc_bind(C.byref(x))==0
# Enumerate every order of three independent live/acked/removed states; include invalid incarnation variants.
steps=0
for h in range(4096):
 out=U();assert ur_reserve(1,h,7,C.byref(out))==1;e=out.value;state=1
 for j in range(8):
  # valid, wrong generation, wrong domain, future and zero epoch; deterministic state transitions
  op=(h>>(j%6)*2)&3
  if op==0 and state==1:
   fd=I();assert ur_terminal(e,42)==1 and ur_close_claim(e,C.byref(fd))==1 and ur_closed(e)==1 and ur_apply(e,1,h,42)==1 and ur_ack(e,1,h)==1;state=2
  if op==1 and state==2:assert ur_forget(e,1,h)==1;state=3
  for d,g,ep,expected in [(7,12,e,state),(7,11,e,-3),(8,12,e,-3),(7,12,e+1,0),(7,12,0,-1)]:
   q=Inc((C.c_ubyte*16)(*([d]*16)),g);r=inc_query(C.byref(q),ep);assert r==expected;md.update(struct.pack('<q',r));steps+=1
 if state==1:
  fd=I();assert ur_terminal(e,42)==1 and ur_close_claim(e,C.byref(fd))==1 and ur_closed(e)==1 and ur_apply(e,1,h,42)==1 and ur_ack(e,1,h)==1;state=2
 if state==2:assert ur_forget(e,1,h)==1
print('SCOPED_NATIVE_PASS',4096,steps,md.hexdigest())
with tempfile.TemporaryDirectory() as tmp:
 p=tmp+'/db';c=sqlite3.connect(p);c.execute('CREATE TABLE incarnation(id INTEGER PRIMARY KEY,domain BLOB,high INTEGER)');c.execute('INSERT INTO incarnation VALUES(1,?,0)',(bytes([7])*16,));c.commit();c.close();prev=0
 for i in range(128):
  a=subprocess.run([sys.argv[2],p,str(prev)],capture_output=True,text=True,check=True);prev=int(a.stdout);assert prev==i+1
 print('SCOPED_RESTART_PASS 128 fresh processes; epoch 1 reused under distinct generations')
