import { GARAGE, RIVALS, LAPS, randomSource } from './config.js';
import { Track } from './track.js';
import { Car, separateCars } from './car.js';
import { opponentControls } from './ai.js';

export class Race {
  constructor(seed) {
    this.seed = seed;
    this.track = new Track();
    this.selected = 0;
    this.mode = 'title';
    this.muted = false;
    this.resetField();
  }

  resetField() {
    const random = randomSource(this.seed);
    this.randomEffect = randomSource(this.seed ^ 0x779abad);
    this.time = 0;
    this.countdown = 3;
    this.paused = false;
    this.podiumTime = 0;
    this.particles = [];
    this.skids = [];
    this.cars = [RIVALS[0], RIVALS[1], GARAGE[this.selected], ...RIVALS.slice(2)].map((spec, i) => {
      const car = new Car(spec, this.track, -24 - Math.floor(i/2)*26, i%2 ? 15 : -15);
      car.lane = [-21, 22, -7, 8, 14, -13][i];
      car.pace = 0.92 + random()*0.083;
      car.phase = random()*Math.PI*2;
      return car;
    });
    this.player = this.cars[2];
    this.order = [...this.cars];
  }

  start() {
    this.resetField();
    this.mode = 'countdown';
  }

  tick(dt, controls) {
    if (this.mode === 'title') {
      if (controls.choose) this.selected = (this.selected + controls.choose + GARAGE.length) % GARAGE.length;
      if (controls.confirm) this.start();
      return;
    }
    if (controls.restart || (this.mode === 'results' && controls.confirm)) {
      this.start();
      return;
    }
    if (controls.pause && this.mode !== 'results') this.paused = !this.paused;
    if (this.paused || this.mode === 'results') return;
    if (this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) this.mode = 'race';
      return;
    }

    this.time += dt;
    for (const car of this.cars) {
      const control = car === this.player && car.finish === null ? controls : opponentControls(this, car);
      const old = car.projection.s;
      car.drive(this.track, control, dt);
      this.recordProgress(car, old, dt);
      this.emitEffects(car);
    }
    separateCars(this.cars);
    this.updateEffects(dt);
    this.order.sort((a, b) => {
      if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity);
      return this.raceDistance(b) - this.raceDistance(a);
    });
    if (this.player.finish !== null) {
      this.podiumTime += dt;
      if ((this.podiumTime > 1.25 && this.order.every((car) => car.finish !== null)) || this.podiumTime > 16) {
        this.mode = 'results';
      }
    }
  }

  raceDistance(car) {
    const ceiling = (this.track.checkpoints[car.gate] ?? this.track.length) + 5;
    const relative = car.progress - (car.lap - 1)*this.track.length;
    if (!car.started) return Math.min(0, relative);
    return (car.lap - 1)*this.track.length + Math.min(ceiling, relative);
  }

  recordProgress(car, old, dt) {
    const { length, checkpoints } = this.track;
    const now = car.projection.s;
    const delta = this.track.wrap(now - old + length/2) - length/2;
    car.progress += delta;
    const wrong = delta < -0.5;
    car.wrongTime = Math.max(0, Math.min(2, car.wrongTime + (wrong ? dt : -dt*2)));
    if (car.finish !== null || delta <= 0 || Math.abs(car.projection.offset) > 48) return;

    if (car.started && old < checkpoints[car.gate] && now >= checkpoints[car.gate] && now > old) car.gate++;
    if (old < length*0.85 || now > length*0.15) return;
    const crossing = this.time - dt*(now/delta);
    if (!car.started) {
      car.started = true;
      car.lapStart = crossing;
    } else if (car.gate === checkpoints.length) {
      const lapTime = crossing - car.lapStart;
      car.best = Math.min(car.best ?? Infinity, lapTime);
      car.lapStart = crossing;
      car.lap++;
      car.gate = 0;
      if (car.lap > LAPS) car.finish = crossing;
    }
  }

  emitEffects(car) {
    const random = this.randomEffect;
    const drifting = car.slip > 26 && car.speed > 95;
    const scraping = car.scrape > 25;
    if (!drifting && !scraping && !(car.grass && car.speed > 72)) return;
    for (const side of [-1, 1]) {
      const x = car.x - 11*Math.cos(car.angle) - side*5*Math.sin(car.angle);
      const y = car.y - 11*Math.sin(car.angle) + side*5*Math.cos(car.angle);
      if (drifting) this.skids.push({ x, y, vx: car.vx, vy: car.vy, time: this.time });
      if (!scraping && random() > 0.55) continue;
      const life = scraping ? 0.22 : 0.65 + random()*0.38;
      this.particles.push({
        x, y, life, age: 0, spark: scraping, dust: car.grass,
        vx: (random()-0.5)*52 - car.vx*(scraping ? 0.46 : 0.13),
        vy: (random()-0.5)*52 - car.vy*(scraping ? 0.46 : 0.13),
      });
    }
  }

  updateEffects(dt) {
    this.skids = this.skids.filter((mark) => this.time - mark.time < 8).slice(-1250);
    this.particles = this.particles.filter((particle) => particle.age < particle.life);
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx*dt;
      p.y += p.vy*dt;
    }
  }
}
