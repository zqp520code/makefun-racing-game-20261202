import { GARAGE, LAPS, ROAD, WALL, randomSource } from './config.js';

const CREAM = '#f6edda';
const DIM = '#a8bcb4';
const GOLD = '#ffc769';
const INK = '#111a19';
const MINT = '#75e8cb';

function box(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}

function text(g, value, x, y, size, fill = CREAM, font = 'sans-serif', weight = 700) {
  g.font = `${weight} ${size}px ${font}`;
  g.fillStyle = fill;
  g.fillText(value, x, y);
}

function polyline(g, points, color, width, close = false) {
  g.beginPath();
  for (const [i, p] of points.entries()) {
    if (i === 0) g.moveTo(p.x, p.y);
    else g.lineTo(p.x, p.y);
  }
  if (close) g.closePath();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

function dot(g, x, y, radius, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI*2);
  g.fill();
}

function elapsed(value) {
  if (value === null) return '—:——.——';
  const centis = Math.floor(value*100);
  const seconds = String(Math.floor(centis/100)%60).padStart(2, '0');
  return `${Math.floor(centis/6000)}:${seconds}.${String(centis%100).padStart(2, '0')}`;
}

function terrain(g, track) {
  box(g, 0, 0, 1134, 641, '#29433b');
  const random = randomSource(860);
  for (let y = 14; y < 641; y += 20) {
    for (let x = 12; x < 1134; x += 20) {
      box(g, x, y, 1, 1, '#57705a');
    }
  }
  // Terraced quarry walls, with offset strata and broken copper seams.
  const terraces = [
    [[-55,103],[62,79],[192,87],[252,45],[430,14],[535,25],[626,-30]],
    [[235,695],[245,646],[336,617],[492,616],[551,669],[680,686]],
    [[1101,-29],[1048,69],[1062,160],[1024,223],[1086,276],[1207,289]],
  ];
  for (const contour of terraces) {
    for (let layer = 0; layer < 7; layer++) {
      const points = contour.map(([x,y], i) => ({ x: x + layer*(9-i), y: y + layer*(10 + i%2*5) }));
      polyline(g, points, layer%3 ? '#3e594b' : '#6a6550', layer%3 ? 2 : 3);
    }
  }
  const pond = [{x:216,y:354},{x:279,y:300},{x:365,y:294},{x:439,y:326},{x:504,y:378},{x:465,y:437},{x:341,y:462},{x:255,y:436}];
  g.beginPath();
  g.moveTo(pond[0].x, pond[0].y);
  for (const point of pond.slice(1)) g.lineTo(point.x, point.y);
  g.closePath();
  g.fillStyle = '#1f514e';
  g.fill();
  polyline(g, pond, '#588275', 3, true);
  g.save();
  g.clip();
  for (let i = 0; i < 96; i++) {
    box(g, 203+random()*310, 290+random()*180, 4+random()*25, 1, i%4 ? '#316360' : '#55827a');
  }
  g.restore();

  for (let i = 0; i < 440; i++) {
    const x = 10 + random()*1114;
    const y = 10 + random()*621;
    if (Math.hypot((x-350)/1.26, y-380) < 99 || Math.abs(track.project(x,y).offset) < WALL+3) continue;
    const r = 1.8+random()*5;
    dot(g, x+2, y+2, r, '#192e29');
    dot(g, x, y, r, i%7 ? '#426450' : '#69816a');
    if (r > 4) dot(g, x-1.6, y-1.7, r*0.43, '#52785d');
  }
}

