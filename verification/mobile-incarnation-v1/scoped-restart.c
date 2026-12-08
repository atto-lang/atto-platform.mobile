#include "scoped-reconcile.c"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <inttypes.h>
int main(int argc,char **argv){assert(argc==3);Incarnation x={{0},0},old={{0},0};unsigned char d[16];for(int i=0;i<16;i++)d[i]=7;
 assert(inc_allocate(argv[1],d,&x)==1);assert(inc_bind(&x)==1);assert(inc_bind(&x)==0);
 uint64_t e=0;assert(ur_reserve(1,0,7,&e)==1&&e==1);assert(inc_query(&x,e)==1);
 old=x;old.generation=strtoull(argv[2],0,10);if(old.generation)assert(inc_query(&old,e)==-3);
 old=x;old.domain[0]^=1;assert(inc_query(&old,e)==-3);assert(inc_query(&x,2)==0);
 int32_t fd;assert(ur_terminal(e,42)==1&&ur_close_claim(e,&fd)==1&&ur_closed(e)==1&&ur_apply(e,1,0,42)==1&&ur_ack(e,1,0)==1&&inc_query(&x,e)==2&&ur_forget(e,1,0)==1&&inc_query(&x,e)==3);
 printf("%" PRIu64 "\n",x.generation);}
