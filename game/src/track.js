import { CONTROL_POINTS, WALL, clamp, angleDelta } from './config.js';

function spline(a, b, c, d, t, axis) {
  return b[axis] + 0.5 * t * (
    c[axis] - a[axis] + t * (2*a[axis] - 5*b[axis] + 4*c[axis] - d[axis] +
    t * (3*b[axis] - a[axis] - 3*c[axis] + d[axis]))
  );
}

export class Track {
  constructor() {
    const count = CONTROL_POINTS.length;
    const control = (i) => CONTROL_POINTS[(i + count) % count];
    this.points = CONTROL_POINTS.flatMap((_, i) => Array.from({ length: 16 }, (_, j) => {
      const args = [control(i-1), control(i), control(i+1), control(i+2), j/16];
      return { x: spline(...args, 0), y: spline(...args, 1) };
    }));
    this.length = 0;
    for (const [i, p] of this.points.entries()) {
      const next = this.points[(i + 1) % this.points.length];
      p.dx = next.x - p.x;
      p.dy = next.y - p.y;
      p.length = Math.hypot(p.dx, p.dy);
      p.s = this.length;
      p.angle = Math.atan2(p.dy, p.dx);
      this.length += p.length;
    }
    this.checkpoints = [0.19, 0.39, 0.59, 0.80].map((part) => part * this.length);
    this.minimap = this.points.filter((_, i) => i % 4 === 0);
  }

  wrap(s) {
    return ((s % this.length) + this.length) % this.length;
  }

  sample(s, offset = 0) {
    s = this.wrap(s);
    let low = 0;
    let high = this.points.length;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (this.points[mid].s <= s) low = mid;
      else high = mid;
    }
    const p = this.points[low];
    const t = (s - p.s) / p.length;
    return {
      x: p.x + p.dx*t - Math.sin(p.angle)*offset,
      y: p.y + p.dy*t + Math.cos(p.angle)*offset,
      angle: p.angle,
    };
  }

  project(x, y, previous = null) {
    let best = null;
    let distance2 = Infinity;
    const count = this.points.length;
    const start = previous === null ? 0 : previous - 17;
    const end = previous === null ? count : previous + 18;
    for (let i = start; i < end; i++) {
      const index = (i + count) % count;
      const p = this.points[index];
      const t = clamp(((x-p.x)*p.dx + (y-p.y)*p.dy) / (p.length*p.length), 0, 1);
      const ox = x - p.x - p.dx*t;
      const oy = y - p.y - p.dy*t;
      const d2 = ox*ox + oy*oy;
      if (d2 >= distance2) continue;
      distance2 = d2;
      best = { index, s: p.s + t*p.length, offset: (oy*p.dx - ox*p.dy)/p.length, angle: p.angle };
    }
    return best;
  }

  bendAhead(s, distance) {
    return Math.abs(angleDelta(this.sample(s + distance + 20).angle - this.sample(s + distance - 20).angle));
  }

  wallAt(offset) {
    return Math.abs(offset) > WALL;
  }
}