function drawTrack(g, track) {
  g.lineJoin = 'round';
  polyline(g, track.points, '#182d29', WALL*2 + 5, true);
  polyline(g, track.points, '#516348', WALL*2, true);
  polyline(g, track.points, '#6b6c54', ROAD+24, true);
  polyline(g, track.points, '#ae7958', ROAD+9, true);
  polyline(g, track.points, '#333b3c', ROAD+2, true);
  polyline(g, track.points, '#3c4444', ROAD-9, true);
  polyline(g, track.points, '#3a4141', ROAD-38, true);
  for (const side of [-1, 1]) {
    const edge = track.points.map((p) => track.sample(p.s, side*(ROAD/2-2)));
    polyline(g, edge, '#e0d8bf', 1.6, true);
    for (let s = 0; s < track.length; s += 10) {
      const p = track.sample(s, side*(ROAD/2+1));
      if (track.bendAhead(s, 0) > 0.12) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.angle);
        box(g, -5.15, -3.3, 10.3, 6.6, Math.round(s/10)%2 ? '#edbe91' : '#bc6a46');
        g.restore();
      }
    }
  }

  // Tyre stacks are segmented so the runoff boundary reads independently of the curbs.
  for (const side of [-1, 1]) {
    for (let s = 0; s < track.length; s += 12) {
      const p = track.sample(s, side*WALL);
      dot(g, p.x+1, p.y+1, 5.2, '#182323');
      dot(g, p.x, p.y, 4.2, Math.floor(s/96)%2 ? '#222d2c' : '#36413c');
      dot(g, p.x, p.y, 1.45, '#182323');
    }
  }

  for (let s = 48; s < track.length; s += 45) {
    const p = track.sample(s);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.angle);
    box(g, -9, -0.7, 18, 1.4, '#aeb4a539');
    g.restore();
  }
  const start = track.sample(0);
  g.save();
  g.translate(start.x, start.y);
  g.rotate(start.angle);
  box(g, -9, -40, 18, 80, '#141d1d');
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 3; col++) {
      if ((col+row)%2 === 0) box(g, -9+col*6, -40+row*8, 6, 8, '#fff3d9');
    }
  }
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1]) {
      g.strokeStyle = '#e0d8bf75';
      g.lineWidth = 1;
      g.strokeRect(-35-row*26, side*15-6, 21, 12);
    }
  }
  g.restore();
  text(g, 'START / FINISH', start.x+13, start.y+62, 12, CREAM, 'monospace');

  const signs = [
    [930, 461, '01', 'SMELTER'], [718, 278, '02', 'THE SWITCH'],
    [826, 153, '03', 'FURNACE HAIRPIN'], [542, 163, '04', 'THE RIM'],
    [206, 264, '05', 'BASIN ESSES'],
  ];
  for (const [x,y,n,label] of signs) {
    box(g, x, y, 24, 20, '#142624');
    box(g, x, y, 2, 20, '#d3895c');
    text(g, n, x+4, y+14, 11, GOLD, 'monospace');
    text(g, label, x+31, y+14, 11, CREAM, 'monospace');
  }

  text(g, 'TAILINGS RESERVOIR', 267, 388, 14, '#a1c2a8', 'monospace');
  text(g, 'COPPER QUARRY', 463, 463, 34, '#b8bba68c', 'sans-serif', 900);
  text(g, 'SECTOR B  /  INDUSTRIAL BASIN', 465, 484, 12, '#b7bcaa9b', 'monospace');
}

function carBody(g, spec, angle, scale = 1, turning = 0) {
  g.save();
  g.rotate(angle);
  g.scale(scale, scale);
  const wide = spec.body === 1 ? 8 : 7;
  const nose = spec.body === 2 ? 17 : 14;
  box(g, -14, -wide-1, 31, 2*wide+4, '#0e171985');
  for (const ax of [-9, 8]) {
    for (const side of [-1, 1]) {
      g.save();
      g.translate(ax, side*wide);
      if (ax > 0) g.rotate(turning*0.29);
      box(g, -4, -2, 8, 4, '#131a20');
      g.restore();
    }
  }
  g.beginPath();
  g.moveTo(-14, -wide+1);
  g.lineTo(4, -wide);
  g.lineTo(nose, -wide+3);
  g.lineTo(nose, wide-3);
  g.lineTo(4, wide);
  g.lineTo(-14, wide-1);
  g.closePath();
  g.fillStyle = spec.color;
  g.fill();
  g.lineWidth = 0.7;
  g.strokeStyle = '#151e20';
  g.stroke();
  box(g, -11, -wide+1, 23, 1, '#ffffff75');
  box(g, -11, wide-2, 22, 1, '#151e2055');
  box(g, -5, -4, 11, 8, '#172c34');
  box(g, 3, -4, 2, 8, '#95c3c4');
  box(g, -14, -wide, spec.body === 0 ? 3 : 2, wide*2, '#17252b');
  box(g, -13, -wide+1, 2, 2, '#ff6862');
  box(g, -13, wide-3, 2, 2, '#ff6862');
  box(g, nose-3, -wide+3, 2, 2, '#fff7d1');
  box(g, nose-3, wide-5, 2, 2, '#fff7d1');
  g.restore();
}

