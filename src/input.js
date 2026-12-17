import {
  use,
  toss,
  jump,
  dash,
  sniff,
  interact,
  call,
  playDead,
  trap,
  cycle,
  setDown,
} from "./game.js";
let keys = new Set(),
  stick = { x: 0, z: 0 },
  buttons = 0,
  padPrev = 0,
  stickId = null;
const mapping = {
  KeyE: use,
  KeyF: interact,
  KeyQ: toss,
  KeyR: sniff,
  Space: jump,
  KeyC: dash,
  KeyX: call,
  KeyZ: playDead,
  KeyT: trap,
  KeyB: cycle,
  KeyG: setDown,
};
const padMapping = [
  jump,
  dash,
  use,
  interact,
  toss,
  sniff,
  0,
  0,
  call,
  0,
  playDead,
  trap,
  cycle,
  setDown,
];
export function reset() {
  stickId = null;
  keys.clear();
  buttons = 0;
  stick.x = stick.z = 0;
}
export function controls(active, pause, view) {
  window.addEventListener("blur", reset);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !e.repeat) {
      pause();
      return;
    }
    if (!active()) return;
    keys.add(e.code);
    if (mapping[e.code] && !e.repeat) buttons |= mapping[e.code];
    if (e.code.startsWith("Arrow") || mapping[e.code]) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("wheel", (e) => {
    if (active())
      view.zoom = Math.min(
        1.48,
        Math.max(0.7, view.zoom + Math.sign(e.deltaY) * 0.092),
      );
  });
  function move(e) {
    if (e.pointerId !== stickId) return;
    let el = document.querySelector("#stick");
    if (!el) return;
    let r = el.getBoundingClientRect(),
      x = e.clientX - r.x - r.width * 0.5,
      z = e.clientY - r.y - r.height * 0.5;
    let d = Math.max(38, Math.hypot(x, z));
    stick.x = x / d;
    stick.z = z / d;
    el.firstChild.style.transform =
      "translate(" + stick.x * 34 + "px," + stick.z * 34 + "px)";
  }
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") document.body.classList.add("touch");
    if (!active()) return;
    if (e.target.closest("[data-sneak]")) {
      const el = e.target.closest("[data-sneak]");
      el.classList.toggle("active");
      return;
    }
    if (e.target.closest("#stick")) {
      stickId = e.pointerId;
      move(e);
    }
    let o = e.target.closest("[data-bit]");
    if (o) {
      e.preventDefault();
      buttons |= Number(o.dataset.bit);
    }
  });
  window.addEventListener("pointermove", move);
  for (let ev of ["pointerup", "pointercancel"])
    window.addEventListener(ev, (e) => {
      if (e.pointerId === stickId) {
        reset();
        let el = document.querySelector("#stick");
        if (el) el.firstChild.style.transform = "";
      }
    });
}
export function read(view, dt) {
  let pad = navigator.getGamepads?.()[0],
    x = 0,
    z = 0,
    spin = 0,
    run = false,
    sneak = false;
  if (pad) {
    const dead = (n) => (Math.abs(n) > 0.16 ? n : 0);
    x = dead(pad.axes[0]);
    z = dead(pad.axes[1]);
    spin = dead(pad.axes[2]);
    run = pad.buttons[7]?.pressed;
    sneak = pad.buttons[6]?.pressed;
    let next = padMapping.reduce(
      (s, a, i) => s | (pad.buttons[i]?.pressed ? a : 0),
      0,
    );
    buttons |= next & ~padPrev;
    padPrev = next;
  }
  const has = (...k) => +k.some((c) => keys.has(c));
  x += has("KeyD", "ArrowRight") - has("KeyA", "ArrowLeft") + stick.x;
  z += has("KeyS", "ArrowDown") - has("KeyW", "ArrowUp") + stick.z;
  spin += has("KeyL") - has("KeyJ");
  view.yaw += spin * dt * 2.57;
  let c = Math.cos(view.yaw),
    s = Math.sin(view.yaw);
  let result = {
    x: c * x + s * z,
    z: c * z - s * x,
    run: !!(
      run ||
      has("ShiftLeft", "ShiftRight") ||
      Math.hypot(stick.x, stick.z) > 0.95
    ),
    sneak: !!(
      sneak ||
      document.querySelector("[data-sneak].active") ||
      has("ControlLeft", "ControlRight", "KeyV") ||
      (stickId !== null && Math.hypot(stick.x, stick.z) < 0.45)
    ),
    b: buttons,
  };
  buttons = 0;
  return result;
}
