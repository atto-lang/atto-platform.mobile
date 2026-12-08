#include "receipt.c"
#include <assert.h>
#include <stdio.h>
#include <pthread.h>
#include <sched.h>
static uint64_t epoch;static int result[2];static Receipt r;static atomic_int go;
static void *worker(void *arg){unsigned i=(unsigned)(uintptr_t)arg;while(!atomic_load(&go))sched_yield();int v;do{v=i?ro_ack(epoch,1,epoch):ro_peek(epoch,&r);if(v==RBUSY)sched_yield();}while(v==RBUSY);result[i]=v;return 0;}
int main(void){uint64_t e[256],x=999;Receipt a,b;for(unsigned i=0;i<256;i++){assert(ro_reserve(1,i,(int32_t)i,&e[i])==ROK);assert(ro_closed(e[i],i)==ROK);}
 assert(ro_reserve(2,0,0,&x)==RDENIED&&x==999);for(unsigned i=0;i<256;i++){assert(ro_peek(e[i],&a)==ROK);assert(ro_peek(e[i],&b)==ROK);assert(a.epoch==b.epoch&&a.value==i&&a.ticket==i);assert(ro_ack(e[i],2,i)==RDENIED);assert(ro_ack(e[i],1,i)==ROK);assert(ro_peek(e[i],&a)==RDENIED);}
 assert(ro_reserve(1,0,0,&x)==ROK);assert(ro_ack(x,1,0)==RDENIED);assert(ro_peek(x,&a)==RDENIED);assert(ro_closed(x,99)==ROK);assert(ro_reserve(2,0,0,&epoch)==ROK);assert(ro_ack(x,1,0)==ROK);assert(ro_closed(epoch,0)==ROK);assert(ro_ack(epoch,2,0)==ROK);
 for(unsigned n=0;n<1000;n++){uint64_t expected=highwater+1;assert(ro_reserve(1,expected,0,&epoch)==ROK&&epoch==expected);assert(ro_closed(epoch,42)==ROK);atomic_store(&go,0);pthread_t t[2];assert(!pthread_create(&t[0],0,worker,(void*)0));assert(!pthread_create(&t[1],0,worker,(void*)1));atomic_store(&go,1);assert(!pthread_join(t[0],0));assert(!pthread_join(t[1],0));assert(result[1]==ROK);assert(result[0]==RDENIED||(result[0]==ROK&&r.epoch==epoch&&r.value==42));assert(ro_peek(epoch,&a)==RDENIED);}
 puts("RECEIPT_PASS 256 capacity, 1000 concurrent peek/ack rounds");}
