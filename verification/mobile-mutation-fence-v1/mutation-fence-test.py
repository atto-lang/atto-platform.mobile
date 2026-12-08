import ctypes as C,sys,hashlib,struct,json
U=C.c_uint64; L=C.c_int64; I=C.c_int
class Inc(C.Structure):_fields_=[('domain',C.c_ubyte*16),('generation',U)]
class Args(C.Structure):_fields_=[('a',U),('b',U),('c',U),('d',U),('value',L)]
class Result(C.Structure):_fields_=[('words',U*260)]
def identity(d,g):return Inc((C.c_ubyte*16)(*([d]*16)),g)
lib=C.CDLL(sys.argv[1]);lib.mf_bind.argtypes=[C.POINTER(Inc)];lib.mf_bind.restype=I;lib.mf_call.argtypes=[C.POINTER(Inc),C.c_uint,C.POINTER(Args),C.POINTER(Result)];lib.mf_call.restype=I
for raw in ('eg_open','ur_reserve','ja_begin','eg_abandon','ur_apply','eg_launch_result'):
 assert not hasattr(lib,raw),raw
n=int(sys.argv[3]) if len(sys.argv)>3 else 1024;g=int(sys.argv[4]) if len(sys.argv)>4 else 12
current=identity(7,g);old=identity(7,g+1 if g==1 else g-1);foreign=identity(8,g);md=hashlib.sha256();steps=0
sentinel=0x5555555555555555
with open(sys.argv[2],'w') as corpus:
 def call(scope,op,args,rc,words=()):
  global steps
  a=Args(*args);out=Result((U*260)(*([sentinel]*260)))
  result=lib.mf_call(C.byref(scope),op,C.byref(a),C.byref(out));assert result==rc,(op,args,result,rc)
  assert list(out.words)==list(words)+[sentinel]*(260-len(words)),(op,args,list(out.words)[:8],words)
  md.update(struct.pack('<q',result));md.update(struct.pack('<260Q',*out.words));steps+=1
  corpus.write(json.dumps([int(scope.domain[0]),scope.generation,op,list(args),rc,list(words)],separators=(',',':'))+'\n')
 def command(op,args,rc,words=()):
  padded=tuple(args)+(0,)*(5-len(args));call(old,op,padded,-3);call(foreign,op,padded,-3);call(current,op,padded,rc,words)
 call(current,0,(1,1,1,0,0),-4);assert lib.mf_bind(C.byref(current))==1;assert lib.mf_bind(C.byref(old))==0
 for o in range(1,n+1):
  e=o
  command(0,(o,1,1),1);command(1,(o,0,7),1,(0,e));command(17,(e,),1);command(18,(),1,(1,1,1,e))
  if o%4==0:
   command(14,(o,3),1,(0,));command(3,(o,0,e),1);command(17,(e,),3);command(16,(o,),1)
  else:
   command(2,(o,0),1)
   if o%4==1:
    command(15,(o,0),1,(1,0));command(4,(e,),1);command(5,(e,),1,(7,));command(7,(e,0,0,0,42),1);command(8,(e,),0);command(6,(e,),1)
   else:command(7,(e,0,0,0,42),1)
   command(8,(e,),1,(7,));command(9,(e,),1);command(19,(e,),1,(e,o,0,42));command(10,(e,o,0,0,42),1);command(10,(e,o,0,0,42),2)
   if o%4!=1:command(13,(o,0),1,(42,))
   command(11,(e,o,0),1);command(11,(e,o,0),2);command(17,(e,),2);command(12,(e,o,0),1);command(17,(e,),3);command(14,(o,3),1,(0,));command(16,(o,),1)
  command(18,(),1,(0,0,1,e));command(17,(e+1,),0)
print('MUTATION_FENCE_NATIVE_PASS',n,steps,md.hexdigest())
