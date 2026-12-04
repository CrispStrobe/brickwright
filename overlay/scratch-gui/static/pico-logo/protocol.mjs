// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
export const PROTOCOL = 1;
export const CONTROL_RESERVE = 2048;
export const DEFAULT_LIMITS = Object.freeze({
  sourceBytes: 65536, inputBytes: 16384, outputBytes: 65536,
  turtleEvents: 4096, maxMessages: 256, maxMessageBytes: 524288,
  batchEvents: 32, batchBytes: 8192, maxPolls: 1000000,
  maxElapsedMs: 10000, timeoutMs: 15000, initTimeoutMs: 15000,
});
const ranges = {
  sourceBytes: [1, 1048576], inputBytes: [0, 1048576], outputBytes: [1, 1048576],
  turtleEvents: [1, 50000], maxMessages: [3, 1024], maxMessageBytes: [4096, 8388608],
  batchEvents: [1, 256], batchBytes: [512, 16384], maxPolls: [0, 100000000],
  maxElapsedMs: [0, 60000], timeoutMs: [0, 120000], initTimeoutMs: [1, 120000],
};
export function normalizeLimits(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Invalid limits');
  const result = {...DEFAULT_LIMITS};
  for (const [key, value] of Object.entries(options)) {
    const range = ranges[key];
    if (!range || !Number.isSafeInteger(value) || value < range[0] || value > range[1]) {
      throw new RangeError('Invalid ' + key + ' limit');
    }
    result[key] = value;
  }
  return Object.freeze(result);
}
const encoder = new TextEncoder();
export const byteLength = text => encoder.encode(text).byteLength;
export const wireBytes = message => byteLength(JSON.stringify(message));
export function validNativeId(id) {
  if (typeof id !== 'string' || !/^(0|[1-9]\d{0,9}):(0|[1-9]\d{0,9})$/.test(id)) return false;
  const [hi, lo] = id.split(':').map(Number);
  return hi <= 0xffffffff && lo <= 0xffffffff && (hi !== 0 || lo !== 0);
}
export function nextNativeId(id = '0:0') {
  const [hi, lo] = id.split(':').map(Number);
  if (lo < 0xffffffff) return hi + ':' + (lo + 1);
  if (hi < 0xffffffff) return (hi + 1) + ':0';
  throw new RangeError('Native run ID exhausted');
}
export function validTurtle(event) {
  if (!event || typeof event !== 'object') return false;
  const finite = (...keys) => keys.every(key => Number.isFinite(event[key]) && Math.abs(event[key]) <= 1e9);
  const colour = Number.isInteger(event.colour) && event.colour >= 0 && event.colour <= 0xffffff;
  if (event.type === 'clear' || event.type === 'background') return colour;
  if (event.type === 'line') return finite('x1', 'y1', 'x2', 'y2') && colour &&
    Number.isInteger(event.width) && event.width >= 1 && event.width <= 255 && event.pen === 1;
  if (event.type === 'turtle') return finite('x', 'y', 'heading') && typeof event.visible === 'boolean';
  return false;
}

/** Bounds total outstanding postMessage traffic even while C cannot receive ACKs. */
export class RunChannel {
  constructor(limits, identity, send) {
    this.limits = limits;
    this.identity = identity;
    this.send = send;
    this.sequence = 0;
    this.messages = 0;
    this.bytes = 0;
    this.pending = [];
    this.reason = null;
  }
  envelope(type, payload = {}) {
    return {protocol: PROTOCOL, ...this.identity, type, sequence: this.sequence, ...payload};
  }
  post(message) {
    this.bytes += wireBytes(message);
    this.messages++;
    this.sequence++;
    this.send(message);
  }
  begin(nativeRunId) {
    if (!validNativeId(nativeRunId)) throw new Error('Invalid native run ID');
    this.identity.nativeRunId = nativeRunId;
    this.post(this.envelope('begin'));
  }
  append(event) {
    if (this.reason) return false;
    const candidate = this.envelope('events', {events: [...this.pending, event]});
    if (this.pending.length && (this.pending.length >= this.limits.batchEvents ||
      wireBytes(candidate) > this.limits.batchBytes)) {
      if (!this.flush()) return false;
    }
    const single = this.envelope('events', {events: [event]});
    if (wireBytes(single) > this.limits.batchBytes) {
      this.reason = 'event-size';
      return false;
    }
    this.pending.push(event);
    if (this.pending.length >= this.limits.batchEvents) return this.flush();
    return true;
  }
  flush() {
    if (this.reason) return false;
    if (!this.pending.length) return true;
    const message = this.envelope('events', {events: this.pending});
    if (this.messages + 1 > this.limits.maxMessages - 1) this.reason = 'message-count';
    else if (this.bytes + wireBytes(message) > this.limits.maxMessageBytes - CONTROL_RESERVE) this.reason = 'message-bytes';
    if (this.reason) { this.pending = []; return false; }
    this.pending = [];
    this.post(message);
    return true;
  }
  finish(result) {
    this.flush();
    this.pending = [];
    if (this.reason) result = {...result, status: 'limit', reason: this.reason};
    const message = this.envelope('result', {result});
    if (wireBytes(message) > CONTROL_RESERVE || this.messages + 1 > this.limits.maxMessages ||
      this.bytes + wireBytes(message) > this.limits.maxMessageBytes) throw new Error('Control message exceeds reserved budget');
    this.post(message);
  }
}
