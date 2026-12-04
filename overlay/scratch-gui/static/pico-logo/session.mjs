// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
import {PROTOCOL, normalizeLimits, byteLength, wireBytes, validNativeId, nextNativeId, validTurtle} from './protocol.mjs';

/** Parent ownership is the Stop boundary; the evaluator never handles Stop messages. */
export class LogoBrowserSession {
  constructor({workerFactory = (url, options) => new Worker(url, options),
    workerUrl = new URL('./worker.mjs', import.meta.url), limits = {},
    onEvent = () => {}, onState = () => {}} = {}) {
    this.limits = normalizeLimits(limits);
    this.workerFactory = workerFactory;
    this.workerUrl = workerUrl;
    this.onEvent = onEvent;
    this.onState = onState;
    this._owner = null;
    this._active = null;
    this._generation = 0;
    this._requestId = 0;
    this._disposed = false;
    this._state = 'idle';
    this.diagnostics = {rejectedMessages: 0, acceptedMessages: 0, terminatedWorkers: 0};
  }
  get state() { return this._state; }
  _stateChanged(state) {
    this._state = state;
    try { this.onState(state); } catch { /* An observer cannot break ownership. */ }
  }
  async run(source, {input = ''} = {}) {
    if (this._disposed) throw new Error('Logo session is disposed');
    if (this._active) throw new Error('Logo session is busy');
    if (typeof source !== 'string' || typeof input !== 'string') throw new TypeError('Source and input must be text');
    if (source.length > this.limits.sourceBytes || byteLength(source) > this.limits.sourceBytes) throw new RangeError('Source byte limit exceeded');
    if (input.length > this.limits.inputBytes || byteLength(input) > this.limits.inputBytes) throw new RangeError('Input byte limit exceeded');
    if (source.includes('\0') || input.includes('\0')) throw new TypeError('Embedded NUL is unsupported');
    if (this._requestId === Number.MAX_SAFE_INTEGER) throw new Error('Request identity exhausted');
    return new Promise(resolve => {
      const active = {requestId: ++this._requestId, nativeRunId: null, source, input, resolve,
        sent: false, nextSequence: 0, messages: 0, messageBytes: 0, turtleEvents: 0, outputBytes: 0, timer: null};
      this._active = active;
      try {
        if (!this._owner) this._createWorker();
        if (this._owner?.ready) this._sendRun();
      } catch (error) {
        this._finish('error', {reason: 'worker-start', message: String(error.message).slice(0, 512)}, true);
      }
    });
  }
  _createWorker() {
    if (this._generation === Number.MAX_SAFE_INTEGER) throw new Error('Worker identity exhausted');
    const worker = this.workerFactory(this.workerUrl, {type: 'module', name: 'pico-logo'});
    const owner = {worker, generation: ++this._generation, ready: false, lastNativeId: '0:0', timer: null};
    this._owner = owner;
    owner.message = event => this._receive(owner, event.data);
    owner.error = event => {
      if (this._owner !== owner) return;
      event.preventDefault?.();
      this._finish('error', {reason: 'worker-error', message: 'Local Logo package could not execute: ' + String(event.message || 'worker error').slice(0, 400)}, true);
    };
    worker.addEventListener('message', owner.message);
    worker.addEventListener('error', owner.error);
    worker.addEventListener('messageerror', owner.error);
    owner.timer = setTimeout(() => {
      if (this._owner === owner) this._finish('error', {reason: 'startup-timeout', message: 'Local Logo package did not initialize'}, true);
    }, this.limits.initTimeoutMs);
    this._stateChanged('loading');
    if (this._owner !== owner || !this._active) return;
    worker.postMessage({protocol: PROTOCOL, type: 'init', generation: owner.generation, limits: this.limits});
  }
  _sendRun() {
    const active = this._active;
    const owner = this._owner;
    if (!active || active.sent || !owner?.ready) return;
    active.sent = true;
    if (this.limits.timeoutMs) active.timer = setTimeout(() => {
      if (this._active === active) this._finish('limit', {reason: 'parent-timeout'}, true);
    }, this.limits.timeoutMs);
    this._stateChanged('running');
    if (this._active !== active || this._owner !== owner) return;
    owner.worker.postMessage({protocol: PROTOCOL, type: 'run', generation: owner.generation,
      requestId: active.requestId, source: active.source, input: active.input});
    active.source = active.input = '';
  }
  _reject() { this.diagnostics.rejectedMessages++; }
  _receive(owner, message) {
    if (this._disposed || this._owner !== owner || !message || message.protocol !== PROTOCOL ||
      message.generation !== owner.generation) { this._reject(); return; }
    if (!owner.ready) {
      if (message.requestId !== 0 || message.nativeRunId !== null) { this._reject(); return; }
      if (message.type === 'fatal') {
        this._finish('error', {reason: 'package-load', message: String(message.message).slice(0, 512)}, true);
      } else if (message.type === 'ready') {
        clearTimeout(owner.timer);
        owner.ready = true;
        try { this._sendRun(); } catch (error) {
          this._finish('error', {reason: 'worker-send', message: String(error.message).slice(0, 512)}, true);
        }
      } else this._reject();
      return;
    }
    const active = this._active;
    if (!active || message.requestId !== active.requestId) { this._reject(); return; }
    // A loader/allocation failure may occur before the native session begins.
    if (message.type === 'failure' && active.nativeRunId === null && message.nativeRunId === null) {
      this._finish('error', {reason: 'before-native-run', message: String(message.message).slice(0, 512)}, true);
      return;
    }
    if (!validNativeId(message.nativeRunId)) { this._reject(); return; }
    if (message.type === 'begin') {
      if (active.nativeRunId !== null || message.nativeRunId !== nextNativeId(owner.lastNativeId)) { this._reject(); return; }
    } else if (active.nativeRunId === null || message.nativeRunId !== active.nativeRunId) { this._reject(); return; }
    if (message.sequence !== active.nextSequence) { this._reject(); return; }
    let bytes;
    try { bytes = wireBytes(message); } catch { this._finish('error', {reason: 'invalid-message'}, true); return; }
    if (++active.messages > this.limits.maxMessages || (active.messageBytes += bytes) > this.limits.maxMessageBytes) {
      this._finish('limit', {reason: 'parent-message-budget'}, true); return;
    }
    active.nextSequence++;
    this.diagnostics.acceptedMessages++;
    if (message.type === 'begin') {
      active.nativeRunId = message.nativeRunId;
      owner.lastNativeId = message.nativeRunId;
      return;
    }
    if (message.type === 'events') {
      if (!Array.isArray(message.events) || message.events.length > this.limits.batchEvents || bytes > this.limits.batchBytes) {
        this._finish('error', {reason: 'invalid-event-batch'}, true); return;
      }
      for (const event of message.events) {
        if (event?.kind === 'turtle' && validTurtle(event.event)) {
          if (++active.turtleEvents > this.limits.turtleEvents) { this._finish('limit', {reason: 'parent-turtle-budget'}, true); return; }
        } else if ((event?.kind === 'stdout' || event?.kind === 'stderr') && typeof event.text === 'string' &&
          Number.isSafeInteger(event.bytes) && event.bytes === byteLength(event.text)) {
          active.outputBytes += event.bytes;
          if (active.outputBytes > this.limits.outputBytes) { this._finish('limit', {reason: 'parent-output-budget'}, true); return; }
        } else { this._finish('error', {reason: 'invalid-event'}, true); return; }
        try { this.onEvent({...event, generation: owner.generation, requestId: active.requestId, nativeRunId: active.nativeRunId}); }
        catch (error) {
          if (this._active === active && this._owner === owner) this._finish('error', {reason: 'event-handler', message: String(error.message).slice(0, 512)}, true);
          return;
        }
        if (this._active !== active || this._owner !== owner) return;
      }
      return;
    }
    if (message.type === 'result' && message.result && ['ok', 'error', 'cancelled', 'limit'].includes(message.result.status)) {
      this._finish(message.result.status, {...message.result, messages: active.messages, messageBytes: active.messageBytes,
        deliveredTurtleEvents: active.turtleEvents, deliveredOutputBytes: active.outputBytes}, message.result.retireWorker === true);
    } else this._finish('error', {reason: 'invalid-result'}, true);
  }
  _retireWorker() {
    const owner = this._owner;
    this._owner = null; // Invalidate captured callbacks before terminate/remove.
    if (!owner) return;
    clearTimeout(owner.timer);
    owner.worker.removeEventListener('message', owner.message);
    owner.worker.removeEventListener('error', owner.error);
    owner.worker.removeEventListener('messageerror', owner.error);
    owner.worker.terminate();
    this.diagnostics.terminatedWorkers++;
  }
  _finish(status, details = {}, retire = false) {
    const active = this._active;
    const generation = this._owner?.generation ?? this._generation;
    this._active = null;
    if (active) clearTimeout(active.timer);
    if (retire) this._retireWorker();
    if (active) active.resolve({...details, status, generation, requestId: active.requestId, nativeRunId: active.nativeRunId});
    this._stateChanged(this._disposed ? 'disposed' : 'idle');
  }
  stop() {
    if (!this._active) return false;
    this._finish('cancelled', {reason: 'stopped'}, true);
    return true;
  }
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.onEvent = () => {};
    this.onState = () => {};
    this._finish('cancelled', {reason: 'disposed'}, true);
  }
}
