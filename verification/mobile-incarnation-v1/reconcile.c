/* Host-only query over the exact joint gate from batch 15. */
#ifdef RECONCILE_STANDALONE
#include "../mobile-unified-v1/unified.c"
#else
#include "../mobile-joint-v1/joint.c"
#endif
enum { R_UNKNOWN=0,R_LIVE=1,R_ACKED=2,R_REMOVED=3 };
/* Epoch is an allocation identity in this registry incarnation only.
 * REMOVED proves absence, NOT settlement, ownership, or successful close.
 * No use by guests; no query may cross a registry restart. */
int ur_reconcile(uint64_t e){
 if(!e)return U_BAD;
 if(!enter())return U_BUSY;
 if(e>high)return leave(R_UNKNOWN);
 URecord *p=find(e);
 return leave(!p?R_REMOVED:p->acked?R_ACKED:R_LIVE);
}
