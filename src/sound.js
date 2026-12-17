let ctx,
  bus,
  music = true,
  fx = true,
  beat = 0;
export function soundSettings(prefs) {
  fx = prefs.sound;
  music = prefs.music;
}
export function unlock() {
  if (!window.AudioContext || (!music && !fx)) return;
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0.42;
    bus.connect(ctx.destination);
    setInterval(() => {
      if (!music || document.hidden) return;
      let notes = [
        0, 3, 7, 10, 12, 10, 7, 3, 5, 8, 12, 15, 12, 8, 5, 3, 0, 3, 7, 12, 15,
        14, 12, 7, -2, 2, 5, 8, 7, 5, 2, -2,
      ];
      let n = notes[beat++ % notes.length];
      if (beat % 4 !== 0) tone(220 * 2 ** (n / 12), 0, 0.19, 0.068, "sine");
      if (beat % 2 === 1)
        tone(110 * 2 ** (notes[(beat - 1) & 28] / 12), 0, 0.28, 0.09);
    }, 238);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
function tone(
  f,
  delay = 0,
  dur = 0.13,
  vol = 0.18,
  type = "triangle",
  pan = 0,
) {
  if (!ctx) return;
  let osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    p = ctx.createStereoPanner(),
    start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.value = f;
  p.pan.value = pan;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(gain).connect(p).connect(bus);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}
export function play(k, pan = 0) {
  if (!fx) return;
  let notes = {
    pop: [340],
    bank: [523, 659, 784, 1047],
    grab: [587, 880],
    hop: [220, 329, 440],
    hit: [220, 164, 110],
    call: [523, 480, 543],
    throw: [280, 210],
    event: [440, 550, 660],
    win: [330, 415, 494, 659, 831, 988],
    click: [440, 554],
  }[k] || [330];
  notes.forEach((f, i) => tone(f, i * 0.072, 0.21, 0.16, "triangle", pan));
}
