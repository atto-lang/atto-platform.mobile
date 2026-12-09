/* Reference adapter: compile as one translation unit; do not link early.c/unified.c separately.
 * Host-only. All resource-backed launches must enter through ja_begin, not eg_issue/ur_reserve.
 * Global lock order: unified registry, then actor. ur_apply uses same order via eg_settle. */
#define high actor_high
#define lock actor_lock
#define enter actor_enter
#define leave actor_leave
#define find actor_find
#include "../mobile-early-v1/early.c"
#undef high
#undef lock
#undef enter
#undef leave
#undef find
#define UR_EFFECT(o,t,v) eg_settle(o,t,v)
#include "../mobile-unified-v1/unified.c"
typedef struct {uint64_t ticket,epoch;} Joint;
static int joint_leave(int r){actor_leave(r);return leave(r);}
/* Reserve and claim launch atomically. On failure caller keeps fd ownership, outputs unchanged. */
int ja_begin(uint64_t o,uint32_t cap,int32_t fd,Joint *out){
 if(!out||cap>=5||fd<0||!o)return BAD;
 if(!enter())return BUSY;
 if(!actor_enter())return leave(BUSY);
 if(!live(o)||phase||!(grants&(1u<<cap))||size>=capacity||next>=LIMIT||high==UINT64_MAX)return joint_leave(DENIED);
 URecord *p=0;
 for(unsigned i=0;i<UMAX;i++){URecord *r=&records[i];if(!r->r.epoch){if(!p)p=r;}else if((!r->closed&&r->fd==fd)||(r->r.owner==o&&r->r.ticket==next))return joint_leave(DENIED);}
 if(!p)return joint_leave(DENIED);
 uint64_t id=next++,e=++high;
 q[size].id=id;q[size].value=0;q[size].cap=cap;q[size++].state=STARTING;
 p->r.epoch=e;p->r.owner=o;p->r.ticket=id;p->r.value=0;p->fd=fd;
 p->requested=p->claimed=p->done=p->terminal=p->closing=p->closed=p->applied=p->acked=0;
 out->ticket=id;out->epoch=e;return joint_leave(OK);
}
/* Trusted launch claimant attests no external work started AND exclusive fd was physically closed.
 * Caller must not retry OS close if BUSY. Only the combined failed-launch receipt is retried.
 * No effect is delivered. A contradictory early callback or any dispatch activity denies rollback. */
int ja_fail_closed(uint64_t o,uint64_t ticket,uint64_t epoch){
 if(!enter())return BUSY;
 if(!actor_enter())return leave(BUSY);
 URecord*p=find(epoch);uint32_t i=actor_find(ticket);
 if(!live(o)||!p||p->r.owner!=o||p->r.ticket!=ticket||i==size||
    (q[i].state!=STARTING&&q[i].state!=STOP_START)||p->requested||p->claimed||p->done||p->terminal||p->closing||p->closed||p->applied||p->acked)return joint_leave(DENIED);
 erase(i);p->r.epoch=0;return joint_leave(OK);
}
/* Read-only diagnostic; caller-owned outputs. */
int ja_snapshot(uint64_t*out){if(!out)return BAD;if(!enter())return BUSY;if(!actor_enter())return leave(BUSY);uint64_t count=0;for(unsigned i=0;i<UMAX;i++)count+=records[i].r.epoch!=0;out[0]=size;out[1]=count;out[2]=next;out[3]=high;return joint_leave(OK);}
