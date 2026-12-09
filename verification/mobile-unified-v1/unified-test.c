#include <stdint.h>
#include <assert.h>
#include <unistd.h>
#include <stdio.h>
#include <pthread.h>
#include <sched.h>
int eg_settle(uint64_t,uint64_t,int64_t);
#define UR_EFFECT(o,t,v) eg_settle(o,t,v)
#include "unified.c"
typedef struct {uint64_t ids[256];uint32_t count;} Cancel;
int eg_open(uint64_t,uint32_t,uint32_t),eg_issue(uint64_t,uint32_t,uint64_t*),eg_claim(uint64_t,uint64_t),eg_launch_result(uint64_t,uint64_t,uint32_t),eg_transition(uint64_t,uint32_t,Cancel*),eg_release(uint64_t),eg_take(uint64_t,uint64_t,int64_t*);
static atomic_int go;static uint64_t e,ack_owner;static int results[2];
static void *ack(void *arg){unsigned i=(unsigned)(uintptr_t)arg;while(!atomic_load(&go))sched_yield();int r;do{r=ur_ack(e,ack_owner,0);if(r==U_BUSY)sched_yield();}while(r==U_BUSY);results[i]=r;return 0;}
int main(void){uint64_t t,x,n;int fd;UReceipt r;Cancel c;
 for(uint64_t o=1;o<=399;o+=2){int f[2],g[2];assert(eg_open(o,1,1)==1&&eg_issue(o,0,&t)==1);assert(pipe(f)==0);assert(ur_reserve(o,t,f[0],&e)==1);assert(eg_claim(o,t)==1&&eg_launch_result(o,t,1)==1);assert(write(f[1],"x",1)==1);char b;assert(read(f[0],&b,1)==1&&b=='x');assert(close(f[1])==0);
 assert(eg_transition(o,3,&c)==1&&c.count==1);assert(ur_request(e)==1&&ur_claim(e,&fd)==1&&fd==f[0]);assert(ur_terminal(e,42)==1);assert(ur_close_claim(e,&fd)==0);assert(eg_release(o)==0);assert(ur_done(e)==1);assert(ur_close_claim(e,&fd)==1);assert(close(fd)==0);assert(ur_closed(e)==1);assert(ur_closed(e)==2);assert(ur_peek(e,&r)==1);assert(ur_ack(e,o,t)==0);assert(ur_apply(e,o,t,43)==0);assert(ur_apply(e,o,t,42)==1);assert(ur_apply(e,o,t,42)==2);assert(eg_release(o)==1);
 assert(pipe(g)==0);if(g[0]!=fd){assert(dup2(g[0],fd)==fd);assert(close(g[0])==0);g[0]=fd;}assert(ur_reserve(o+1,t,g[0],&x)==1);assert(ur_close_claim(e,&fd)==0);assert(ur_claim(e,&fd)==0);assert(ur_ack(e,o,t)==1);assert(ur_ack(e,o,t)==2);assert(ur_peek(e,&r)==0);assert(ur_forget(e,o,t)==1);assert(ur_ack(e,o,t)==0);assert(write(g[1],"y",1)==1&&read(g[0],&b,1)==1&&b=='y');assert(close(g[1])==0);
 assert(eg_open(o+1,1,1)==1&&eg_issue(o+1,0,&t)==1);assert(eg_claim(o+1,t)==1&&eg_launch_result(o+1,t,1)==1);
 assert(ur_terminal(x,42)==1);assert(ur_close_claim(x,&fd)==1);assert(close(fd)==0);assert(ur_closed(x)==1);assert(ur_apply(x,o+1,t,42)==1);int64_t value;assert(eg_take(o+1,t,&value)==1&&value==42);assert(eg_transition(o+1,3,&c)==1&&eg_release(o+1)==1);assert(ur_ack(x,o+1,t)==1&&ur_forget(x,o+1,t)==1);
 }
 assert(ur_count(&n)==1&&n==400);puts("UNIFIED_POSIX_PASS 200");
 /* Independent ack contention with real effect on a fresh actor. */
 for(uint64_t o=401;o<=1400;o++){assert(eg_open(o,1,1)==1&&eg_issue(o,0,&t)==1);assert(ur_reserve(o,0,7,&e)==1);assert(eg_claim(o,t)==1&&eg_launch_result(o,t,1)==1);assert(ur_terminal(e,42)==1&&ur_close_claim(e,&fd)==1&&ur_closed(e)==1);assert(ur_apply(e,o,t,42)==1);ack_owner=o;atomic_store(&go,0);pthread_t a,b;assert(!pthread_create(&a,0,ack,(void*)0));assert(!pthread_create(&b,0,ack,(void*)1));atomic_store(&go,1);assert(!pthread_join(a,0)&&!pthread_join(b,0));assert((results[0]==1&&results[1]==2)||(results[1]==1&&results[0]==2));assert(ur_forget(e,o,0)==1);assert(eg_transition(o,3,&c)==1&&eg_release(o)==1);
 }
 puts("UNIFIED_ACK_RACE_PASS 1000");return 0;}
