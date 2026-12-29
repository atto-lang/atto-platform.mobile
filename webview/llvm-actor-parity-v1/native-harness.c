#include "oreslang/runtime/ActorOwnedI64Heap.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
extern void oreslang_actor_Counter_init(OresActorI64Heap*,uint64_t,uint64_t);
extern int64_t oreslang_actor_Counter_on_message(OresActorI64Heap*,uint64_t,uint64_t,int64_t);
static void require(int condition){if(!condition){fputs("native actor parity mismatch\n",stderr);exit(1);}}
static int64_t expected[2];
static unsigned deliveries;
static OresActorI64Heap *actors[2];
static const uint64_t generation=7;
static void send(unsigned a,int64_t cmd){
  OresActorTurn turn=ores_actor_i64_heap_enter(actors[a],1001+a,generation);
  require(turn.domain!=0 && turn.epoch!=0);
  int64_t got=oreslang_actor_Counter_on_message(actors[a],turn.domain,turn.epoch,cmd);
  ores_actor_i64_heap_leave(actors[a],turn);
  if(cmd==1)expected[a]=0;
  else if(cmd==0 && expected[a]<100)expected[a]++;
  require(got==expected[a]);
  deliveries++;
}
int main(void){
  for(unsigned a=0;a<2;a++){
    actors[a]=ores_actor_i64_heap_open(1001+a,generation,3);
    require(actors[a]!=NULL);
    OresActorTurn turn=ores_actor_i64_heap_enter(actors[a],1001+a,generation);
    require(turn.domain!=0 && turn.epoch!=0);
    oreslang_actor_Counter_init(actors[a],turn.domain,turn.epoch);
    ores_actor_i64_heap_leave(actors[a],turn);
  }
  for(unsigned i=0;i<105;i++){send(0,0);send(1,i%3==0?1:0);}
  const int64_t tail[]={-1,2,INT64_MIN,INT64_MAX,1,0,0};
  for(unsigned a=0;a<2;a++)for(unsigned i=0;i<7;i++)send(a,tail[i]);
  require(deliveries==224);
  for(unsigned a=0;a<2;a++){
    ores_actor_i64_heap_retire(actors[a]);
    require(ores_actor_i64_heap_try_destroy(actors[a]));
  }
  printf("LLVM_NATIVE_BOUNDED_ACTOR_PASS %u\n",deliveries);
  return 0;
}
