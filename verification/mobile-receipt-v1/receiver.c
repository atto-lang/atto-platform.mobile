#include <stdint.h>
#include <stdatomic.h>
#define RXMAX 256u
enum { RX_BAD=-1,RX_BUSY=-2,RX_DENIED=0,RX_OK=1,RX_DUP=2 };
typedef struct {uint64_t epoch,owner,ticket;int64_t value;unsigned applied;} RxEntry;
static RxEntry rx_entries[RXMAX];static uint64_t rx_high,rx_effects;
static atomic_flag rx_lock=ATOMIC_FLAG_INIT;
static int rx_enter(void){return !atomic_flag_test_and_set_explicit(&rx_lock,memory_order_acquire);}
static int rx_leave(int r){atomic_flag_clear_explicit(&rx_lock,memory_order_release);return r;}
static RxEntry *rx_find(uint64_t e){if(e)for(unsigned i=0;i<RXMAX;i++)if(rx_entries[i].epoch==e)return &rx_entries[i];return 0;}
/* Trusted admission in epoch order, before external launch. No replay-created entries. */
int rx_reserve(uint64_t epoch,uint64_t owner,uint64_t ticket){
 if(!epoch||!owner)return RX_BAD;
 if(!rx_enter())return RX_BUSY;
 if(epoch<=rx_high)return rx_leave(RX_DENIED);
 RxEntry *free_slot=0;for(unsigned i=0;i<RXMAX;i++){RxEntry*p=&rx_entries[i];if(!p->epoch){if(!free_slot)free_slot=p;}else if(p->owner==owner&&p->ticket==ticket)return rx_leave(RX_DENIED);}
 if(!free_slot)return rx_leave(RX_DENIED);
 free_slot->epoch=epoch;free_slot->owner=owner;free_slot->ticket=ticket;free_slot->value=0;free_slot->applied=0;rx_high=epoch;return rx_leave(RX_OK);
}
/* Optional trusted synchronous actor settlement; never call back into receiver. */
#ifndef RX_EFFECT
#define RX_EFFECT(o,t,v) RX_OK
#endif
int rx_apply(uint64_t epoch,uint64_t owner,uint64_t ticket,int64_t value){
 if(!rx_enter())return RX_BUSY;
 RxEntry*p=rx_find(epoch);if(!p||p->owner!=owner||p->ticket!=ticket)return rx_leave(RX_DENIED);
 if(p->applied)return rx_leave(p->value==value?RX_DUP:RX_DENIED);
 int r=RX_EFFECT(owner,ticket,value);if(r!=RX_OK)return rx_leave(r);
 p->value=value;p->applied=1;rx_effects++;return rx_leave(RX_OK);
}
/* Supervisor attests sender has removed its receipt; never use on a mere timeout. */
int rx_forget(uint64_t epoch,uint64_t owner,uint64_t ticket){
 if(!rx_enter())return RX_BUSY;
 RxEntry*p=rx_find(epoch);if(!p||!p->applied||p->owner!=owner||p->ticket!=ticket)return rx_leave(RX_DENIED);
 p->epoch=0;return rx_leave(RX_OK);
}
int rx_count(uint64_t*out){if(!out)return RX_BAD;if(!rx_enter())return RX_BUSY;*out=rx_effects;return rx_leave(RX_OK);}
