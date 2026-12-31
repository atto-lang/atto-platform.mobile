import ctypes as C, sys, hashlib, struct
U=C.c_uint64; I=C.c_int32; L=C.c_int64
class Receipt(C.Structure): _fields_=[('epoch',U),('owner',U),('ticket',U),('value',L)]
lib=C.CDLL(sys.argv[1]); md=hashlib.sha256()
for n, args in [('reserve',[U,U,I,C.POINTER(U)]),('closed',[U,L]),('peek',[U,C.POINTER(Receipt)]),('ack',[U,U,U])]:
    f=getattr(lib,'ro_'+n); f.restype=I; f.argtypes=args; globals()[n]=f
def emit(v): md.update(struct.pack('<q',v))
steps=0
for h in range(6**6):
    out=U(); assert reserve(1,h,7,C.byref(out))==1; e=out.value; state=1; value=0; x=h
    for j in range(6):
        op=x%6; x//=6; expected=0; rec=Receipt()
        if op in (0,1):
            val=42 if op==0 else -7; r=closed(e,val)
            if state==1:state=2;value=val;expected=1
        elif op==2:
            r=peek(e,C.byref(rec))
            if state==2:expected=1;assert (rec.epoch,rec.owner,rec.ticket,rec.value)==(e,1,h,value)
        elif op==3:
            r=ack(e,1,h)
            if state==2:state=0;expected=1
        elif op==4:r=ack(e,2,h)
        else:r=ack(e,1,h+1)
        assert r==expected;emit(r)
        if op==2 and r==1:
            for v in (rec.epoch,rec.owner,rec.ticket,rec.value):emit(v)
        steps+=1
    if state==1:assert closed(e,0)==1
    if state:assert ack(e,1,h)==1
print('RECEIPT_NATIVE_ORACLE_PASS',6**6,steps,md.hexdigest())
