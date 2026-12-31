#include "mutation-fence.c"
#include <assert.h>
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <unistd.h>
static Incarnation current={{7},12},stale={{7},11};
static atomic_int go;static uint64_t ep,own;static int result[2];
static int invoke(const Incarnation*x,unsigned op,Args a,Result*out){int r;do{r=mf_call(x,op,&a,out);if(r==BUSY)sched_yield();}while(r==BUSY);return r;}
static void *worker(void*arg){unsigned i=(unsigned)(uintptr_t)arg;Result out={{999}};while(!atomic_load(&go))sched_yield();result[i]=invoke(i?&current:&stale,ACK,(Args){.a=ep,.b=own,.c=0},&out);assert(out.words[0]==999);return 0;}
int main(void){assert(mf_bind(&current)==OK);Result out;for(own=1;own<=1000;own++){
 int f[2];assert(pipe(f)==0);assert(invoke(&current,OPEN,(Args){.a=own,.b=1,.c=1},&out)==OK);
 assert(invoke(&current,BEGIN,(Args){.a=own,.c=(uint64_t)f[0]},&out)==OK&&out.words[0]==0);ep=out.words[1];
 assert(invoke(&current,STARTED,(Args){.a=own},&out)==OK);
 assert(write(f[1],"x",1)==1);char b;assert(read(f[0],&b,1)==1&&b=='x');assert(close(f[1])==0);
 assert(invoke(&current,TERMINAL,(Args){.a=ep,.value=42},&out)==OK);
 out.words[0]=999;assert(invoke(&stale,CLOSE_CLAIM,(Args){.a=ep},&out)==FOREIGN&&out.words[0]==999);
 assert(invoke(&current,CLOSE_CLAIM,(Args){.a=ep},&out)==OK&&out.words[0]==(uint64_t)f[0]);assert(close(f[0])==0);
 assert(invoke(&current,CLOSED,(Args){.a=ep},&out)==OK);
 assert(invoke(&current,APPLY,(Args){.a=ep,.b=own,.value=42},&out)==OK);
 assert(invoke(&current,TAKE,(Args){.a=own},&out)==OK&&out.words[0]==42);
 atomic_store(&go,0);pthread_t t[2];assert(!pthread_create(&t[0],0,worker,(void*)0));assert(!pthread_create(&t[1],0,worker,(void*)1));atomic_store(&go,1);assert(!pthread_join(t[0],0)&&!pthread_join(t[1],0));assert(result[0]==FOREIGN&&result[1]==OK);
 assert(invoke(&stale,FORGET,(Args){.a=ep,.b=own},&out)==FOREIGN);assert(invoke(&current,FORGET,(Args){.a=ep,.b=own},&out)==OK);
 assert(invoke(&current,TRANSITION,(Args){.a=own,.b=3},&out)==OK);assert(invoke(&current,RELEASE,(Args){.a=own},&out)==OK);
 }puts("MUTATION_FENCE_RACE_PASS 1000 actual POSIX pipe cycles and stale/current ACK races");}
