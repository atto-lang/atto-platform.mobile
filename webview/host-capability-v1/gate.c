#include <stdint.h>
#define LIMIT UINT64_C(9007199254740991)
#define NONE UINT64_MAX
#define N 256u
/* Host-only serialized reference. Owner generations must be unique across
 * live/recreated gates. Never accept guest-supplied owner or ticket fields. */
typedef struct { uint64_t id; uint32_t cap; } Entry;
typedef struct { uint64_t owner,next; uint32_t phase,grants,capacity,size,removed; Entry q[N]; uint64_t cancelled[N]; } Gate;
static uint64_t last_owner;
static Gate gates[2]; /* test adapter, not a production global registry */
static Gate *get(uint32_t slot) { return slot<2 && gates[slot].owner ? &gates[slot] : 0; }
int gate_init(uint32_t slot,uint64_t owner,uint32_t capacity,uint32_t grants) {
  if(slot>=2 || !owner || owner<=last_owner || !capacity || capacity>N || (grants&~31u)) return 0;
  Gate *g=&gates[slot]; last_owner=owner;g->owner=owner;g->next=0;g->phase=0;g->grants=grants;g->capacity=capacity;g->size=0;g->removed=0;return 1;
}
uint64_t gate_issue(uint32_t slot,uint32_t cap) {
  Gate *g=get(slot);
  if(!g || cap>=5 || g->phase || !(g->grants&(1u<<cap)) || g->size>=g->capacity || g->next>=LIMIT) return NONE;
  uint64_t id=g->next++;g->q[g->size++]=(Entry){id,cap};return id;
}
int gate_finish(uint32_t slot,uint64_t owner,uint64_t id) {
  Gate *g=get(slot);if(!g || g->phase || owner!=g->owner) return 0;
  for(uint32_t i=0;i<g->size;i++) if(g->q[i].id==id){for(uint32_t j=i+1;j<g->size;j++)g->q[j-1]=g->q[j];g->size--;return 1;}
  return 0;
}
int gate_transition(uint32_t slot,uint32_t phase) {
  Gate *g=get(slot);if(!g || phase>3 || (g->phase==3 && phase!=3))return -1;
  g->phase=phase;g->removed=phase?g->size:0;
  for(uint32_t i=0;i<g->removed;i++)g->cancelled[i]=g->q[i].id;
  if(phase)g->size=0;return (int)g->removed;
}
int gate_revoke(uint32_t slot,uint32_t cap) {
  Gate *g=get(slot);if(!g || cap>=5)return -1;
  g->grants&=~(1u<<cap);uint32_t old=g->size,w=0;
  g->removed=0;
  for(uint32_t i=0;i<old;i++)if(g->q[i].cap!=cap)g->q[w++]=g->q[i];else g->cancelled[g->removed++]=g->q[i].id;
  g->size=w;return (int)(old-w);
}
uint64_t gate_cancelled(uint32_t slot,uint32_t i){Gate *g=get(slot);return g&&i<g->removed?g->cancelled[i]:NONE;}
uint32_t gate_pending(uint32_t slot){Gate *g=get(slot);return g?g->size:UINT32_MAX;}
uint64_t gate_next(uint32_t slot){Gate *g=get(slot);return g?g->next:NONE;}
uint32_t gate_phase(uint32_t slot){Gate *g=get(slot);return g?g->phase:UINT32_MAX;}
uint32_t gate_grants(uint32_t slot){Gate *g=get(slot);return g?g->grants:UINT32_MAX;}
