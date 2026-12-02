export class RaceAudio {
  unlock() {
    if (!this.context) {
      this.context = new AudioContext();
      const ctx = this.context;
      this.output = ctx.createGain();
      this.output.gain.value = 0;
      this.output.connect(ctx.destination);

      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engine = ctx.createOscillator();
      this.engine.type = 'triangle';
      this.engine.connect(this.engineGain).connect(this.output);
      this.engine.start();

      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let seed = 45;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1050;
      this.skidGain = ctx.createGain();
      this.skidGain.gain.value = 0;
      noise.connect(filter).connect(this.skidGain).connect(this.output);
      noise.start();
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  tick(race) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const running = race.mode === 'race' && !race.paused;
    const speed = race.player.speed;
    this.output.gain.setTargetAtTime(race.muted || race.paused ? 0 : 0.42, now, 0.04);
    const gear = Math.min(4, Math.floor(speed/66));
    this.engine.frequency.setTargetAtTime(40 + gear*12 + (speed-gear*66)*1.4, now, 0.05);
    this.engineGain.gain.setTargetAtTime(running ? 0.11 + speed*0.00035 : 0, now, 0.045);
    const slip = Math.max(race.player.slip - 20, race.player.scrape*0.45, 0);
    this.skidGain.gain.setTargetAtTime(running ? Math.min(0.27, slip*0.005) : 0, now, 0.06);
    const signal = race.mode === 'countdown' ? Math.ceil(race.countdown) : running && race.time < 0.35 ? 0 : null;
    if (!race.paused && signal !== null && signal !== this.signal) this.beep(signal);
    if (!race.paused) this.signal = signal;
  }

  beep(signal) {
    const ctx = this.context;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.frequency.value = signal ? 420 : 840;
    envelope.gain.setValueAtTime(0.31, now);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + (signal ? 0.20 : 0.46));
    oscillator.connect(envelope).connect(this.output);
    oscillator.start();
    oscillator.stop(now + 0.48);
  }
}