function effects(g, race) {
  for (const m of race.skids) {
    const age = race.time - m.time;
    g.globalAlpha = (1-age/8)*0.60;
    polyline(g, [m, {x:m.x-m.vx*0.019,y:m.y-m.vy*0.019}], '#101818', 2.3);
  }
  for (const p of race.particles) {
    const t = p.age/p.life;
    g.globalAlpha = (1-t)*(p.spark ? 1 : 0.32);
    if (p.spark) {
      polyline(g, [p, {x:p.x-p.vx*0.08,y:p.y-p.vy*0.08}], '#ffac51', 1.65);
    } else {
      dot(g, p.x, p.y, 3.1 + t*11, p.dust ? '#d6b18a' : '#d8e6df');
    }
  }
  g.globalAlpha = 1;
}

function field(g, race, scale) {
  for (const car of race.cars) {
    g.save();
    g.translate(car.x, car.y);
    carBody(g, car.spec, car.angle, 1, car.steering);
    const player = car === race.player;
    const label = player ? 'YOU' : car.spec.name;
    const inverse = Math.max(0.72, 1/scale);
    g.scale(inverse, inverse);
    if (player) {
      g.beginPath();
      g.moveTo(-4, -16);
      g.lineTo(4, -16);
      g.lineTo(0, -10);
      g.fillStyle = GOLD;
      g.fill();
    }
    const width = label.length*7 + 10;
    box(g, -width/2, -31, width, 14, player ? GOLD : '#142021e8');
    text(g, label, -width/2+5, -20, 11, player ? INK : car.spec.color, 'monospace');
    g.restore();
  }
}

function minimap(g, race, x, y, scale, labels = true) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  polyline(g, race.track.minimap, '#142322', 41, true);
  polyline(g, race.track.minimap, '#879e91', 18, true);
  const start = race.track.sample(0);
  polyline(g, [{x:start.x,y:start.y-30},{x:start.x,y:start.y+30}], CREAM, 11);
  if (labels) {
    for (const car of race.cars) {
      dot(g, car.x, car.y, car === race.player ? 24 : 16, INK);
      dot(g, car.x, car.y, car === race.player ? 18 : 12, car.spec.color);
    }
  }
  g.restore();
}

function hud(g, race) {
  const x = 1018;
  box(g, 992, 0, 288, 720, '#142321');
  box(g, 992, 0, 2, 720, '#b47754');
  text(g, 'COPPERLINE', x, 43, 25, CREAM, 'sans-serif', 900);
  text(g, 'G R A N D   P R I X', x, 64, 12, GOLD, 'monospace');
  box(g, x, 82, 236, 1, '#53645a');
  text(g, 'LAP', x, 114, 14, DIM, 'monospace');
  text(g, 'POSITION', x+129, 114, 14, DIM, 'monospace');
  text(g, `${Math.min(LAPS,race.player.lap)}/${LAPS}`, x, 151, 37, CREAM, 'monospace');
  text(g, `${race.order.indexOf(race.player)+1}/6`, x+129, 151, 37, GOLD, 'monospace');

  box(g, x, 174, 236, 1, '#53645a');
  text(g, String(Math.round(race.player.speed*1.02)).padStart(3,'0'), x-3, 237, 64, CREAM, 'monospace');
  text(g, 'km/h', x+143, 231, 20, DIM, 'monospace');
  for (let i = 0; i < 24; i++) {
    const fill = race.player.speed/330 > i/24 ? (i > 18 ? '#ef8c68' : GOLD) : '#39504a';
    box(g, x+i*10, 253, 7, 6, fill);
  }
  text(g, 'RACE TIME', x, 289, 12, DIM, 'monospace');
  text(g, 'BEST LAP', x+126, 289, 12, DIM, 'monospace');
  text(g, elapsed(race.player.finish ?? race.time), x, 315, 21, CREAM, 'monospace');
  text(g, elapsed(race.player.best), x+126, 315, 21, CREAM, 'monospace');

  box(g, x, 338, 236, 110, '#1e302d');
  minimap(g, race, x+13, 343, 0.205);
  text(g, 'LIVE ORDER', x, 476, 12, DIM, 'monospace');
  for (const [i, car] of race.order.entries()) {
    const y = 488 + i*27;
    const player = car === race.player;
    box(g, x, y, 236, 24, player ? '#4d452e' : i%2 ? '#1b2c29' : '#20322e');
    box(g, x, y, 3, 24, car.spec.color);
    text(g, String(i+1), x+12, y+17, 13, DIM, 'monospace');
    text(g, car.spec.name, x+40, y+17, 14, player ? GOLD : CREAM, 'monospace');
    text(g, player ? 'YOU' : '#' + car.spec.number, x+193, y+17, 11, DIM, 'monospace');
  }
  text(g, `P  PAUSE     M  ${race.muted ? 'UNMUTE' : 'MUTE'}     R  RESET`, x, 690, 11, DIM, 'monospace');
}

