// Host-only reference. Tokens are never passed to guest code; adapters keep them.
const known = new Set(['network','storage','camera','location','sensor']);
const states = new Set(['foreground','background','suspended','terminated']);
export function createHostGate({capacity,grants}) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 256 ||
      !Array.isArray(grants) || Array.from(grants).some(g=>!known.has(g))) throw Error('invalid host gate configuration');
  const allowed = new Set(grants), pending = new Map();
  let phase='foreground', next=0;
  function cancelWhere(predicate) {
    const ids=[];
    for (const [id,token] of pending) if(predicate(token)){pending.delete(id);ids.push(id);}
    return Object.freeze(ids);
  }
  function issue(capability) {
    if (phase!=='foreground' || !allowed.has(capability) || pending.size>=capacity || next>=Number.MAX_SAFE_INTEGER) return null;
    const token=Object.freeze({id:next++,capability});
    pending.set(token.id,token);
    return token;
  }
  function finish(token) {
    if (phase!=='foreground' || !token || pending.get(token.id)!==token) return false;
    pending.delete(token.id);
    return true;
  }
  function transition(target) {
    if (!states.has(target) || (phase==='terminated' && target!==phase)) return null;
    phase=target;
    return phase==='foreground' ? Object.freeze([]) : cancelWhere(()=>true);
  }
  function revoke(capability) {
    if (!known.has(capability)) return null;
    allowed.delete(capability);
    return cancelWhere(t=>t.capability===capability);
  }
  const snapshot=()=>Object.freeze({phase,next,pending:pending.size,grants:Object.freeze([...allowed].sort())});
  return Object.freeze({issue,finish,transition,revoke,snapshot});
}
