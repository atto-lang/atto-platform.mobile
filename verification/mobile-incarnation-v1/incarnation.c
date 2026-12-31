#include "incarnation.h"
#include <sqlite3.h>
#include <string.h>
/* Host startup only. Missing store, wrong domain, exhaustion, and ambiguous commit fail closed.
 * Store must be provisioned once and not restored/cloned while identities remain valid. */
#ifdef INC_TEST
#include <unistd.h>
extern int inc_fault;
#endif
int inc_allocate(const char *path,const unsigned char domain[16],Incarnation *out){
 if(!path||!domain||!out)return -1;
 unsigned char bits=0;for(int i=0;i<16;i++)bits|=domain[i];if(!bits)return -1;
 sqlite3 *db=0;sqlite3_stmt *s=0;int ok=-1;sqlite3_int64 high=0;
 if(sqlite3_open_v2(path,&db,SQLITE_OPEN_READWRITE,0)!=SQLITE_OK)goto end;
 if(sqlite3_busy_timeout(db,10000)!=SQLITE_OK)goto end;
 if(sqlite3_exec(db,"PRAGMA synchronous=FULL; BEGIN IMMEDIATE;",0,0,0)!=SQLITE_OK)goto end;
 if(sqlite3_prepare_v2(db,"SELECT domain, high FROM incarnation WHERE id=1",-1,&s,0)!=SQLITE_OK)goto end;
 if(sqlite3_step(s)!=SQLITE_ROW||sqlite3_column_type(s,0)!=SQLITE_BLOB||sqlite3_column_bytes(s,0)!=16||memcmp(sqlite3_column_blob(s,0),domain,16)||sqlite3_column_type(s,1)!=SQLITE_INTEGER)goto end;
 high=sqlite3_column_int64(s,1);if(high<0||high==INC_MAX||sqlite3_step(s)!=SQLITE_DONE)goto end;
 sqlite3_finalize(s);s=0;
 if(sqlite3_prepare_v2(db,"UPDATE incarnation SET high=? WHERE id=1 AND high=?",-1,&s,0)!=SQLITE_OK)goto end;
 if(sqlite3_bind_int64(s,1,high+1)!=SQLITE_OK||sqlite3_bind_int64(s,2,high)!=SQLITE_OK||sqlite3_step(s)!=SQLITE_DONE||sqlite3_changes(db)!=1)goto end;
 sqlite3_finalize(s);s=0;
#ifdef INC_TEST
 if(inc_fault==1)_exit(71);
#endif
 if(sqlite3_exec(db,"COMMIT",0,0,0)!=SQLITE_OK)goto end;
#ifdef INC_TEST
 if(inc_fault==2)_exit(72);
#endif
 memcpy(out->domain,domain,16);out->generation=(uint64_t)(high+1);ok=1;
end:
 sqlite3_finalize(s);if(db){if(!sqlite3_get_autocommit(db))sqlite3_exec(db,"ROLLBACK",0,0,0);sqlite3_close(db);}return ok;
}