function raceView(g, scenery, race, camera) {
  box(g, 0, 0, 1280, 720, INK);
  g.save();
  g.beginPath();
  g.rect(0,0,992,720);
  g.clip();
  const scale = camera === 'wide' ? 0.898 : camera === 'corner' ? 2.67 : 1.62;
  const centerX = camera === 'wide' ? 552 : race.player.x + race.player.vx*0.28;
  const centerY = camera === 'wide' ? 305 : race.player.y + race.player.vy*0.28;
  g.translate(496-centerX*scale, 370-centerY*scale);
  g.scale(scale, scale);
  box(g, -1500, -1500, 3600, 3600, '#29433b');
  g.drawImage(scenery, 0, 0);
  effects(g, race);
  field(g, race, scale);
  g.restore();

  const top = g.createLinearGradient(0,0,0,105);
  top.addColorStop(0, '#111a19');
  top.addColorStop(1, '#111a1900');
  box(g, 0, 0, 992, 105, top);
  text(g, 'COPPERLINE CIRCUIT', 26, 42, 27, CREAM, 'sans-serif', 900);
  text(g, 'QUARRY DISTRICT  /  CLOCKWISE', 27, 63, 11, GOLD, 'monospace');
  box(g, 26, 665, 171, 29, '#11211eea');
  text(g, camera === 'wide' ? 'CIRCUIT VIEW' : 'CHASE CAMERA', 38, 684, 12, DIM, 'monospace');
  if (race.player.wrongTime > 0.42) {
    box(g, 377, 81, 238, 38, '#963e32');
    text(g, 'WRONG WAY', 442, 107, 17);
  }
  hud(g, race);
  const lights = race.mode === 'countdown' ? Math.ceil(race.countdown) : 0;
  if (race.mode === 'countdown' || (race.mode === 'race' && race.time < 0.75)) {
    box(g, 404, 92, 184, 94, '#10201ff2');
    for (let i=0; i<3; i++) {
      dot(g, 455+i*41, 116, 12, lights ? (i < lights ? '#ff725d' : '#4f3833') : MINT);
    }
    text(g, lights ? String(lights) : 'GO', lights ? 484 : 469, 167, 34, lights ? CREAM : MINT, 'monospace', 900);
  }
  if (race.paused) {
    box(g, 0, 0, 992, 720, '#121b19b8');
    text(g, 'PAUSED', 378, 347, 60, CREAM, 'sans-serif', 900);
    text(g, 'P / ESC  RESUME     R  RESTART', 355, 387, 15, GOLD, 'monospace');
  }
}

