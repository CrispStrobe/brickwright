#pragma once

// Keep the controller available on the ESP32 access point without internet.
const char controlPage[] PROGMEM = R"HTML(<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Brickwright Technic Remote</title>
<style>
  :root { color-scheme: dark; font: 1rem system-ui; background: #171b20; color: #f0f3f5; }
  body { max-width: 32rem; margin: auto; padding: 1rem; }
  h1 { font-size: 1.5rem; }
  fieldset { margin: 0.75rem 0; border: 1px solid #68737d; border-radius: 0.5rem; }
  button { font: inherit; color: inherit; background: #2e3946; padding: 0.75rem; border: 1px solid #8594a2;
    border-radius: 0.4rem; min-height: 3rem; touch-action: none; user-select: none; }
  button:active { background: #44617b; }
  button:disabled { opacity: 0.5; }
  .directions { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
  #stop { margin-top: 0.75rem; width: 100%; background: #8e2738; }
  label:not([hidden]) { display: flex; gap: 0.75rem; align-items: center; }
</style>
<h1>Brickwright Technic Remote</h1>
<p id="status" role="status">Connecting to the controller…</p>
<button id="bind" hidden>Bind MK 4.0</button>
<main id="controls"></main>
<label id="power" hidden>Motor power <input id="speed" type="range" min="1" max="7" value="3"></label>
<button id="stop" type="button" disabled>Stop all</button>
<script>
  const status = document.querySelector('#status');
  const controls = document.querySelector('#controls');
  const bind = document.querySelector('#bind');
  const stop = document.querySelector('#stop');
  const speed = document.querySelector('#speed');
  const headers = {'X-Brickwright-Control': '1'};
  const held = new Map();
  let count = 0;
  let ready = false;
  let sending = false;
  let dirty = false;
  let interrupted = false;
  let readyMessage = '';

  function releaseAll() {
    held.clear();
    dirty = true;
    send();
  }

  async function send() {
    if (!ready || sending || (!dirty && !held.size)) return;
    sending = true;
    dirty = false;
    const values = Array(count).fill(0);
    for (const {axis, direction} of held.values()) values[axis] = direction * Number(speed.value);
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 350);
    try {
      const response = await fetch('/drive', {
        method: 'POST', headers, body: String.fromCharCode(...values.map(value => 72 + value)),
        signal: request.signal
      });
      if (!response.ok) throw new Error('Controller refused the command');
      if (interrupted) status.textContent = readyMessage;
      interrupted = false;
    } catch (error) {
      held.clear();
      dirty = true;
      interrupted = true;
      status.textContent = 'Control link interrupted. Release the controls and try again.';
    } finally {
      clearTimeout(timeout);
      sending = false;
    }
  }

  function addAxis([label, positive, negative], axis) {
    const field = document.createElement('fieldset');
    field.innerHTML = '<legend></legend><div class="directions"></div>';
    field.querySelector('legend').textContent = label;
    const directions = field.querySelector('.directions');
    for (const [direction, name] of [[1, positive], [-1, negative]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.disabled = !ready;
      const press = key => {
        if (!ready) return;
        held.set(key, {axis, direction});
        dirty = true;
        send();
      };
      const release = key => {
        if (!held.delete(key)) return;
        dirty = true;
        send();
      };
      button.onpointerdown = event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        press(event.pointerId);
      };
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(event, e => release(e.pointerId));
      }
      button.onkeydown = event => {
        if (![' ', 'Enter'].includes(event.key)) return;
        event.preventDefault();
        if (!event.repeat) press(button);
      };
      button.onkeyup = event => {
        if ([' ', 'Enter'].includes(event.key)) release(button);
      };
      button.onblur = () => release(button);
      directions.append(button);
    }
    controls.append(field);
  }

  function enable(message) {
    ready = true;
    readyMessage = message;
    status.textContent = message;
    for (const button of controls.querySelectorAll('button')) button.disabled = false;
    stop.disabled = false;
  }

  bind.onclick = async () => {
    releaseAll();
    ready = false;
    stop.disabled = true;
    bind.disabled = true;
    for (const button of controls.querySelectorAll('button')) button.disabled = true;
    status.textContent = 'Sending the bind signal…';
    try {
      const response = await fetch('/bind', {method: 'POST', headers});
      if (!response.ok) throw new Error();
      for (let attempt = 0; attempt < 20; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 150));
        const check = await fetch('/ready', {cache: 'no-store'});
        if (check.ok && await check.text() === 'yes') {
          enable('Bind signal sent. Hold a port button to test it.');
          return;
        }
      }
      throw new Error();
    } catch (error) {
      status.textContent = 'Could not send the bind signal. Try again.';
    } finally {
      bind.disabled = false;
    }
  };
  stop.onclick = releaseAll;
  window.addEventListener('blur', releaseAll);
  window.addEventListener('pagehide', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  setInterval(send, 100);

  fetch('/profile').then(async response => {
    if (!response.ok) throw new Error();
    const profile = await response.text();
    if (profile === 'cada') {
      const axes = [
        ['Drive', 'Forward', 'Reverse'], ['Steering', 'Right', 'Left'],
        ['Boom lift', 'Up', 'Down'], ['Boom extension', 'Extend', 'Retract'],
        ['Bucket', 'Tilt up', 'Tilt down']
      ];
      count = axes.length;
      axes.forEach(addAxis);
      enable('Hold a button to operate the handset.');
    } else if (profile === 'servo360') {
      const wheels = ['Left wheel', 'Right wheel'].map(wheel => [wheel, 'Forward', 'Reverse']);
      count = wheels.length;
      wheels.forEach(addAxis);
      document.querySelector('#power').hidden = false;
      enable('Hold the wheel controls to drive the servo rover.');
    } else if (profile === 'mk40') {
      const axes = ['A', 'B', 'C', 'D'].map(port => ['Port ' + port, 'Forward', 'Reverse']);
      count = axes.length;
      axes.forEach(addAxis);
      bind.hidden = false;
      document.querySelector('#power').hidden = false;
      status.textContent = 'Power on the MK 4.0 box and tap Bind.';
    } else {
      throw new Error();
    }
  }).catch(() => { status.textContent = 'Could not load the controller. Reload to try again.'; });
</script>
</html>
)HTML";
