import subprocess,sqlite3,tempfile,sys,pathlib
alloc,lib=sys.argv[1:3]
with tempfile.TemporaryDirectory() as temp:
 p=pathlib.Path(temp)/'inc.db'
 with sqlite3.connect(p) as c:
  c.execute('CREATE TABLE incarnation(id INTEGER PRIMARY KEY, domain BLOB, high INTEGER)')
  c.execute('INSERT INTO incarnation VALUES(1,?,0)',(bytes([7])*16,))
 for expected in range(1,33):
  g=int(subprocess.check_output([alloc,str(p),'7','0'],text=True));assert g==expected
  # A new native process has a fresh registry and reuses epoch 1. The preceding
  # incarnation is replayed (future incarnation on the first iteration).
  subprocess.run([sys.executable,'mutation-fence-test.py',lib,str(pathlib.Path(temp)/'corpus'), '4',str(g)],check=True,stdout=subprocess.DEVNULL)
 print('MUTATION_FENCE_RESTART_PASS 32 fresh processes with durable generations')
