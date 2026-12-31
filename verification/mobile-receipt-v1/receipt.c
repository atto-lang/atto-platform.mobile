#include <stdint.h>
#include <stdatomic.h>
#define RMAX 256u
enum { RBAD=-1,RBUSY=-2,RDENIED=0,ROK=1 };
typedef struct {uint64_t epoch,owner,ticket;int64_t value;} Receipt;
typedef struct {Receipt r;int32_t fd;unsigned closed;} Record;
static Record records[RMAX];static uint64_t highwater;static atomic_flag lock=ATOMIC_FLAG_INIT;
static int enter(void){return !atomic_flag_test_and_set_explicit(&lock,memory_order_acquire);}
static int leave(int v){atomic_flag_clear_explicit(&lock,memory_order_release);return v;}
static Record *find(uint64_t e){if(e)for(unsigned i=0;i<RMAX;i++)if(records[i].r.epoch==e)return &records[i];return 0;}
/* Reserve outbox capacity BEFORE transferring exclusive handle ownership. */
int ro_reserve(uint64_t owner,uint64_t ticket,int32_t fd,uint64_t*out){
 if(!owner||fd<0||!out)return RBAD;
 if(!enter())return RBUSY;
 Record *free_slot=0;for(unsigned i=0;i<RMAX;i++){Record*p=&records[i];if(!p->r.epoch){if(!free_slot)free_slot=p;}else if((!p->closed&&p->fd==fd)||(p->r.owner==owner&&p->r.ticket==ticket))return leave(RDENIED);}
 if(!free_slot||highwater==UINT64_MAX)return leave(RDENIED);
 free_slot->r.epoch=++highwater;free_slot->r.owner=owner;free_slot->r.ticket=ticket;free_slot->r.value=0;free_slot->fd=fd;free_slot->closed=0;*out=highwater;return leave(ROK);
}
/* Trusted dispatcher attests physical close, following dispatch quiescence. */
int ro_closed(uint64_t epoch,int64_t value){if(!enter())return RBUSY;
 Record*p=find(epoch);if(!p||p->closed)return leave(RDENIED);p->r.value=value;p->closed=1;return leave(ROK);}
/* Non-destructive receipt read. Copies are safe to retry, not new settlements. */
int ro_peek(uint64_t epoch,Receipt*out){if(!out)return RBAD;
 if(!enter())return RBUSY;
 Record*p=find(epoch);if(!p||!p->closed)return leave(RDENIED);*out=p->r;return leave(ROK);}
/* Trusted receiver confirms idempotent application before ACK. */
int ro_ack(uint64_t epoch,uint64_t owner,uint64_t ticket){if(!enter())return RBUSY;
 Record*p=find(epoch);if(!p||!p->closed||p->r.owner!=owner||p->r.ticket!=ticket)return leave(RDENIED);p->r.epoch=0;return leave(ROK);}
