const output = document.getElementById('status');
const button = document.getElementById('run');
let active = null;
function stop(worker, message) {
  if (active !== worker) return;
  active = null;
  clearTimeout(worker.deadline);
  worker.terminate();
  output.textContent = message;
  button.disabled = false;
}
button.addEventListener('click', () => {
  if (active) return;
  button.disabled = true;
  output.textContent = 'Running';
  let worker;
  try { worker = new Worker('./worker.mjs', {type:'module'}); }
  catch { button.disabled = false; output.textContent = 'Execution unavailable'; return; }
  active = worker;
  worker.deadline = setTimeout(() => stop(worker, 'Execution timed out'), 5000);
  worker.onmessage = ({data}) => stop(worker, typeof data === 'string' && /^-?(0|[1-9][0-9]{0,18})$/.test(data) ? data : 'Execution failed');
  worker.onerror = () => stop(worker, 'Execution failed');
  worker.onmessageerror = () => stop(worker, 'Execution failed');
});
addEventListener('pagehide', () => { if (active) stop(active, 'Stopped'); });
