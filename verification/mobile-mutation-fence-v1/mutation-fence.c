/* Host-only ABI: build with hidden visibility, export only mf_bind/mf_call.
 * Incarnation never changes within an instance. Caller input/output is exclusive.
 * Legacy gate symbols are internal; no raw mutation endpoint may be exposed. */
#include "joint.c"
#include "incarnation.h"
#define API __attribute__((visibility("default")))
static Incarnation scope;
static unsigned bound;
enum { FOREIGN=-3, UNBOUND=-4 };
enum { OPEN, BEGIN, STARTED, FAIL_CLOSED, REQUEST, CLAIM, DONE, TERMINAL,
       CLOSE_CLAIM, CLOSED, APPLY, ACK, FORGET, TAKE, TRANSITION, REVOKE,
       RELEASE, QUERY, SNAPSHOT, PEEK };
typedef struct { uint64_t a,b,c,d; int64_t value; } Args;
typedef struct { uint64_t words[260]; } Result;
API int mf_bind(const Incarnation *x){
 if(!x||!x->generation||x->generation>INC_MAX)return BAD;
 unsigned bits=0;for(unsigned i=0;i<16;i++)bits|=x->domain[i];if(!bits)return BAD;
 if(!enter())return BUSY;
 if(bound||high)return leave(DENIED);
 for(unsigned i=0;i<16;i++)scope.domain[i]=x->domain[i];
 scope.generation=x->generation;bound=1;return leave(OK);
}
static int guard(const Incarnation *x){
 if(!x||!x->generation||x->generation>INC_MAX)return BAD;
 if(!enter())return BUSY;
 if(!bound)return leave(UNBOUND);
 if(x->generation!=scope.generation)return leave(FOREIGN);
 for(unsigned i=0;i<16;i++)if(x->domain[i]!=scope.domain[i])return leave(FOREIGN);
 return leave(OK);
}
/* Guard linearizes at immutable binding. Subsequent gate operations retain their
 * existing linearization points. No external effect is executed in this ABI. */
API int mf_call(const Incarnation *x,unsigned op,const Args *in,Result *out){
 int r=guard(x);if(r!=OK)return r;
 if(!in||!out)return BAD;
 const Args *a=in;Joint j;Cancel c;UReceipt receipt;int32_t fd;int64_t value;uint64_t snap[4];
 switch(op){
 case OPEN: if(a->b>256||a->c>31)return BAD;return eg_open(a->a,(uint32_t)a->b,(uint32_t)a->c);
 case BEGIN: if(a->b>=5||a->c>INT32_MAX)return BAD;r=ja_begin(a->a,(uint32_t)a->b,(int32_t)a->c,&j);if(r==OK){out->words[0]=j.ticket;out->words[1]=j.epoch;}return r;
 case STARTED: return eg_launch_result(a->a,a->b,1); /* no unpaired failed-start route */
 case FAIL_CLOSED: return ja_fail_closed(a->a,a->b,a->c);
 case REQUEST: return ur_request(a->a);
 case CLAIM: r=ur_claim(a->a,&fd);if(r==OK)out->words[0]=(uint64_t)fd;return r;
 case DONE: return ur_done(a->a);
 case TERMINAL: return ur_terminal(a->a,a->value);
 case CLOSE_CLAIM: r=ur_close_claim(a->a,&fd);if(r==OK)out->words[0]=(uint64_t)fd;return r;
 case CLOSED: return ur_closed(a->a);
 case APPLY: return ur_apply(a->a,a->b,a->c,a->value);
 case ACK: return ur_ack(a->a,a->b,a->c);
 case FORGET: return ur_forget(a->a,a->b,a->c);
 case TAKE: r=eg_take(a->a,a->b,&value);if(r==OK)out->words[0]=(uint64_t)value;return r;
 case TRANSITION: case REVOKE:
  if(a->b>(op==TRANSITION?3u:4u))return BAD;
  r=op==TRANSITION?eg_transition(a->a,(uint32_t)a->b,&c):eg_revoke(a->a,(uint32_t)a->b,&c);
  if(r==OK){out->words[0]=c.count;for(unsigned i=0;i<c.count;i++)out->words[i+1]=c.ids[i];}return r;
 case RELEASE: return eg_release(a->a);
 case QUERY:
  if(!a->a)return BAD;if(!enter())return BUSY;
  if(a->a>high)return leave(0);
  {URecord *p=find(a->a);return leave(!p?3:p->acked?2:1);}
 case SNAPSHOT: r=ja_snapshot(snap);if(r==OK)for(unsigned i=0;i<4;i++)out->words[i]=snap[i];return r;
 case PEEK: r=ur_peek(a->a,&receipt);if(r==OK){out->words[0]=receipt.epoch;out->words[1]=receipt.owner;out->words[2]=receipt.ticket;out->words[3]=(uint64_t)receipt.value;}return r;
 default:return BAD;
 }
}
