import { ROAD, WALL, clamp } from './config.js';

export class Car {
  constructor(spec, track, distance, lane) {
    Object.assign(this, track.sample(distance, lane));
    this.spec = spec;
    this.lane = lane;
    this.projection = track.project(this.x, this.y);
    this.progress = distance;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.steering = 0;
    this.slip = 0;
    this.scrape = 0;
    this.grass = false;
    this.lap = 1;
    this.gate = 0;
    this.started = false;
    this.lapStart = 0;
    this.best = null;
    this.finish = null;
    this.wrongTime = 0;
  }

  drive(track, control, dt) {
    const spec = this.spec;
    const grass = Math.abs(this.projection.offset) > ROAD/2;
    this.grass = grass;
    this.steering += (control.steer - this.steering) * Math.min(1, dt*12);
    const forward = this.vx*Math.cos(this.angle) + this.vy*Math.sin(this.angle);
    const steerAuthority = clamp(forward/38, -0.52, 1);
    this.angle += this.steering * steerAuthority * (2.75 - this.speed*0.0027) * dt;
    const x = Math.cos(this.angle);
    const y = Math.sin(this.angle);
    const along = this.vx*x + this.vy*y;
    const sideways = -this.vx*y + this.vy*x;
    const top = grass ? spec.top*0.43 : spec.top;
    const braking = control.brake * (along > 8 ? 275 : 82);
    const motor = control.throttle * spec.acceleration * (1 - 0.48*Math.max(0, along)/top);
    const drag = grass ? 1.78 : 0.09;
    const next = clamp(along + (motor - braking - along*drag)*dt, -45, top);
    const grip = spec.grip * (grass ? 0.66 : 1) * (1 - control.brake*0.25);
    const lateral = sideways * Math.exp(-grip*dt);
    this.slip = Math.abs(lateral);
    this.vx = x*next - y*lateral;
    this.vy = y*next + x*lateral;
    this.x += this.vx*dt;
    this.y += this.vy*dt;
    this.projection = track.project(this.x, this.y, this.projection.index);
    this.scrape = 0;
    if (track.wallAt(this.projection.offset)) {
      const { s, offset, angle } = this.projection;
      const edge = track.sample(s, Math.sign(offset)*(WALL - 1));
      this.x = edge.x;
      this.y = edge.y;
      const forwardSpeed = this.vx*Math.cos(angle) + this.vy*Math.sin(angle);
      this.scrape = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(angle)*forwardSpeed*0.77;
      this.vy = Math.sin(angle)*forwardSpeed*0.77;
      this.projection = track.project(this.x, this.y, this.projection.index);
    }
    this.speed = Math.hypot(this.vx, this.vy);
  }
}

export function separateCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= 17 || distance < 0.001) continue;
      const nx = dx/distance;
      const ny = dy/distance;
      const push = (17 - distance)*0.5;
      a.x += nx*push;
      a.y += ny*push;
      b.x -= nx*push;
      b.y -= ny*push;
      const approach = (a.vx-b.vx)*nx + (a.vy-b.vy)*ny;
      if (approach >= 0) continue;
      const impulse = -approach*0.42;
      a.vx += nx*impulse;
      a.vy += ny*impulse;
      b.vx -= nx*impulse;
      b.vy -= ny*impulse;
    }
  }
}
