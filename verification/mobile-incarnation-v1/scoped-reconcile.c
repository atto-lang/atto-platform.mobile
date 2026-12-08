/* Query-only host adapter. Bind once before exposing resource operations.
 * Registry restart creates a fresh process (or Wasm instance), with new durable incarnation. */
#define RECONCILE_STANDALONE
#include "reconcile.c"
#include "incarnation.h"
static Incarnation current_inc;
static int bound;
int inc_bind(const Incarnation *x){
 if(!x||!x->generation||x->generation>INC_MAX)return U_BAD;
 unsigned char bits=0;for(unsigned i=0;i<16;i++)bits|=x->domain[i];if(!bits)return U_BAD;
 if(!enter())return U_BUSY;
 if(bound||high)return leave(U_DENIED);
 for(unsigned i=0;i<16;i++)current_inc.domain[i]=x->domain[i];current_inc.generation=x->generation;bound=1;return leave(U_OK);
}
/* -3 = foreign incarnation; cannot infer absence or settlement. */
int inc_query(const Incarnation *x,uint64_t e){
 if(!x||!e||!x->generation||x->generation>INC_MAX)return U_BAD;
 if(!enter())return U_BUSY;
 if(!bound)return leave(U_DENIED);
 if(x->generation!=current_inc.generation)return leave(-3);
 for(unsigned i=0;i<16;i++)if(x->domain[i]!=current_inc.domain[i])return leave(-3);
 if(e>high)return leave(R_UNKNOWN);
 URecord *p=find(e);
 return leave(!p?R_REMOVED:p->acked?R_ACKED:R_LIVE);
}
