// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
import {LogoBrowserSession} from './session.mjs';
import {TurtleCanvas} from './turtle.mjs';

const element = id => document.getElementById(id);
const source = element('source');
const input = element('input');
const output = element('output');
const errors = element('errors');
const status = element('status');
const turtle = new TurtleCanvas(element('canvas'), element('turtle'));
const initialSource = source.value;
let session;
let viewGeneration = 0;
let runSequence = 0;

function createSession() {
  const view = ++viewGeneration;
  return new LogoBrowserSession({
    onState(state) {
      if (view !== viewGeneration) return;
      status.dataset.state = state;
      status.textContent = {idle: 'Ready', loading: 'Loading…', running: 'Running…', disposed: 'Disposed'}[state];
      element('run').disabled = state === 'loading' || state === 'running';
      element('stop').disabled = state !== 'loading' && state !== 'running';
      element('square').disabled = element('run').disabled;
    },
    onEvent(event) {
      if (view !== viewGeneration) return;
      if (event.kind === 'turtle') turtle.apply(event.event);
      else {
        const target = event.kind === 'stderr' ? errors : output;
        target.textContent += event.text;
        target.scrollTop = target.scrollHeight;
      }
    },
  });
}
session = createSession();
element('run').addEventListener('click', async () => {
  const owned = session;
  const view = viewGeneration;
  const run = ++runSequence;
  delete status.dataset.result;
  output.textContent = errors.textContent = '';
  try {
    const result = await owned.run(source.value, {input: input.value});
    if (view !== viewGeneration || run !== runSequence) return;
    status.textContent = {ok: 'Complete', error: 'Error', cancelled: 'Stopped', limit: 'Limit reached'}[result.status];
    status.dataset.result = result.status;
    if (result.message) errors.textContent += result.message + '\n';
    if (result.status === 'limit') errors.textContent += 'Execution stopped at the ' + result.reason + ' limit.\n';
  } catch (error) {
    if (view !== viewGeneration || run !== runSequence) return;
    status.textContent = 'Error';
    errors.textContent = String(error.message);
  }
});
element('stop').addEventListener('click', () => session.stop());
element('square').addEventListener('click', () => { source.value = initialSource; });
element('clear-output').addEventListener('click', () => { output.textContent = errors.textContent = ''; });
function route() {
  const about = location.hash === '#about';
  element('workspace').hidden = about;
  element('about').hidden = !about;
  element('about-link').hidden = about;
  session.dispose();
  ++viewGeneration;
  if (!about) {
    session = createSession();
    status.dataset.state = 'idle';
    status.textContent = 'Ready';
    element('run').disabled = false;
    element('stop').disabled = true;
    element('square').disabled = false;
  }
}
window.addEventListener('hashchange', route);
window.addEventListener('pagehide', () => { session.dispose(); ++viewGeneration; });
window.addEventListener('pageshow', event => { if (event.persisted) route(); });
if (location.hash === '#about') route();
