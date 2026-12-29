#include "concurrent.c"
#include <pthread.h>
#include <assert.h>
#include <stdio.h>
#include <sched.h>
static atomic_uint ready,go;
static uint64_t owner;
static int outcome[2];
static uint64_t ticket;
static Cancel receipt;
static unsigned scenario;
static void *run(void *arg){
 unsigned i=(unsigned)(uintptr_t)arg;atomic_fetch_add(&ready,1);while(!atomic_load(&go))sched_yield();
 int r;do {
  if(scenario==0)r=i?cg_transition(0,owner,1,&receipt):cg_finish(0,owner,ticket);
  else if(scenario==1)r=i?cg_revoke(0,owner,0,&receipt):cg_issue(0,owner,0,&ticket);
  else r=i?cg_transition(0,owner,3,&receipt):cg_finish(0,owner,ticket);
  if(r==BUSY)sched_yield();
 }while(r==BUSY);outcome[i]=r;return NULL;
}
int main(void){
 Cancel c;uint64_t x;unsigned rounds=0;
 for(scenario=0;scenario<3;scenario++)for(unsigned n=0;n<1000;n++){
  owner++;assert(cg_open(0,owner,2,1)==OK);assert(cg_open(0,owner+1,2,1)==DENIED);
  if(scenario!=1)assert(cg_issue(0,owner,0,&ticket)==OK);
  atomic_store(&ready,0);atomic_store(&go,0);pthread_t t[2];
  assert(!pthread_create(&t[0],NULL,run,(void*)0));assert(!pthread_create(&t[1],NULL,run,(void*)1));
  while(atomic_load(&ready)!=2)sched_yield();atomic_store(&go,1);
  assert(!pthread_join(t[0],NULL));assert(!pthread_join(t[1],NULL));
  assert(outcome[1]==OK);assert(outcome[0]==OK || outcome[0]==DENIED);
  if(scenario==1){assert(receipt.count==(unsigned)(outcome[0]==OK));if(receipt.count)assert(receipt.ids[0]==ticket);}
  else{assert(receipt.count==(unsigned)(outcome[0]==DENIED));if(receipt.count)assert(receipt.ids[0]==ticket);}
  assert(cg_issue(0,owner,0,&x)==DENIED);assert(cg_finish(0,owner,ticket)==DENIED);
  c.count=777;assert(cg_transition(0,owner+1,0,&c)==DENIED && c.count==777);
  assert(cg_revoke(0,owner+1,0,&c)==DENIED && c.count==777);
  assert(cg_transition(0,owner,3,&c)==OK);assert(c.count==0);assert(cg_release_quiesced(0,owner)==OK);
  assert(cg_open(0,owner,1,1)==DENIED);rounds++;
 }
 owner++;assert(cg_open(0,owner,1,1)==OK);assert(cg_release_quiesced(0,owner)==DENIED);
 assert(take());x=99;c.count=777;assert(cg_issue(0,owner,0,&x)==BUSY && x==99);assert(cg_transition(0,owner,3,&c)==BUSY && c.count==777);done(OK);
 assert(cg_issue(0,owner,0,&x)==OK && x==0);assert(cg_transition(0,owner,3,&c)==OK && c.count==1);assert(cg_release_quiesced(0,owner)==OK);
 assert(cg_open(0,owner+1,1,1)==OK);assert(cg_issue(0,owner+1,0,&x)==OK && x==0);assert(cg_finish(0,owner,0)==DENIED);assert(cg_transition(0,owner,3,&c)==DENIED);assert(cg_finish(0,owner+1,0)==OK);
 assert(rounds==3000);puts("MOBILE_CONCURRENT_GATE_PASS 3000");return 0;
}
