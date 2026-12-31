#include <assert.h>
#include <stdio.h>
#include <unistd.h>
#include <stdint.h>
int eg_settle(uint64_t,uint64_t,int64_t);
#define RX_EFFECT(o,t,v) eg_settle(o,t,v)
#include "receiver.c"
/* Separate translation units for receipt.c and early.c. */
typedef struct {uint64_t epoch,owner,ticket;int64_t value;} Receipt;
typedef struct {uint64_t ids[256];uint32_t count;} Cancel;
int ro_reserve(uint64_t,uint64_t,int32_t,uint64_t*),ro_closed(uint64_t,int64_t),ro_peek(uint64_t,Receipt*),ro_ack(uint64_t,uint64_t,uint64_t);
int eg_open(uint64_t,uint32_t,uint32_t),eg_issue(uint64_t,uint32_t,uint64_t*),eg_claim(uint64_t,uint64_t),eg_launch_result(uint64_t,uint64_t,uint32_t),eg_transition(uint64_t,uint32_t,Cancel*),eg_release(uint64_t),eg_take(uint64_t,uint64_t,int64_t*);
int main(void){for(uint64_t o=1;o<=200;o++){uint64_t t,e;int fds[2];Receipt r;Cancel c;int64_t result;
 assert(eg_open(o,1,1)==1&&eg_issue(o,0,&t)==1);assert(pipe(fds)==0);
 assert(ro_reserve(o,t,fds[0],&e)==1&&rx_reserve(e,o,t)==1);assert(eg_claim(o,t)==1&&eg_launch_result(o,t,1)==1);
 assert(write(fds[1],"x",1)==1);char b;assert(read(fds[0],&b,1)==1&&b=='x');assert(close(fds[1])==0);
 if(o%2==0){assert(eg_transition(o,3,&c)==1&&c.count==1);assert(eg_release(o)==0);}
 assert(close(fds[0])==0&&ro_closed(e,42)==1&&ro_peek(e,&r)==1);
 assert(rx_apply(r.epoch,r.owner,r.ticket,r.value)==1);assert(ro_peek(e,&r)==1); /* lost ACK, replay */
 assert(rx_apply(r.epoch,r.owner,r.ticket,r.value)==2);assert(rx_apply(r.epoch,r.owner,r.ticket,43)==0);
 if(o%2){assert(eg_take(o,t,&result)==1&&result==42);assert(eg_take(o,t,&result)==0);assert(eg_transition(o,3,&c)==1);}
 assert(eg_release(o)==1); /* physical receipt applied even if outbox ACK pending */
 assert(ro_ack(e,o,t)==1&&rx_forget(e,o,t)==1);assert(rx_apply(e,o,t,42)==0);assert(rx_reserve(e,o,t)==0);
 }uint64_t n;assert(rx_count(&n)==1&&n==200);puts("RECEIVER_ACTOR_PIPE_PASS 200");}