function garage(g, scenery, race) {
  box(g, 0, 0, 1280, 720, '#142421');
  g.save();
  g.beginPath();
  g.moveTo(677, 0);
  g.lineTo(1280, 0);
  g.lineTo(1280, 450);
  g.lineTo(540, 450);
  g.closePath();
  g.clip();
  g.fillStyle = '#20352f';
  g.fill();
  g.drawImage(scenery, 558, 13, 755, 427);
  g.restore();
  polyline(g, [{x:677,y:0},{x:540,y:450},{x:1280,y:450}], '#aa7556', 2);

  box(g, 42, 52, 44, 6, GOLD);
  text(g, 'QUARRY DISTRICT MOTOR CLUB', 99, 59, 13, DIM, 'monospace');
  text(g, 'COPPERLINE', 39, 157, 72, CREAM, 'sans-serif', 900);
  text(g, 'GRAND PRIX', 40, 226, 68, GOLD, 'sans-serif', 900);
  text(g, '6 DRIVERS   /   3 LAPS', 46, 276, 16, DIM, 'monospace');
  box(g, 46, 301, 410, 1, '#597066');
  text(g, 'WASD / ARROWS', 46, 332, 14, GOLD, 'monospace');
  text(g, 'DRIVE', 225, 332, 14, CREAM, 'monospace');
  text(g, 'P / ESC', 46, 358, 14, GOLD, 'monospace');
  text(g, 'PAUSE', 225, 358, 14, CREAM, 'monospace');
  text(g, 'R   /   M', 46, 384, 14, GOLD, 'monospace');
  text(g, 'RESTART   /   MUTE', 225, 384, 14, CREAM, 'monospace');
  text(g, 'SELECT CAR', 46, 456, 17, CREAM, 'monospace');
  text(g, '← →', 170, 456, 18, GOLD, 'monospace');

  for (const [i, spec] of GARAGE.entries()) {
    const x = 46+i*399;
    const y = 473;
    const selected = i === race.selected;
    box(g, x, y, 384, 160, selected ? '#32443a' : '#1e302c');
    box(g, x, y, 384, selected ? 3 : 1, selected ? spec.color : '#5a6b5d');
    text(g, spec.number, x+17, y+28, 14, spec.color, 'monospace');
    text(g, spec.name, x+17, y+59, 28, CREAM, 'sans-serif', 900);
    text(g, spec.type, x+18, y+82, 13, DIM, 'monospace');
    g.save();
    g.translate(x+286, y+58);
    carBody(g, spec, -0.3, 3.55);
    g.restore();
    const stats = [['SPEED',spec.top/340],['ACCEL',spec.acceleration/165],['GRIP',spec.grip/8]];
    for (const [j, [label, value]] of stats.entries()) {
      const sx = x+17+j*121;
      text(g, label, sx, y+118, 11, DIM, 'monospace');
      box(g, sx, y+130, 100, 5, '#526159');
      box(g, sx, y+130, value*100, 5, spec.color);
    }
  }
  box(g, 46, 652, 277, 41, GOLD);
  text(g, 'ENTER / SPACE   START RACE', 62, 678, 15, INK, 'monospace');
}

function results(g, scenery, race) {
  raceView(g, scenery, race, 'wide');
  box(g, 0, 0, 1280, 720, '#101a18b8');
  box(g, 267, 62, 746, 596, '#172724');
  box(g, 267, 62, 746, 4, GOLD);
  text(g, 'CHEQUERED FLAG', 306, 110, 15, GOLD, 'monospace');
  text(g, 'RACE RESULTS', 302, 170, 51, CREAM, 'sans-serif', 900);
  text(g, 'PILOT', 363, 221, 13, DIM, 'monospace');
  text(g, 'RACE TIME', 685, 221, 13, DIM, 'monospace');
  text(g, 'BEST LAP', 843, 221, 13, DIM, 'monospace');
  for (const [i, car] of race.order.entries()) {
    const y = 237+i*48;
    const player = car === race.player;
    box(g, 305, y, 670, 44, player ? '#51472e' : '#233733');
    box(g, 305, y, 4, 44, car.spec.color);
    text(g, String(i+1).padStart(2,'0'), 322, y+28, 18, car.spec.color, 'monospace');
    text(g, car.spec.name + (player ? '  /  YOU' : ''), 363, y+28, 20, CREAM, 'monospace');
    text(g, car.finish === null ? 'DNF' : elapsed(car.finish), 685, y+28, 20, CREAM, 'monospace');
    text(g, elapsed(car.best), 843, y+28, 20, CREAM, 'monospace');
  }
  box(g, 305, 566, 309, 43, GOLD);
  text(g, 'ENTER / SPACE   RACE AGAIN', 326, 593, 15, INK, 'monospace');
}

export class Renderer {
  constructor(canvas, track) {
    this.context = canvas.getContext('2d', { alpha: false });
    this.scenery = document.createElement('canvas');
    this.scenery.width = 1134;
    this.scenery.height = 641;
    const g = this.scenery.getContext('2d');
    terrain(g, track);
    drawTrack(g, track);
  }

  paint(race, camera) {
    if (race.mode === 'title') garage(this.context, this.scenery, race);
    else if (race.mode === 'results') results(this.context, this.scenery, race);
    else raceView(this.context, this.scenery, race, camera ?? 'chase');
  }
}
