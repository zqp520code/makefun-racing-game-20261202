import { STEP } from './config.js';
import { Keyboard } from './input.js';
import { RaceAudio } from './audio.js';
import { Renderer } from './render.js';
import { Race } from './world.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const race = new Race(Number(params.get('seed') ?? 7));
const renderer = new Renderer(document.querySelector('#race'), race.track);
const shot = params.get('shot');

if (['cover', 'corner', 'finish', 'title'].includes(shot)) {
  const camera = stageShot(race, shot);
  renderer.paint(race, camera);
  requestAnimationFrame(() => {
    renderer.paint(race, camera);
    window.__shotReady = true;
  });
} else {
  const audio = new RaceAudio();
  const keyboard = new Keyboard(() => audio.unlock());
  let previous = performance.now();
  let remainder = 0;
  function frame(now) {
    remainder += Math.min(0.1, Math.max(0, (now-previous)/1000));
    previous = now;
    while (remainder >= STEP) {
      const controls = keyboard.read();
      if (controls.mute) race.muted = !race.muted;
      race.tick(STEP, controls);
      audio.tick(race);
      remainder -= STEP;
    }
    renderer.paint(race);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
