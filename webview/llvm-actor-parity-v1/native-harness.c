#define _POSIX_C_SOURCE 200809L
#include "oreslang/runtime/SourceActorBootstrap.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
extern void oreslang_actor_Counter_init(OresActorI64Heap*,uint64_t,uint64_t);
extern int64_t oreslang_actor_Counter_on_message(OresActorI64Heap*,uint64_t,uint64_t,int64_t);
static void require(int condition){if(!condition){fputs("native actor parity mismatch\n",stderr);exit(1);}}
static int64_t expected[2];
static unsigned deliveries;
static uint64_t processed[2];
static OresSourceActorId actors[2];
static void send(unsigned a,int64_t cmd){
  require(oreslang_source_actor_try_send_id(actors[a],cmd));
  if(cmd==1)expected[a]=0;
  else if(cmd==0 && expected[a]<100)expected[a]++;
  OresSourceActorMessageReceipt receipt={0};
  uint64_t target=++processed[a];
  for(unsigned retry=0;retry<4000;retry++){
    require(oreslang_source_actor_message_receipt_id(actors[a],&receipt));
    if(receipt.processed_callbacks>=target)break;
    struct timespec pause={0,1000000};nanosleep(&pause,NULL);
  }
  require(receipt.processed_callbacks==target);
  require(receipt.successful_messages==target && receipt.failed_messages==0);
  require(receipt.last_success_result==expected[a] && receipt.failure_code==0);
  deliveries++;
}
int main(void){
  for(unsigned a=0;a<2;a++){
    actors[a]=oreslang_source_actor_spawn_id(oreslang_actor_Counter_init,oreslang_actor_Counter_on_message,3);
    require(actors[a]!=0);
    require(oreslang_source_actor_wait_ready_blocking_id(actors[a])==ORES_SOURCE_ACTOR_STARTUP_READY);
  }
  require(actors[0]!=actors[1]);
  for(unsigned i=0;i<105;i++){send(0,0);send(1,i%3==0?1:0);}
  const int64_t tail[]={-1,2,INT64_MIN,INT64_MAX,1,0,0};
  for(unsigned a=0;a<2;a++)for(unsigned i=0;i<7;i++)send(a,tail[i]);
  require(deliveries==224);
  for(unsigned a=0;a<2;a++){
    oreslang_source_actor_stop_id(actors[a]);
    require(!oreslang_source_actor_try_send_id(actors[a],0));
  }
  printf("LLVM_NATIVE_BOUNDED_ACTOR_PASS %u\n",deliveries);
  return 0;
}
