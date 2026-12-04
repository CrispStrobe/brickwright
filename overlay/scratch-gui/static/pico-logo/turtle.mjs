// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
import {validTurtle} from './protocol.mjs';

export class TurtleCanvas {
  constructor(canvas, overlay) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.context = canvas.getContext('2d');
    this.pose = {x: 0, y: 0, heading: 0, visible: true};
    this.clear(0);
  }
  colour(value) { return '#' + value.toString(16).padStart(6, '0'); }
  clear(colour) {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.canvas.style.backgroundColor = this.colour(colour);
    this.drawPose();
  }
  drawPose() {
    const context = this.overlay.getContext('2d');
    context.clearRect(0, 0, this.overlay.width, this.overlay.height);
    if (!this.pose.visible) return;
    context.save();
    context.translate(this.overlay.width / 2 + this.pose.x, this.overlay.height / 2 - this.pose.y);
    context.rotate(this.pose.heading * Math.PI / 180);
    context.beginPath();
    context.moveTo(0, -9);
    context.lineTo(6, 6);
    context.lineTo(0, 3);
    context.lineTo(-6, 6);
    context.closePath();
    context.fillStyle = '#6ee7b7';
    context.fill();
    context.strokeStyle = '#111827';
    context.stroke();
    context.restore();
  }
  apply(event) {
    if (!validTurtle(event)) throw new Error('Unsupported turtle event');
    if (event.type === 'clear') this.clear(event.colour);
    else if (event.type === 'background') this.canvas.style.backgroundColor = this.colour(event.colour);
    else if (event.type === 'turtle') { this.pose = event; this.drawPose(); }
    else {
      const context = this.context;
      context.beginPath();
      context.moveTo(this.canvas.width / 2 + event.x1, this.canvas.height / 2 - event.y1);
      context.lineTo(this.canvas.width / 2 + event.x2, this.canvas.height / 2 - event.y2);
      context.strokeStyle = this.colour(event.colour);
      context.lineWidth = event.width;
      context.lineCap = 'butt';
      context.stroke();
    }
  }
}
