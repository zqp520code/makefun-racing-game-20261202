import { angleDelta, clamp } from './config.js';

export function lineControls(track, car, lane, pace = 1) {
  const { s, offset, angle } = car.projection;
  const look = 32 + car.speed*0.24;
  const heading = track.sample(s + look*0.62).angle;
  const correction = Math.atan2(lane - offset, 29 + car.speed*0.41);
  const slipAngle = car.speed > 35 ? angleDelta(Math.atan2(car.vy, car.vx)-car.angle) : 0;
  const error = angleDelta(heading + correction - car.angle - slipAngle*0.48);
  let speed = car.spec.top*pace;
  for (let ahead = 10; ahead <= 160; ahead += 15) {
    const bend = track.bendAhead(s, ahead);
    const corner = Math.sqrt((10000 + 1200*car.spec.grip) / Math.max(0.19, bend));
    speed = Math.min(speed, Math.sqrt(corner*corner + 2*198*Math.max(0, ahead - 18)));
  }
  if (Math.abs(offset) > 34 || Math.abs(angleDelta(angle - car.angle)) > 0.55) speed = Math.min(speed, 123);
  return {
    steer: clamp(error*4.6, -1, 1),
    throttle: clamp((speed - car.speed + 13)/28, 0, 1),
    brake: clamp((car.speed - speed - 1)/30, 0, 1),
  };
}

export function opponentControls(race, car) {
  const { track, player, time } = race;
  const gap = player.progress - car.progress;
  const pressure = clamp(gap / 850, -0.065, 0.065);
  const lane = car.lane + 3*Math.sin(time*0.73 + car.phase);
  return lineControls(track, car, lane, car.pace + pressure);
}
