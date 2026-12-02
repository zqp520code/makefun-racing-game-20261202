import { STEP } from './config.js';
import { lineControls } from './ai.js';

export function playerAutopilot(race) {
  return lineControls(race.track, race.player, race.player.lane, 0.964);
}

export function stageShot(race, shot) {
  if (shot === 'title') return;
  race.start();
  let best = -Infinity;
  let bestFrame = 0;
  for (let frame = 0; frame < 8600; frame++) {
    race.tick(STEP, playerAutopilot(race));
    const { player, order, track, time } = race;
    if (race.mode !== 'race' || (player.finish !== null && shot !== 'finish')) continue;
    const rivals = order.filter((car) => car !== player);
    const closest = Math.min(...rivals.map((car) => Math.hypot(car.x-player.x, car.y-player.y)));
    const row = order.indexOf(player);
    let score;
    if (shot === 'cover' && time > 4 && player.lap <= 2 && row >= 2 && row <= 3) {
      const spread = Math.max(...order.map((car) => car.progress)) - Math.min(...order.map((car) => car.progress));
      const crowding = order.reduce((sum, car) => sum + order.filter((other) =>
        other !== car && Math.abs(other.x-car.x) < 36 && Math.abs(other.y-car.y) < 17).length, 0);
      score = player.speed*0.16 - spread*0.075 - crowding*12 + (player.best !== null ? 8 : 0);
    }
    if (shot === 'corner' && time > 3 && player.slip > 26 && closest < 100) {
      score = player.slip - Math.abs(closest - 27)*0.36;
    }
    if (shot === 'finish' && player.lap >= 3) {
      const across = player.finish !== null;
      const distance = across ? player.projection.s : track.length - player.projection.s;
      const rivalAtLine = Math.min(...rivals.map((car) => Math.min(car.projection.s, track.length-car.projection.s)));
      if (distance < 115) score = -Math.abs(distance - 24) - rivalAtLine*0.65 + (across ? 30 : 0);
    }
    if (score > best) {
      best = score;
      bestFrame = frame;
    }
  }
  if (!Number.isFinite(best)) throw new Error(`No ${shot} scene for seed ${race.seed}`);
  race.start();
  for (let frame = 0; frame <= bestFrame; frame++) race.tick(STEP, playerAutopilot(race));
  return { cover: 'wide', corner: 'corner', finish: 'chase' }[shot];
}
