import { T, group, ball, tube, ring, bake } from "./models.js";
import { clamp, distance, weightOf } from "./catalog.js";
import { barrier } from "./world.js";
import { sight, asleep, pet, patrolActive, describe } from "./stealth.js";
import { glow } from "./scenery.js";
const rayCount = 47;
function fan(scene) {
  const mesh = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(3 * (rayCount + 2)), 3);
  const indices = [];
  for (let i = 0; i < rayCount; i++) indices.push(0, i + 1, i + 2);
  mesh.setAttribute("position", points);
  mesh.setIndex(indices);
  const m = new T.Mesh(
    mesh,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.27,
      color: 0xffcc60,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.geometry.userData.baked = m.material.userData.dynamic = true;
  scene.add(m);
  return m;
}
function clip(cone, w, a, radius, half, top) {
  const v = cone.geometry.attributes.position;
  v.setXYZ(0, a.x, 0.193, a.z);
  for (let i = 0; i <= rayCount; i++) {
    const angle = a.angle + half * ((i * 2) / rayCount - 1),
      x = Math.sin(angle),
      z = Math.cos(angle);
    let d = 0.25;
    for (; d < radius; d += 0.17) {
      if (barrier(w, null, a.x + d * x, a.z + d * z, 0.051, top)) break;
    }
    v.setXYZ(i + 1, a.x + x * d, 0.193, a.z + z * d);
  }
  v.needsUpdate = true;
}
export class Watch {
  constructor(scene, g, people) {
    this.lights = g.w.houses.map((h) => {
      const o = glow(scene, 0xffb76b, h.x, 0.207, h.z, 19, 0.25, true);
      o.material.blending = T.AdditiveBlending;
      return o;
    });
    this.pulses = Array.from({ length: 9 }, () => {
      const m = ring(scene, "ffe187", 0, 0.223, 0, 1, 0.019);
      m.material = new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        color: 0xffcb64,
      });
      m.material.userData.dynamic = true;
      m.rotation.x = -Math.PI / 2;
      return m;
    });
    this.actors = people.map((m, i) => {
      const actor = g.actors[i],
        body = group(scene);
      body.add(m);
      const arms = group(body);
      for (const sign of [-1, 1])
        ball(arms, "ffbc93", sign * 0.46, 1.15, 0.51, 0.149, 0.182, 0.62);
      bake(arms);
      const cup = group(body, 0.27, 1.53, 0.63);
      tube(cup, "8ee6ff", 0, 0, 0, 0.174, 0.448, 1.12);
      ring(cup, "fffdeb", 0, 0.221, 0, 0.194, 0.1).rotation.x = Math.PI / 2;
      ball(cup, "ffbc93", 0.117, -0.038, -0.012, 0.115, 0.121, 0.119);
      bake(cup);
      const glowSpot = glow(
        scene,
        0xffe291,
        actor.x,
        0.2,
        actor.z,
        4,
        0.44,
        true,
      );
      glowSpot.material.blending = T.AdditiveBlending;
      return { body, m, arms, cup, cone: fan(scene), glowSpot };
    });
  }
  draw(view, g, p, t, dt, hidden, shadow) {
    const top =
      p.sneak &&
      p.y < 0.19 &&
      p.ride < 0 &&
      !p.bag.some((i) => weightOf(g.items[i]) >= 3)
        ? 0.72
        : 1.53;
    for (let i = 0; i < this.lights.length; i++) {
      const resident = g.actors[i * 2];
      this.lights[i].material.opacity =
        g.event === 0 || asleep(resident) ? 0 : resident.mad ? 0.51 : 0.36;
    }
    for (let i = 0; i < this.pulses.length; i++) {
      let s = g.sounds[i],
        m = this.pulses[i];
      m.visible = !!s && !hidden(s);
      if (!m.visible) continue;
      let k = clamp((g.time - s.t) / 0.82, 0, 1);
      m.scale.setScalar(0.31 + Math.min(6, s.n * 0.176) * Math.sqrt(k));
      m.position.set(s.x, 0.206, s.z);
      m.material.color.setHex(s.n > 16 ? 0xff503b : 0xffc979);
      m.material.opacity = (1 - k) * 0.66;
    }
    for (let a of g.actors) {
      const { body, m, arms, cup, cone, glowSpot } = this.actors[a.i],
        animal = pet(a);
      const sleep = asleep(a),
        h = g.w.houses[a.home];
      let lying = sleep && !animal && h && g.items[h.bed].owner === -1;
      let pos = lying ? g.items[h.bed] : a;
      body.visible = !hidden(pos) && !(a.kind === 6 && !patrolActive(g));
      cone.visible =
        body.visible &&
        !sleep &&
        a.phase !== "rise" &&
        a.phase !== "escort" &&
        !a.stun &&
        !a.friend &&
        distance(a, p) < 20;
      glowSpot.visible = cone.visible && !animal;
      if (!body.visible) continue;
      let sip = a.phase === "drink";
      arms.visible = a.phase === "escort";
      cup.visible = sip;
      cup.scale.setScalar(a.kind === 2 ? 0.79 : 1);
      if (sip) {
        cup.position.set(
          h.face * h.side * 0.495,
          (a.kind === 2 ? 0.8 : 1) * (1.55 + Math.sin(t * 4) * 0.18),
          0.69,
        );
        cup.rotation.x = 0.48 + 0.35 * Math.sin(t * 4);
      }
      let old = body.position;
      if (Math.hypot(old.x - pos.x, old.z - pos.z) > 1.5 || sleep) {
        old.x = pos.x;
        old.z = pos.z;
      } else {
        old.x += (pos.x - old.x) * Math.min(1, dt * 21);
        old.z += (pos.z - old.z) * Math.min(1, dt * 21);
      }
      old.y = lying
        ? 1.53 + 0.041 * Math.sin(t * 2)
        : sleep
          ? 0.03 + 0.02 * Math.sin(t * 2)
          : a.walking
            ? 0.134 * Math.abs(Math.sin(t * 9 + a.i))
            : 0;
      body.rotation.y = lying ? 0 : a.angle;
      m.rotation.order = "YXZ";
      m.rotation.y = lying ? Math.PI / 2 : 0;
      m.rotation.x = lying ? Math.PI / 2 : sip ? -0.11 : sleep ? 0.32 : 0;
      m.rotation.z = lying
        ? 0
        : a.stun
          ? 0.7
          : sleep
            ? 0.51
            : a.walking
              ? Math.sin(t * 9) * 0.079
              : 0;
      m.position.x = lying ? (a.kind === 2 ? 0.68 : 1.03) : 0;
      if (m.userData.eyes) m.userData.eyes.scale.y = sleep ? 0.17 : 1;
      if (!lying) shadow(a, 2.33);
      if (cone.visible) {
        const { radius, half } = sight(g, a);
        clip(cone, g.w, a, radius, half, top);
        cone.material.color.setHex(
          a.mad ? 0xff392d : a.invest ? 0xff8a39 : animal ? 0xffb64d : 0xffeb83,
        );
        cone.material.opacity = a.mad ? 0.41 : a.invest ? 0.34 : 0.245;
        glowSpot.position.set(a.x, 0.26, a.z);
      }
      if (a.phase === "escort") continue;
      if (sleep) {
        let progress = Math.round(a.wake);
        view.tag(
          pos.x,
          (lying ? 2.72 : 1.66) + 0.104 * Math.sin(t * 2.2),
          pos.z,
          progress > 0
            ? (progress > 60 ? "Stirring " : "Zzz  ") + progress + "%"
            : "Z z z",
          progress >= 60 ? "#ffac62" : "#c0d7ff",
          progress > 0 ? 14 : 12,
        );
      } else {
        let text = a.stun
          ? "Dazed"
          : a.friend
            ? "Distracted"
            : a.mad
              ? "!"
              : a.phase === "water"
                ? "Thirsty"
                : a.phase === "look"
                  ? "Heard something"
                  : a.phase === "back"
                    ? "Bedtime"
                    : describe(a);
        view.tag(
          a.x,
          animal ? 1.96 : 3.13,
          a.z,
          text,
          a.friend ? "#66ffdf" : a.mad ? "#ff7163" : "#ffdf89",
          a.mad ? 19 : 12,
        );
      }
    }
  }
}
