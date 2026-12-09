#include <stdint.h>
#include <stdatomic.h>
#define UMAX 256u
#define ULIMIT INT64_C(9007199254740991)
enum { U_BAD=-1,U_BUSY=-2,U_DENIED=0,U_OK=1,U_DUP=2 };
/* One reservation owns dispatch, receipt and receiver capacity until forget. */
typedef struct {uint64_t epoch,owner,ticket;int64_t value;} UReceipt;
typedef struct {UReceipt r;int32_t fd;unsigned requested,claimed,done,terminal,closing,closed,applied,acked;} URecord;
static URecord records[UMAX];static uint64_t high,effects;static atomic_flag lock=ATOMIC_FLAG_INIT;
static int enter(void){return !atomic_flag_test_and_set_explicit(&lock,memory_order_acquire);}
static int leave(int v){atomic_flag_clear_explicit(&lock,memory_order_release);return v;}
static URecord *find(uint64_t e){if(e)for(unsigned i=0;i<UMAX;i++)if(records[i].r.epoch==e)return &records[i];return 0;}
int ur_reserve(uint64_t owner,uint64_t ticket,int32_t fd,uint64_t*out){
 if(!owner||fd<0||!out)return U_BAD;if(!enter())return U_BUSY;
 URecord *p=0;for(unsigned i=0;i<UMAX;i++){URecord*q=&records[i];if(!q->r.epoch){if(!p)p=q;}else if((!q->closed&&q->fd==fd)||(q->r.owner==owner&&q->r.ticket==ticket))return leave(U_DENIED);}
 if(!p||high==UINT64_MAX)return leave(U_DENIED);
 p->r.epoch=++high;p->r.owner=owner;p->r.ticket=ticket;p->r.value=0;p->fd=fd;p->requested=p->claimed=p->done=p->terminal=p->closing=p->closed=p->applied=p->acked=0;*out=high;return leave(U_OK);
}
int ur_request(uint64_t e){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||p->terminal)return leave(U_DENIED);if(p->requested)return leave(U_DUP);p->requested=1;return leave(U_OK);}
int ur_claim(uint64_t e,int32_t*out){if(!out)return U_BAD;if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->requested||p->claimed||p->terminal)return leave(U_DENIED);p->claimed=1;*out=p->fd;return leave(U_OK);}
int ur_done(uint64_t e){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->claimed)return leave(U_DENIED);if(p->done)return leave(U_DUP);p->done=1;return leave(U_OK);}
int ur_terminal(uint64_t e,int64_t value){if(value>ULIMIT||value< -ULIMIT)return U_BAD;if(!enter())return U_BUSY;URecord*p=find(e);if(!p)return leave(U_DENIED);if(p->terminal)return leave(p->r.value==value?U_DUP:U_DENIED);p->terminal=1;p->r.value=value;return leave(U_OK);}
int ur_close_claim(uint64_t e,int32_t*out){if(!out)return U_BAD;if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->terminal||p->closing||(p->claimed&&!p->done))return leave(U_DENIED);p->closing=1;*out=p->fd;return leave(U_OK);}
/* Trusted caller has completed physical close, never retries close itself. */
int ur_closed(uint64_t e){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->closing)return leave(U_DENIED);if(p->closed)return leave(U_DUP);p->closed=1;return leave(U_OK);}
int ur_peek(uint64_t e,UReceipt*out){if(!out)return U_BAD;if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->closed||p->acked)return leave(U_DENIED);*out=p->r;return leave(U_OK);}
#ifndef UR_EFFECT
#define UR_EFFECT(o,t,v) U_OK
#endif
int ur_apply(uint64_t e,uint64_t o,uint64_t t,int64_t v){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->closed||p->r.owner!=o||p->r.ticket!=t||p->r.value!=v)return leave(U_DENIED);if(p->applied)return leave(U_DUP);int status=UR_EFFECT(o,t,v);if(status!=U_OK)return leave(status);p->applied=1;effects++;return leave(U_OK);}
/* ACK response can be lost: keep identity until supervisor confirms receipt. */
int ur_ack(uint64_t e,uint64_t o,uint64_t t){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->applied||p->r.owner!=o||p->r.ticket!=t)return leave(U_DENIED);if(p->acked)return leave(U_DUP);p->acked=1;return leave(U_OK);}
int ur_forget(uint64_t e,uint64_t o,uint64_t t){if(!enter())return U_BUSY;URecord*p=find(e);if(!p||!p->acked||p->r.owner!=o||p->r.ticket!=t)return leave(U_DENIED);p->r.epoch=0;return leave(U_OK);}
int ur_count(uint64_t*out){if(!out)return U_BAD;if(!enter())return U_BUSY;*out=effects;return leave(U_OK);}
