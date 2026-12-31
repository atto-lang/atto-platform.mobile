#include <stdint.h>
#include <string.h>
#include <sqlite3.h>
#ifdef EF_TEST
#include <unistd.h>
extern int ef_fault;
#endif
/* Trusted service: fixed domain and one resource. Durable generation is a fence,
 * not authentication. Only SQLite-local effects are atomic with this check. */
enum { EF_ERROR=-1, EF_DENIED=0, EF_OK=1, EF_DUP=2 };
#define BOUND INT64_C(9007199254740991)
int ef_call(const char *path,const unsigned char domain[16],int64_t generation,int op,int64_t seq,int64_t delta,int64_t*out){
 if(!path||!domain||!out||generation<=0||op<0||op>1||seq<0||delta< -BOUND||delta>BOUND||(op==0&&(seq||delta))||(op==1&&!seq))return EF_ERROR;
 unsigned bits=0;for(unsigned i=0;i<16;i++)bits|=domain[i];if(!bits)return EF_ERROR;
 sqlite3 *db=0;sqlite3_stmt *s=0;int rc=EF_ERROR;int64_t g,n,v,last;
 if(sqlite3_open_v2(path,&db,SQLITE_OPEN_READWRITE,0)!=SQLITE_OK)goto end;
 if(sqlite3_busy_timeout(db,10000)!=SQLITE_OK||sqlite3_exec(db,"PRAGMA synchronous=FULL; BEGIN IMMEDIATE",0,0,0)!=SQLITE_OK)goto end;
 if(sqlite3_prepare_v2(db,"SELECT domain,generation,seq,value,last FROM fence WHERE id=1",-1,&s,0)!=SQLITE_OK||sqlite3_step(s)!=SQLITE_ROW)goto end;
 if(sqlite3_column_type(s,0)!=SQLITE_BLOB||sqlite3_column_bytes(s,0)!=16||memcmp(sqlite3_column_blob(s,0),domain,16)){rc=EF_DENIED;goto end;}
 for(int i=1;i<=4;i++)if(sqlite3_column_type(s,i)!=SQLITE_INTEGER)goto end;
 g=sqlite3_column_int64(s,1);n=sqlite3_column_int64(s,2);v=sqlite3_column_int64(s,3);last=sqlite3_column_int64(s,4);
 if(g<0||n<0||v< -BOUND||v>BOUND||last< -BOUND||last>BOUND||(!n&&last)||(!g&&n)||sqlite3_step(s)!=SQLITE_DONE)goto end;
 sqlite3_finalize(s);s=0;
 if(op==0){if(generation<g){rc=EF_DENIED;goto end;}if(generation==g){rc=EF_DUP;goto reply;}g=generation;n=0;last=0;}
 else {if(generation!=g){rc=EF_DENIED;goto end;}if(seq==n&&delta==last){rc=EF_DUP;goto reply;}if(n==INT64_MAX||seq!=n+1||v+delta< -BOUND||v+delta>BOUND){rc=EF_DENIED;goto end;}n=seq;v+=delta;last=delta;}
 if(sqlite3_prepare_v2(db,"UPDATE fence SET generation=?,seq=?,value=?,last=? WHERE id=1",-1,&s,0)!=SQLITE_OK||sqlite3_bind_int64(s,1,g)!=SQLITE_OK||sqlite3_bind_int64(s,2,n)!=SQLITE_OK||sqlite3_bind_int64(s,3,v)!=SQLITE_OK||sqlite3_bind_int64(s,4,last)!=SQLITE_OK||sqlite3_step(s)!=SQLITE_DONE||sqlite3_changes(db)!=1)goto end;
 sqlite3_finalize(s);s=0;
#ifdef EF_TEST
 if(ef_fault==1)_exit(71);
#endif
 rc=EF_OK;
reply:
 if(sqlite3_exec(db,"COMMIT",0,0,0)!=SQLITE_OK){rc=EF_ERROR;goto end;}
#ifdef EF_TEST
 if(ef_fault==2)_exit(72);
#endif
 *out=v;
end:
 sqlite3_finalize(s);if(db){if(!sqlite3_get_autocommit(db))sqlite3_exec(db,"ROLLBACK",0,0,0);sqlite3_close(db);}return rc;
}
