import ctypes as C,sqlite3,sys,tempfile,pathlib
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t)/'f.db';db=sqlite3.connect(p);db.execute('CREATE TABLE fence(id INTEGER PRIMARY KEY,domain BLOB,generation INTEGER,seq INTEGER,value INTEGER,last INTEGER)');db.execute('INSERT INTO fence VALUES(1,?,2,0,0,0)',(bytes([7])*16,));db.commit();db.close()
 f=C.CDLL(sys.argv[1]).ef_call;L=C.c_int64;f.argtypes=[C.c_char_p,C.c_char_p,L,C.c_int,L,L,C.POINTER(L)];f.restype=C.c_int
 def call(g,op,s,d):
  out=L(123456789);return f(str(p).encode(),bytes([7])*16,g,op,s,d,C.byref(out)),out.value
 assert call(1,1,1,7)==(0,123456789),'stale generation must not mutate'
 assert call(2,1,1,7)==(1,7)
 assert call(2,1,1,7)==(2,7),'duplicate must not repeat effect'
 assert call(2,1,3,7)==(0,123456789),'sequence gap must not mutate'
 print('EFFECT_MUTATION_BASELINE_PASS')
