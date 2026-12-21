let lastListen = 0,
  ctx,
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
      const duck = performance.now() - lastListen < 400 ? 0.31 : 1;
      if (beat % 4 !== 0)
        tone(220 * 2 ** (n / 12), 0, 0.19, 0.068 * duck, "sine");
      if (beat % 2 === 1)
        tone(110 * 2 ** (notes[(beat - 1) & 28] / 12), 0, 0.28, 0.09 * duck);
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
  end = f,
  attack = 0.014,
) {
  if (!ctx) return;
  let osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    p = ctx.createStereoPanner(),
    start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + dur);
  p.pan.value = pan;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(gain).connect(p).connect(bus);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}
export function play(k, pan = 0) {
  if (!fx) return;
  if (k === "motor") {
    tone(77, 0, 0.35, 0.048, "triangle", 0, 64);
    tone(89, 0.09, 0.27, 0.04, "triangle", 0, 75);
    return;
  }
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
    stir: [239, 282],
    alarm: [571, 310, 571],
    wake: [147, 195, 311],
    latch: [734, 1175],
    freed: [494, 660, 830, 988],
    thump: [121, 73],
    bark: [135, 110],
  }[k] || [330];
  notes.forEach((f, i) => tone(f, i * 0.072, 0.21, 0.16, "triangle", pan));
}

// Play a world sound once, including on clients receiving repeated snapshots.
let scene,
  heard = 0,
  phases = [],
  nextSnore = 0,
  lastSecond = -1;
export function listen(g, me, yaw) {
  if (!fx || !ctx) return;
  lastListen = performance.now();
  if (scene !== g) {
    scene = g;
    heard = g.time - 0.2;
    phases = [];
    nextSnore = g.time + 1;
    lastSecond = -1;
  }
  const p = g.players[me];
  const pan = (o) =>
    Math.max(
      -1,
      Math.min(
        1,
        ((o.x - p.x) * Math.cos(yaw) - (o.z - p.z) * Math.sin(yaw)) / 9,
      ),
    );
  const near = (o) => Math.max(0, 1 - Math.hypot(o.x - p.x, o.z - p.z) / 13);
  for (const s of g.sounds) {
    if (s.t <= heard || s.t < g.time - 0.28 || !near(s)) continue;
    const dir = pan(s),
      v = near(s) * Math.min(0.29, 0.022 + s.n * 0.009);
    const note = (f, end, dt, wave = "triangle", wait = 0) =>
      tone(f, wait, dt, v, wave, dir, end);
    switch (s.kind) {
      case "step":
        note(112, 44, 0.11);
        break;
      case "wheels":
        note(165, 82, 0.13);
        note(139, 93, 0.07, "triangle", 0.063);
        break;
      case "creak":
        note(174, 452, 0.22, "sawtooth");
        note(390, 206, 0.19, "triangle", 0.18);
        break;
      case "scrape":
        note(126, 59, 0.28);
        note(157, 76, 0.17, "triangle", 0.07);
        break;
      case "crash":
        note(200, 48, 0.24);
        note(1271, 982, 0.25, "sine", 0.05);
        note(1568, 1640, 0.2, "sine", 0.09);
        break;
      case "thump":
        note(183, 38, 0.28);
        break;
      case "alarm":
        note(335, 671, 0.4);
        note(671, 335, 0.4, "triangle", 0.41);
        break;
      case "radio":
        note(415, 415, 0.19);
        note(554, 554, 0.23, "triangle", 0.17);
        break;
      case "bark":
        note(270, 128, 0.14);
        note(295, 150, 0.16, "triangle", 0.135);
        break;
    }
  }
  heard = g.time;
  for (const a of g.actors) {
    const before = phases[a.i];
    phases[a.i] = a.phase;
    if (!near(a) || a.kind >= 4) continue;
    const volume = near(a) * 0.195,
      side = pan(a);
    if (a.phase === "sleep" && nextSnore < g.time) {
      tone(87, 0, 0.79, volume, "triangle", side, 130, 0.32);
      tone(135, 0.85, 0.55, volume * 0.47, "sine", side, 63, 0.15);
      nextSnore = g.time + 3.85;
    }
    if (a.phase === before) continue;
    if (a.phase === "rise")
      tone(120, 0, 0.67, volume, "triangle", side, 274, 0.18);
    if (a.phase === "drink") {
      tone(1539, 0, 0.42, volume, "sine", side);
      tone(290, 0.63, 0.21, volume, "sine", side, 142);
      tone(312, 1.03, 0.21, volume, "sine", side, 166);
    }
  }
  if (p.cage && p.cage < 7 && lastSecond !== Math.ceil(p.cage)) {
    lastSecond = Math.ceil(p.cage);
    tone(399, 0, 0.31, 0.16, "triangle", 0, 704);
    tone(704, 0.32, 0.29, 0.16, "triangle", 0, 399);
  }
}
