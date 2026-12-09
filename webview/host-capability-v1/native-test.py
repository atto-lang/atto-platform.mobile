import ctypes as C, itertools, sys
lib=C.CDLL(sys.argv[1]); U=C.c_uint32; Q=C.c_uint64; I=C.c_int
for name,ret,args in [('init',I,[U,Q,U,U]),('issue',Q,[U,U]),('finish',I,[U,Q,Q]),('transition',I,[U,U]),('revoke',I,[U,U]),('cancelled',Q,[U,U]),('pending',U,[U]),('next',Q,[U]),('phase',U,[U]),('grants',U,[U])]:
    f=getattr(lib,'gate_'+name); f.restype=ret; f.argtypes=args
    globals()[name]=f
NONE=(1<<64)-1
owner=0; steps=0
for capacity in (1,2,3):
    for trace in itertools.product(range(8),repeat=5):
        owner+=1; assert init(0,owner,capacity,5)==1
        p=0; g=5; n=0; queue=[]; history=[]
        for e in trace:
            if e<2:
                cap=e*2; expected=NONE
                if p==0 and g&(1<<cap) and len(queue)<capacity:
                    expected=n;queue.append((n,cap));history.append(n);n+=1
                assert issue(0,cap)==expected
            elif e==2:
                ticket=history[0] if history else NONE
                expected=any(t==ticket for t,c in queue)
                assert finish(0,owner,ticket)==expected
                if expected:queue=[(t,c) for t,c in queue if t!=ticket]
            elif e==3:
                g&=~4; ids=[t for t,c in queue if c==2];old=len(queue);queue=[(t,c) for t,c in queue if c!=2]
                assert revoke(0,2)==old-len(queue)
                assert [cancelled(0,i) for i in range(len(ids))]==ids and cancelled(0,len(ids))==NONE
            else:
                target=e-4
                if p==3 and target!=3:assert transition(0,target)==-1
                else:
                    p=target; expected=len(queue) if p else 0
                    assert transition(0,p)==expected
                    if p:
                        assert [cancelled(0,i) for i in range(expected)]==[t for t,c in queue]
                        queue=[]
                    assert cancelled(0,expected)==NONE
            assert (phase(0),grants(0),pending(0),globals()['next'](0))==(p,g,len(queue),n)
            assert issue(0,3)==NONE
            steps+=1
assert init(0,owner+1,1,1)==1 and init(1,owner+2,1,1)==1
assert issue(0,0)==0 and issue(1,0)==0
assert finish(0,owner+2,0)==0 and finish(0,owner+1,0)==1 and finish(0,owner+1,0)==0
assert init(0,owner+3,1,1)==1 and issue(0,0)==0 and finish(0,owner+1,0)==0
assert init(1,owner+1,1,1)==0
assert init(1,owner+3,1,1)==0
assert init(0,owner+4,1,1)==1 and init(1,owner+3,1,1)==0
print('MOBILE_NATIVE_GATE_PASS',owner,steps)
