import concurrent.futures as cf, os, sqlite3, subprocess, sys, tempfile
from pathlib import Path
exe=sys.argv[1]; domain=bytes([7])*16
DDL='CREATE TABLE incarnation(id INTEGER PRIMARY KEY CHECK(id=1), domain BLOB NOT NULL CHECK(length(domain)=16), high INTEGER NOT NULL CHECK(typeof(high)=\'integer\' AND high>=0))'
def setup(p,high=0):
 with sqlite3.connect(p) as c:
  c.execute(DDL);c.execute('INSERT INTO incarnation VALUES(1,?,?)',(domain,high))
def native(p,mode=0,d=7):return subprocess.run([exe,str(p),str(d),str(mode)],capture_output=True,text=True,check=False)
def pyalloc(p):
 c=sqlite3.connect(f'file:{p}?mode=rw',uri=True,timeout=10,isolation_level=None)
 try:
  c.execute('PRAGMA synchronous=FULL');c.execute('BEGIN IMMEDIATE')
  d,h=c.execute('SELECT domain,high FROM incarnation WHERE id=1').fetchone();assert d==domain and 0<=h<2**63-1
  assert c.execute('UPDATE incarnation SET high=? WHERE id=1 AND high=?',(h+1,h)).rowcount==1
  c.execute('COMMIT');return h+1
 finally:c.close()
def high(p):
 with sqlite3.connect(p) as c:return c.execute('SELECT high FROM incarnation').fetchone()[0]
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'store.db';assert native(p).returncode==1 and not p.exists();setup(p)
 assert native(p,d=8).returncode==1 and high(p)==0
 for i in range(64):
  before=high(p);assert native(p,1).returncode==71 and high(p)==before
  assert native(p,2).returncode==72 and high(p)==before+1
  a=native(p);assert a.returncode==0 and int(a.stdout)==before+2
  assert pyalloc(p)==before+3
 print('CRASH_WINDOW_PASS 128 injected exits; 64 C and 64 Python successful recovery allocations')
 start=high(p)
 def run(i):
  if i%2:return pyalloc(p)
  a=native(p);assert a.returncode==0,a.stderr;return int(a.stdout)
 with cf.ThreadPoolExecutor(max_workers=8) as pool: vals=list(pool.map(run,range(256)))
 assert sorted(vals)==list(range(start+1,start+257)) and high(p)==start+256
 print('CONCURRENT_ALLOC_PASS 256 allocations 128 native subprocesses 128 Python transactions')
 with sqlite3.connect(p) as c:c.execute('UPDATE incarnation SET high=?',(2**63-2,))
 a=native(p);assert a.returncode==0 and int(a.stdout)==2**63-1
 assert native(p).returncode==1 and high(p)==2**63-1
 print('EXHAUSTION_DOMAIN_MISSING_STORE_PASS')
