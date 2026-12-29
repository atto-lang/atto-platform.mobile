import { createRunController } from './controller.mjs';
const output = document.getElementById('status');
const button = document.getElementById('run');
const controller = createRunController({
  createWorker: () => new Worker('./worker.mjs', {type:'module'}),
  schedule: (fn, ms) => setTimeout(fn, ms),
  cancel: id => clearTimeout(id),
  publish: ({message, disabled}) => {
    output.textContent = message;
    button.disabled = disabled;
  }
});
button.addEventListener('click', controller.start);
addEventListener('pagehide', controller.hide);
addEventListener('pageshow', controller.show);
