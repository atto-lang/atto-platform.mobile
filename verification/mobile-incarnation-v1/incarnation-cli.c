#include "incarnation.h"
#include <stdio.h>
#include <stdlib.h>
#include <inttypes.h>
int inc_fault;
int main(int argc,char **argv){if(argc!=4)return 2;unsigned char domain[16];for(int i=0;i<16;i++)domain[i]=(unsigned char)atoi(argv[2]);inc_fault=atoi(argv[3]);Incarnation x={{0},999};int r=inc_allocate(argv[1],domain,&x);if(r!=1){if(x.generation!=999)return 3;return 1;}printf("%" PRIu64 "\n",x.generation);return 0;}
