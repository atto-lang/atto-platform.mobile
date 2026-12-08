import ctypes as C, sqlite3, tempfile, pathlib, subprocess, sys, random, hashlib, struct, concurrent.futures as cf
B=9007199254740991; SENT=123456789; D=bytes([7])*16; L=C.c_int64
lib=C.CDLL(sys.argv[1]); f=lib.ef_call; f.argtypes=[C.c_char_p,C.c_char_p,L,C.c_int,L,L,C.POINTER(L)];f.restype=C.c_int
exe=sys.argv[2]
def setup(p):
 with sqlite3.connect(p) as c:
  c.execute('CREATE TABLE fence(id INTEGER PRIMARY KEY CHECK(id=1),domain BLOB NOT NULL,generation INTEGER NOT NULL,seq INTEGER NOT NULL,value INTEGER NOT NULL,last INTEGER NOT NULL)')
  c.execute('INSERT INTO fence VALUES(1,?,0,0,0,0)',(D,))
def state(p):
 with sqlite3.connect(p) as c:return c.execute('SELECT generation,seq,value,last FROM fence').fetchone()
def call(p,g,op,s=0,d=0,domain=D):
 out=L(SENT);r=f(str(p).encode(),domain,g,op,s,d,C.byref(out));return r,out.value
def cli(p,g,op,s=0,d=0,fault=0):return subprocess.run([exe,str(p),'7',str(g),str(op),str(s),str(d),str(fault)],capture_output=True,text=True)
def model(st,g,op,s,d,domain):
 old,n,v,last=st
 if g<=0 or op not in (0,1) or s<0 or not -B<=d<=B or (op==0 and (s or d)) or (op==1 and not s) or not any(domain):return (-1,SENT),st
 if domain!=D:return (0,SENT),st
 if op==0:
  if g<old:return (0,SENT),st
  if g==old:return (2,v),st
  return (1,v),(g,0,v,0)
 if g!=old:return (0,SENT),st
 if s==n and d==last:return (2,v),st
 if s!=n+1 or not -B<=v+d<=B:return (0,SENT),st
 return (1,v+d),(g,s,v+d,d)
# Independent Python SQLite implementation, transaction held across validation and update.
def pycall(p,g,op,s,d,domain):
 c=sqlite3.connect(p,isolation_level=None,timeout=10)
 try:
  c.execute('PRAGMA synchronous=FULL');c.execute('BEGIN IMMEDIATE');row=c.execute('SELECT domain,generation,seq,value,last FROM fence').fetchone();assert row[0]==D
  result,post=model(row[1:],g,op,s,d,domain)
  if result[0]==1:c.execute('UPDATE fence SET generation=?,seq=?,value=?,last=? WHERE id=1',post)
  c.execute('COMMIT');return result
 finally:c.close()
with tempfile.TemporaryDirectory() as t:
 a=pathlib.Path(t)/'native.db';b=pathlib.Path(t)/'python.db';assert call(a,1,0)==(-1,SENT) and not a.exists();setup(a);setup(b);st=(0,0,0,0);rng=random.Random(916);md=hashlib.sha256()
 for i in range(4096):
  old,n,v,last=st;g=max(1,old+rng.choice([-1,0,0,1,2]));op=rng.randrange(2);s=0 if op==0 else max(1,n+rng.choice([-1,0,1,1,2]));d=0 if op==0 else rng.choice([last,-7,0,42,B,-B]);domain=rng.choice([D,D,D,bytes([8])*16,bytes(16)])
  expected,post=model(st,g,op,s,d,domain);assert call(a,g,op,s,d,domain)==expected;assert pycall(b,g,op,s,d,domain)==expected;assert state(a)==state(b)==post;st=post;md.update(struct.pack('<6q',*expected,*st))
 print('EFFECT_FENCE_PARITY_PASS 4096',md.hexdigest())
 p=pathlib.Path(t)/'crash.db';setup(p)
 for g in range(1,65):
  prior=state(p);assert cli(p,g,0,fault=1).returncode==71 and state(p)==prior
  assert cli(p,g,0,fault=2).returncode==72 and state(p)==(g,0,prior[2],0)
  assert call(p,g,0)==(2,prior[2]);assert cli(p,g,1,1,7,fault=1).returncode==71 and state(p)==(g,0,prior[2],0)
  assert cli(p,g,1,1,7,fault=2).returncode==72 and state(p)==(g,1,prior[2]+7,7)
  assert call(p,g,1,1,7)==(2,prior[2]+7);assert call(p,g,1,1,8)==(0,SENT);assert call(p,g-1,1,2,7)[0]<=0
 print('EFFECT_CRASH_PASS 256 injected exits, 128 successful replay recoveries')
 # Actual competing subprocesses: old effect vs takeover. Either legal serialization only.
 with cf.ThreadPoolExecutor(max_workers=2) as pool:
  for g in range(65,193):
   assert call(p,g,0)[0] in (1,2);v=state(p)[2];x=pool.submit(cli,p,g,1,1,3);y=pool.submit(cli,p,g+1,0);r=tuple(map(int,x.result().stdout.split()));q=tuple(map(int,y.result().stdout.split()));assert q[0]==1 and r[0] in (0,1);assert state(p)==(g+1,0,v+3*(r[0]==1),0);assert call(p,g,1,1,3)==(0,SENT)
 print('EFFECT_TAKEOVER_RACE_PASS 128')
 # Same-generation duplicate races: only one commit, both callers see same result.
 with cf.ThreadPoolExecutor(max_workers=2) as pool:
  for g in range(194,258):
   assert call(p,g,0)[0]==1;v=state(p)[2]
   x=pool.submit(cli,p,g,1,1,5);y=pool.submit(cli,p,g,1,1,5)
   results=[tuple(map(int,z.result().stdout.split())) for z in (x,y)]
   assert sorted(r[0] for r in results)==[1,2] and all(r[1]==v+5 for r in results)
   assert state(p)==(g,1,v+5,5)
 print('EFFECT_DUPLICATE_RACE_PASS 64')
 # Counter bounds and sequence exhaustion, conflicting replay, wrong namespace.
 p=pathlib.Path(t)/'edges.db';setup(p);assert call(p,1,0)==(1,0)
 assert call(p,1,1,1,B)==(1,B);assert call(p,1,1,2,1)==(0,SENT)
 assert call(p,1,1,2,-B)==(1,0);assert call(p,1,1,1,B)==(0,SENT)
 assert call(p,2,0,domain=bytes([8])*16)==(0,SENT)
 with sqlite3.connect(p) as c:c.execute('UPDATE fence SET seq=?,last=0',(2**63-1,))
 assert call(p,1,1,2**63-1,0)==(2,0);assert call(p,1,1,2**63-1,1)==(0,SENT)
 assert call(p,2**63-1,0)==(1,0);assert call(p,1,0)==(0,SENT)
 assert call(p,2**63-1,1,1,-B)==(1,-B);assert call(p,2**63-1,1,2,-1)==(0,SENT)
 print('EFFECT_EDGE_PASS bounds, exhaustion, conflicting replay and domain')
