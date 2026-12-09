// Browser-host lifecycle controller. Tokens are host-owned object identities.
// The scheduler and worker deliver callbacks asynchronously; no guest can call this API.
export function createRunController({createWorker, schedule, cancel, publish}) {
  let active = null, hidden = false, message = 'Ready';
  const render = () => publish({message, disabled: hidden || active !== null});
  function finish(ticket, next) {
    if (active !== ticket) return;
    active = null;
    cancel(ticket.deadline);
    ticket.worker.terminate();
    message = next;
    render();
  }
  function start() {
    if (hidden || active) return;
    let worker;
    try { worker = createWorker(); }
    catch { message = 'Execution unavailable'; render(); return; }
    const ticket = {worker, deadline: null};
    active = ticket;
    message = 'Running';
    ticket.deadline = schedule(() => finish(ticket, 'Execution timed out'), 5000);
    worker.onmessage = ({data}) => {
      let valid = false;
      if (typeof data === 'string' && /^(?:0|-?[1-9][0-9]{0,18})$/.test(data)) {
        const n = BigInt(data);
        valid = n >= -(1n << 63n) && n <= (1n << 63n) - 1n;
      }
      finish(ticket, valid ? data : 'Execution failed');
    };
    worker.onerror = worker.onmessageerror = () => finish(ticket, 'Execution failed');
    render();
  }
  function hide() {
    hidden = true;
    if (active) finish(active, 'Stopped');
    else render();
  }
  function show() { hidden = false; render(); }
  render();
  return Object.freeze({start, hide, show});
}
