#include "joint.c"
#include <assert.h>
#include <stdio.h>
#include <unistd.h>
#include <pthread.h>
#include <sched.h>
static atomic_int go;static uint64_t o;static Joint a,b;static int res[2];static unsigned mode;static Cancel cancel_out;
static void *race(void *arg){unsigned i=(unsigned)(uintptr_t)arg;while(!atomic_load(&go))sched_yield();int r;do{if(!i)r=ja_begin(o,0,7,&a);else if(mode==0)r=ja_begin(o,0,8,&b);else r=eg_transition(o,3,&cancel_out);if(r==BUSY)sched_yield();}while(r==BUSY);res[i]=r;return 0;}
int main(void){uint64_t s[4];Joint j={777,888};Cancel c;int32_t fd;int64_t value;
 assert(eg_open(1,256,1)==1);Joint all[256];for(unsigned i=0;i<256;i++)assert(ja_begin(1,0,(int32_t)i,&all[i])==1);
 assert(ja_begin(1,0,300,&j)==0&&j.ticket==777&&j.epoch==888);assert(ja_snapshot(s)==1&&s[0]==256&&s[1]==256&&s[2]==256&&s[3]==256);
 assert(eg_transition(1,3,&c)==1&&eg_release(1)==0);for(unsigned i=0;i<256;i++)assert(ja_fail_closed(1,all[i].ticket,all[i].epoch)==1);assert(eg_release(1)==1);
 /* Registry full but actor empty: old ACK tombstones occupy capacity. */
 uint64_t old[256];for(unsigned i=0;i<256;i++){assert(ur_reserve(1,i,(int32_t)i,&old[i])==1);assert(ur_terminal(old[i],0)==1&&ur_close_claim(old[i],&fd)==1&&ur_closed(old[i])==1); /* synthetic preloaded ACK tombstones */ records[i].applied=records[i].acked=1;}
 assert(eg_open(2,1,1)==1);assert(ja_snapshot(s)==1&&s[0]==0&&s[1]==256);uint64_t h=s[3];assert(ja_begin(2,0,300,&j)==0);assert(ja_snapshot(s)==1&&s[0]==0&&s[1]==256&&s[2]==0&&s[3]==h);
 /* Synthetic fixture preloads registry only; no real work was ever launched. */
 for(unsigned i=0;i<256;i++)assert(ur_forget(old[i],1,i)==1);
 assert(actor_enter());assert(ja_begin(2,0,300,&j)==BUSY);actor_leave(OK);assert(ja_snapshot(s)==1&&s[0]==0&&s[1]==0&&s[2]==0&&s[3]==h);
 assert(enter());assert(ja_begin(2,0,300,&j)==BUSY);leave(OK);assert(ja_begin(2,0,300,&j)==1);assert(ur_terminal(j.epoch,42)==1&&ur_close_claim(j.epoch,&fd)==1&&ur_closed(j.epoch)==1&&ur_apply(j.epoch,2,j.ticket,42)==1);assert(ja_fail_closed(2,j.ticket,j.epoch)==0);assert(eg_launch_result(2,j.ticket,1)==1&&eg_take(2,j.ticket,&value)==1&&value==42);assert(ur_ack(j.epoch,2,j.ticket)==1&&ur_forget(j.epoch,2,j.ticket)==1);assert(eg_transition(2,3,&c)==1&&eg_release(2)==1);
 for(o=3;o<203;o++){int f[2];assert(pipe(f)==0);assert(eg_open(o,1,1)==1);assert(ja_begin(o,0,f[0],&j)==1);assert(ja_begin(o,0,f[1],&a)==0);
  if(o%2){assert(close(f[0])==0&&close(f[1])==0);assert(eg_transition(o,3,&c)==1);assert(eg_release(o)==0);assert(ja_fail_closed(o,j.ticket,j.epoch)==1);assert(ja_fail_closed(o,j.ticket,j.epoch)==0);}
  else {assert(eg_launch_result(o,j.ticket,1)==1);assert(write(f[1],"x",1)==1);char b0;assert(read(f[0],&b0,1)==1&&b0=='x');assert(close(f[1])==0);assert(ur_terminal(j.epoch,42)==1);assert(ur_close_claim(j.epoch,&fd)==1&&fd==f[0]);assert(close(fd)==0);assert(ur_closed(j.epoch)==1);assert(ur_apply(j.epoch,o,j.ticket,42)==1);assert(ur_apply(j.epoch,o,j.ticket,42)==2);assert(eg_take(o,j.ticket,&value)==1&&value==42);assert(ur_ack(j.epoch,o,j.ticket)==1&&ur_forget(j.epoch,o,j.ticket)==1);assert(eg_transition(o,3,&c)==1);}
  assert(eg_release(o)==1);assert(ja_snapshot(s)==1&&s[0]==0&&s[1]==0);
 }
 for(mode=0;mode<2;mode++)for(unsigned n=0;n<1000;n++,o++){assert(eg_open(o,1,1)==1);atomic_store(&go,0);pthread_t t[2];assert(!pthread_create(&t[0],0,race,(void*)0)&&!pthread_create(&t[1],0,race,(void*)1));atomic_store(&go,1);assert(!pthread_join(t[0],0)&&!pthread_join(t[1],0));
  if(mode==0){assert((res[0]==1&&res[1]==0)||(res[0]==0&&res[1]==1));Joint z=res[0]==1?a:b;assert(ja_fail_closed(o,z.ticket,z.epoch)==1);assert(eg_transition(o,3,&c)==1);}
  else{assert(res[1]==1&&(res[0]==1||res[0]==0));if(res[0]==1){assert(eg_release(o)==0);assert(ja_fail_closed(o,a.ticket,a.epoch)==1);}}
  assert(eg_release(o)==1);assert(ja_snapshot(s)==1&&s[0]==0&&s[1]==0);
 }
 puts("JOINT_TEST_PASS capacity=256 posix=200 races=2000");
}
