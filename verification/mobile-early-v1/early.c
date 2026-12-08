#include <stdint.h>
#include <stdatomic.h>
#define MAX 256u
#define LIMIT UINT64_C(9007199254740991)
enum {BAD=-1,BUSY=-2,DENIED=0,OK=1,CANCEL=2};
enum {RESERVED=1,STARTING,ACTIVE,READY,STOP_START,RETIRING,EARLY_READY,EARLY_STOP};
typedef struct {uint64_t id;int64_t value;uint32_t cap,state;} Entry;
typedef struct {uint64_t ids[MAX];uint32_t count;} Cancel;
static Entry q[MAX];static uint64_t owner,high,next;static uint32_t size,capacity,phase,grants;
static atomic_flag lock=ATOMIC_FLAG_INIT;
static int enter(void){return !atomic_flag_test_and_set_explicit(&lock,memory_order_acquire);}
static int leave(int r){atomic_flag_clear_explicit(&lock,memory_order_release);return r;}
static int live(uint64_t o){return o&&o==owner;}
static uint32_t find(uint64_t id){for(uint32_t i=0;i<size;i++)if(q[i].id==id)return i;return size;}
static void erase(uint32_t i){for(uint32_t j=i+1;j<size;j++){q[j-1].id=q[j].id;q[j-1].value=q[j].value;q[j-1].cap=q[j].cap;q[j-1].state=q[j].state;}size--;}
int eg_open(uint64_t o,uint32_t c,uint32_t m){if(!o||!c||c>MAX||(m&~31u))return BAD;if(!enter())return BUSY;if(owner||o<=high)return leave(DENIED);owner=high=o;next=0;size=0;capacity=c;grants=m;phase=0;return leave(OK);}
int eg_issue(uint64_t o,uint32_t c,uint64_t*out){if(!out||c>=5)return BAD;if(!enter())return BUSY;if(!live(o)||phase||!(grants&(1u<<c))||size>=capacity||next>=LIMIT)return leave(DENIED);uint64_t id=next++;q[size].id=id;q[size].value=0;q[size].cap=c;q[size++].state=RESERVED;*out=id;return leave(OK);}
int eg_claim(uint64_t o,uint64_t id){if(!enter())return BUSY;if(!live(o)||phase)return leave(DENIED);uint32_t i=find(id);if(i==size||q[i].state!=RESERVED)return leave(DENIED);q[i].state=STARTING;return leave(OK);}
/* Exactly one launch claimant reports outcome after external start returns. A failed start must attest no external work exists. CANCEL obliges caller to request cancellation, not to fabricate settlement. */
int eg_launch_result(uint64_t o,uint64_t id,uint32_t started){if(started>1)return BAD;if(!enter())return BUSY;if(!live(o))return leave(DENIED);uint32_t i=find(id);if(i==size)return leave(DENIED);if(q[i].state==EARLY_READY||q[i].state==EARLY_STOP){if(!started)return leave(DENIED);if(q[i].state==EARLY_STOP)erase(i);else q[i].state=READY;return leave(OK);}if(q[i].state!=STARTING&&q[i].state!=STOP_START)return leave(DENIED);if(!started){erase(i);return leave(OK);}if(q[i].state==STOP_START){q[i].state=RETIRING;return leave(CANCEL);}q[i].state=ACTIVE;return leave(OK);}
int eg_settle(uint64_t o,uint64_t id,int64_t v){if(v>(int64_t)LIMIT||v<-(int64_t)LIMIT)return BAD;if(!enter())return BUSY;if(!live(o))return leave(DENIED);uint32_t i=find(id);if(i==size)return leave(DENIED);if(q[i].state==STARTING){q[i].value=v;q[i].state=EARLY_READY;return leave(OK);}if(q[i].state==STOP_START){q[i].state=EARLY_STOP;return leave(OK);}if(q[i].state==RETIRING){erase(i);return leave(OK);}if(q[i].state!=ACTIVE||phase)return leave(DENIED);q[i].state=READY;q[i].value=v;return leave(OK);}
int eg_abandon(uint64_t o,uint64_t id){if(!enter())return BUSY;if(!live(o))return leave(DENIED);uint32_t i=find(id);if(i==size||(q[i].state!=ACTIVE&&q[i].state!=RETIRING))return leave(DENIED);erase(i);return leave(OK);}
int eg_take(uint64_t o,uint64_t id,int64_t*out){if(!out)return BAD;if(!enter())return BUSY;if(!live(o)||phase)return leave(DENIED);uint32_t i=find(id);if(i==size||q[i].state!=READY)return leave(DENIED);*out=q[i].value;erase(i);return leave(OK);}
static void cancel(uint32_t c,Cancel*out){out->count=0;uint32_t i=0;while(i<size){if(c!=5&&q[i].cap!=c){i++;continue;}switch(q[i].state){case RESERVED:case READY:erase(i);continue;case STARTING:q[i].state=STOP_START;break;case EARLY_READY:q[i].state=EARLY_STOP;break;case ACTIVE:q[i].state=RETIRING;out->ids[out->count++]=q[i].id;break;default:break;}i++;}}
int eg_transition(uint64_t o,uint32_t p,Cancel*out){if(p>3||!out)return BAD;if(!enter())return BUSY;if(!live(o)||(phase==3&&p!=3))return leave(DENIED);phase=p;if(p)cancel(5,out);else out->count=0;return leave(OK);}
int eg_revoke(uint64_t o,uint32_t c,Cancel*out){if(c>=5||!out)return BAD;if(!enter())return BUSY;if(!live(o))return leave(DENIED);grants&=~(1u<<c);cancel(c,out);return leave(OK);}
int eg_release(uint64_t o){if(!enter())return BUSY;if(!live(o)||phase!=3||size)return leave(DENIED);owner=0;return leave(OK);}
