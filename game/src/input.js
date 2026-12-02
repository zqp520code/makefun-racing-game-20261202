const KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'Space', 'Enter', 'KeyP', 'Escape', 'KeyR', 'KeyM',
]);

export class Keyboard {
  constructor(onGesture) {
    this.held = new Set();
    this.pressed = new Set();
    window.addEventListener('keydown', (event) => {
      if (!KEYS.has(event.code)) return;
      event.preventDefault();
      if (!this.held.has(event.code)) this.pressed.add(event.code);
      this.held.add(event.code);
      onGesture();
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  read() {
    const held = (...keys) => keys.some((key) => this.held.has(key));
    const pressed = (...keys) => keys.some((key) => this.pressed.has(key));
    const controls = {
      throttle: Number(held('ArrowUp', 'KeyW')),
      brake: Number(held('ArrowDown', 'KeyS')),
      steer: Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA')),
      choose: Number(pressed('ArrowRight', 'KeyD')) - Number(pressed('ArrowLeft', 'KeyA')),
      confirm: pressed('Space', 'Enter'),
      pause: pressed('KeyP', 'Escape'),
      restart: pressed('KeyR'),
      mute: pressed('KeyM'),
    };
    this.pressed.clear();
    return controls;
  }
}
