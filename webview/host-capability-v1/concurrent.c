#include <stdint.h>
#include <stdatomic.h>
#include <stddef.h>
#define MAX 256u
#define LIMIT UINT64_C(9007199254740991)
enum { BAD=-1, BUSY=-2, DENIED=0, OK=1 };
typedef struct { uint64_t id; unsigned cap; } Entry;
typedef struct { uint64_t owner,next; unsigned phase,grants,capacity,size; Entry q[MAX]; } Gate;
typedef struct { uint64_t ids[MAX]; unsigned count; } Cancel;
static atomic_flag lock=ATOMIC_FLAG_INIT;
static Gate slots[2];
static uint64_t highwater;
static int take(void){return !atomic_flag_test_and_set_explicit(&lock,memory_order_acquire);}
static int done(int result){atomic_flag_clear_explicit(&lock,memory_order_release);return result;}
static Gate *lookup(unsigned slot,uint64_t owner){return slot<2 && owner && slots[slot].owner==owner ? &slots[slot] : NULL;}
/* Host-only. All operations try-lock; BUSY makes no change. Output belongs
 * exclusively to the caller. No host callbacks or allocation under lock. */
int cg_open(unsigned slot,uint64_t owner,unsigned capacity,unsigned grants){
 if(slot>=2 || !owner || !capacity || capacity>MAX || (grants&~31u))return BAD;
 if(!take())return BUSY;
 if(slots[slot].owner || owner<=highwater)return done(DENIED);
 Gate *g=&slots[slot];g->owner=owner;g->next=0;g->phase=0;g->grants=grants;g->capacity=capacity;g->size=0;highwater=owner;return done(OK);
}
int cg_issue(unsigned slot,uint64_t owner,unsigned cap,uint64_t *out){
 if(!out || cap>=5)return BAD;
 if(!take())return BUSY;
 Gate *g=lookup(slot,owner);
 if(!g || g->phase || !(g->grants&(1u<<cap)) || g->size==g->capacity || g->next>=LIMIT)return done(DENIED);
 uint64_t id=g->next++;g->q[g->size++]=(Entry){id,cap};*out=id;return done(OK);
}
int cg_finish(unsigned slot,uint64_t owner,uint64_t id){
 if(!take())return BUSY;
 Gate *g=lookup(slot,owner);if(!g || g->phase)return done(DENIED);
 for(unsigned i=0;i<g->size;i++)if(g->q[i].id==id){for(unsigned j=i+1;j<g->size;j++)g->q[j-1]=g->q[j];g->size--;return done(OK);}
 return done(DENIED);
}
static void cancel(Gate *g, unsigned cap,Cancel *out){
 unsigned w=0;out->count=0;
 for(unsigned i=0;i<g->size;i++)if(cap==5 || g->q[i].cap==cap)out->ids[out->count++]=g->q[i].id;else g->q[w++]=g->q[i];
 g->size=w;
}
int cg_transition(unsigned slot,uint64_t owner,unsigned target,Cancel *out){
 if(target>3 || !out)return BAD;
 if(!take())return BUSY;
 Gate *g=lookup(slot,owner);if(!g || (g->phase==3 && target!=3))return done(DENIED);
 g->phase=target;if(target)cancel(g,5,out);else out->count=0;return done(OK);
}
int cg_revoke(unsigned slot,uint64_t owner,unsigned cap,Cancel *out){
 if(cap>=5 || !out)return BAD;
 if(!take())return BUSY;
 Gate *g=lookup(slot,owner);if(!g)return done(DENIED);
 g->grants&=~(1u<<cap);cancel(g,cap,out);return done(OK);
}
/* The trusted supervisor calls only after external I/O/callback holders have
 * quiesced. This is NOT inferred from the logical cancellation count. */
int cg_release_quiesced(unsigned slot,uint64_t owner){
 if(!take())return BUSY;
 Gate *g=lookup(slot,owner);if(!g || g->phase!=3 || g->size)return done(DENIED);
 g->owner=0;return done(OK);
}
