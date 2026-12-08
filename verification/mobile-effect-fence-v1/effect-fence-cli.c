#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <inttypes.h>
int ef_fault;
int ef_call(const char*,const unsigned char[16],int64_t,int,int64_t,int64_t,int64_t*);
int main(int argc,char**argv){if(argc!=8)return 2;unsigned char d[16];for(int i=0;i<16;i++)d[i]=(unsigned char)atoi(argv[2]);ef_fault=atoi(argv[7]);int64_t out=INT64_C(123456789);int r=ef_call(argv[1],d,strtoll(argv[3],0,10),atoi(argv[4]),strtoll(argv[5],0,10),strtoll(argv[6],0,10),&out);printf("%d %" PRId64 "\n",r,out);return 0;}
