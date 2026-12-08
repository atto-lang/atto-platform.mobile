#include "receiver.c"
#include <assert.h>
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
static atomic_int go;static uint64_t current;static int results[2];
static void *apply(void *arg){unsigned i=(unsigned)(uintptr_t)arg;while(!atomic_load(&go))sched_yield();int r;do{r=rx_apply(current,3,current,42);if(r==RX_BUSY)sched_yield();}while(r==RX_BUSY);results[i]=r;return 0;}
int main(void){uint64_t count=0;
 for(uint64_t e=1;e<=256;e++)assert(rx_reserve(e,1,e)==RX_OK);
 assert(rx_reserve(257,1,257)==RX_DENIED);assert(rx_forget(1,1,1)==RX_DENIED);
 for(uint64_t e=1;e<=256;e++){assert(rx_apply(e,2,e,42)==RX_DENIED);assert(rx_apply(e,1,e,42)==RX_OK);assert(rx_apply(e,1,e,42)==RX_DUP);assert(rx_apply(e,1,e,43)==RX_DENIED);assert(rx_forget(e,2,e)==RX_DENIED);assert(rx_forget(e,1,e)==RX_OK);assert(rx_apply(e,1,e,42)==RX_DENIED);assert(rx_reserve(e,1,e)==RX_DENIED);}
 assert(rx_count(&count)==RX_OK&&count==256);
 for(current=257;current<1257;current++){assert(rx_reserve(current,3,current)==RX_OK);atomic_store(&go,0);pthread_t t[2];assert(!pthread_create(&t[0],0,apply,(void*)0));assert(!pthread_create(&t[1],0,apply,(void*)1));atomic_store(&go,1);assert(!pthread_join(t[0],0));assert(!pthread_join(t[1],0));assert((results[0]==RX_OK&&results[1]==RX_DUP)||(results[1]==RX_OK&&results[0]==RX_DUP));assert(rx_forget(current,3,current)==RX_OK);}
 assert(rx_count(&count)==RX_OK&&count==1256);assert(rx_reserve(UINT64_MAX,1,0)==RX_OK);assert(rx_apply(UINT64_MAX,1,0,INT64_MIN)==RX_OK);assert(rx_forget(UINT64_MAX,1,0)==RX_OK);assert(rx_reserve(1,1,0)==RX_DENIED);
 puts("RECEIVER_PASS capacity=256 races=1000 unsigned_exhaustion=pass");}
