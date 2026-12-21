import { T, box, group, ball, ring, tube, trim, dad, prop } from "./art.js";
import { title, ground, palette } from "./town.js";
import {
  lots,
  point,
  indoor,
  dist,
  colors,
  parcel,
  clamp,
  catalog,
  night,
  light,
} from "./data.js";
import { item, stations, atTile, plan, blocked } from "./world.js";
import { target } from "./sim.js";
const v = new T.Vector3(),
  mix = (a, b, u) => a + (b - a) * u,
  turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
function shadow(parent) {
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const ctx = el.getContext("2d"),
    s = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  s.addColorStop(0, "rgba(11,31,39,.54)");
  s.addColorStop(0.46, "rgba(12,31,45,.31)");
  s.addColorStop(1, "rgba(11,32,48,0)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(el);
  const geom = new T.PlaneGeometry(1, 1);
  geom.rotateX(-Math.PI / 2);
  const blobs = new T.InstancedMesh(
    geom,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    320,
  );
  blobs.frustumCulled = false;
  blobs.material.userData.local = true;
  parent.add(blobs);
  const obj = new T.Object3D();
  return {
    start() {
      blobs.count = 0;
    },
    stamp(x, y, z, w = 1.9, d = w) {
      obj.position.set(x, y, z);
      obj.scale.set(w, 1, d);
      obj.updateMatrix();
      blobs.setMatrixAt(blobs.count++, obj.matrix);
    },
    end() {
      blobs.instanceMatrix.needsUpdate = true;
    },
  };
}
function dispose(s) {
  if (!s) return;
  let seen = new Set();
  s.traverse((o) => {
    if (o.geometry?.userData.baked && !seen.has(o.geometry)) {
      o.geometry.dispose();
      seen.add(o.geometry);
    }
    if (o.material?.userData.local) {
      o.material.map?.dispose();
      o.material.dispose();
      o.geometry.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
    o.shadow?.dispose();
  });
}
function lawns(scene) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    140,
  );
  mesh.receiveShadow = true;
  mesh.material.userData.local = true;
  scene.add(mesh);
  const grass = new T.InstancedMesh(
    new T.ConeGeometry(0.046, 0.274, 4),
    new T.MeshLambertMaterial(),
    35 * 4 * 14,
  );
  grass.receiveShadow = true;
  grass.material.userData.local = true;
  scene.add(grass);
  const obj = new T.Object3D();
  let last = "";
  return (g) => {
    let s =
      g.yards.map((y) => y.grass.join("") + Math.ceil(y.dry)).join(".") +
      (g.event === 8);
    if (s === last) return;
    last = s;
    let n = 0;
    for (const h of lots) {
      let l = g.yards[h.i];
      for (let i = 0; i < 35; i++) {
        const value = l.grass[i],
          pos = atTile(h, i),
          k = h.i * 35 + i;
        obj.position.set(pos.x, 0.035, pos.z);
        obj.scale.set(2.001, 0.082, 2.001);
        obj.rotation.set(0, 0, 0);
        obj.updateMatrix();
        mesh.setMatrixAt(k, obj.matrix);
        mesh.setColorAt(
          k,
          new T.Color(
            g.event === 8 && value
              ? "#cfdee5"
              : l.dry
                ? "#b8ac4e"
                : value
                  ? value > 1
                    ? "#25853c"
                    : "#50a13e"
                  : (i % 7) % 2
                    ? "#9edc55"
                    : "#88c848",
          ),
        );
        if (value)
          for (let j = 0; j < 14; j++) {
            obj.position.set(
              pos.x + Math.sin(k * 2 + j * 14.527) * 0.91,
              0.178,
              pos.z + Math.cos(j * 71.6 + k) * 0.872,
            );
            if (Math.abs(obj.position.x - h.x + 4 * h.s) < 1.19) continue;
            obj.rotation.z = Math.sin(j * 13) * 0.53;
            obj.scale.set(0.9, value * 1.15, 1);
            obj.updateMatrix();
            grass.setMatrixAt(n, obj.matrix);
            grass.setColorAt(n++, new T.Color(j % 2 ? "#8dca49" : "#408437"));
          }
      }
    }
    grass.count = n;
    for (const m of [mesh, grass]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  };
}
export class View {
  constructor(high = true) {
    this.canvas = document.getElementById("stage");
    this.labels = document.getElementById("labels");
    this.ctx = this.labels.getContext("2d");
    this.high = high;
    this.renderer = new T.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.cam = new T.PerspectiveCamera(42, 1, 0.1, 185);
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.resize();
  }
  resize() {
    this.dirty = true;
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight),
      d = Math.min(
        devicePixelRatio,
        1.7,
        Math.sqrt((this.high ? 2100000 : 440000) / w / h),
      );
    this.renderer.setPixelRatio(d);
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = this.high;
    this.labels.width = w * d;
    this.labels.height = h * d;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  init(menu) {
    this.dirty = true;
    if (this.cache) for (const o of this.cache.values()) dispose(o);
    this.cache = null;
    dispose(this.scene);
    const s = (this.scene = new T.Scene());
    this.menu = null;
    this.sun = new T.DirectionalLight(0xffedce, 2.18);
    this.amb = new T.HemisphereLight(0xfffaff, 0xc4c3e0, 1.68);
    this.sun.castShadow = true;
    this.sun.position.set(-11, 18, 10);
    this.sun.shadow.mapSize.set(1024, 1024);
    const size = menu ? 13 : 20;
    Object.assign(this.sun.shadow.camera, {
      left: -size,
      right: size,
      top: size,
      bottom: -size,
      near: 0.4,
      far: 75,
    });
    this.sun.shadow.normalBias = 0.032;
    this.sun.shadow.bias = -0.00022;
    this.sun.shadow.camera.updateProjectionMatrix();
    s.background = new T.Color("#65c8f4");
    s.fog = new T.Fog("#b4ebff", menu ? 16 : 19, menu ? 48 : 58);
    s.add(this.sun, this.amb, this.sun.target);
    this.ctx.clearRect(0, 0, this.w, this.h);
    return s;
  }
  home(who) {
    this.menu = title(this.init(true), who);
  }
  start(g, me) {
    let s = this.init(false);
    this.me = me;
    this.cam.fov = 44;
    this.yaw = me >= 2 ? Math.PI : 0;
    this.zoom = 1;
    this.pitch = 0.71;
    const p = g.players[me];
    this.x = p.x;
    this.z = p.z;
    this.land = group(s);
    this.homes = ground(this.land);
    this.homes.forEach((r, i) => {
      r.paint.userData.local = true;
      const h = lots[i];
      r.glow = group(this.land);
      const gold = new T.MeshBasicMaterial({ color: 0xffce68 });
      gold.userData.local = true;
      for (const j of [-7.61, -0.242])
        for (const v of [3, -5]) {
          const q = point(h, j, v);
          box(
            r.glow,
            gold,
            q.x,
            2.13,
            q.z + (v === 3 ? 0.35 : -0.35) * h.f,
            2.09,
            1.61,
            0.009,
          );
        }
    });
    this.water = box(
      s,
      new T.MeshBasicMaterial({
        color: 0x42a4c6,
        transparent: true,
        opacity: 0.69,
      }),
      0,
      0.15,
      0,
      11.74,
      0.08,
      7.84,
    );
    this.water.material.userData.local = true;
    this.glows = [];
    for (let i of [-21, -8, 8, 21])
      for (let j of [-1, 1]) {
        const light = new T.MeshBasicMaterial({
          color: 0xffda78,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
          blending: T.AdditiveBlending,
        });
        light.userData.local = true;
        const lamp = tube(
          this.land,
          light,
          i,
          2.45,
          3.86 * j,
          2.55,
          4.53,
          0.069,
          18,
        );
        this.glows.push(lamp);
      }
    this.grass = lawns(this.land);
    this.shadows = shadow(s);
    this.cache = new Map();
    this.objs = new Map();
    this.room = group(s);
    box(this.room, "a97653", 0, 0.02, 0, 12, 0.1, 8);
    for (let k = -5; k <= 5; k++)
      box(this.room, "764c41", k, 0.073, 0, 0.025, 0.018, 8);
    for (let j of [-1, 1]) {
      box(this.room, "536079", 5.99 * j, 0.819, 0, 0.189, 1.619, 8);
      box(this.room, "536079", 0, 0.819, 3.99 * j, 12, 1.619, 0.192);
    }
    trim(this.room);
    this.chars = [...g.players, ...g.people].map((q, i) => {
      let m = dad(
        s,
        i < 4
          ? q
          : {
              shirt: i - 4,
              skin: i % 4,
              hair: i % 5,
              hat: i === 8 ? 0 : i % 4,
            },
        i === 8,
      );
      m.marker = ring(s, colors[i] || "#ffd45f", 0, 0.143, 0, 0.75, 0.046);
      m.marker.rotation.x = -Math.PI / 2;
      return m;
    });
    this.focus = ring(s, "fff08a", 0, 0.154, 0, 1, 0.044);
    this.focus.rotation.x = -Math.PI / 2;
    this.preview = box(
      s,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
      0,
      0.4,
      0,
      1,
      1,
      1,
    );
    this.preview.material.userData.local = true;
    this.patrol = group(s);
    for (let i = -4; i <= 4; i++) {
      const g = group(this.patrol);
      g.rotation.y = i * 0.228;
      box(g, "fcda73", 0, 0, 2.9, 0.05, 0.02, 5.6);
    }
    trim(this.patrol);
  }
  draw(g, t, dt) {
    const { cam, renderer, ctx, w, h, scene: s } = this;
    if (this.menu) {
      this.menu(t, cam, w, h);
      renderer.render(s, cam);
      return;
    }
    if (!g) return;
    ctx.clearRect(0, 0, w, h);
    const p = g.players[this.me],
      smooth = 1 - Math.exp(-dt * 16),
      hard = Math.hypot(p.x - this.x, p.z - this.z) > 7;
    this.x = mix(this.x, p.x, hard ? 1 : smooth);
    this.z = mix(this.z, p.z, hard ? 1 : smooth);
    let x = this.x,
      z = this.z;
    const r = this.zoom * (w < h ? 20 : 15.9),
      a = this.yaw,
      tilt = p.level ? 1.04 : this.pitch;
    cam.position.set(
      x + Math.sin(a) * r * Math.cos(tilt),
      r * Math.sin(tilt) + 1.29,
      z + Math.cos(a) * r * Math.cos(tilt),
    );
    cam.lookAt(x, 0.79, z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const lightness = clamp(
      0.5 + 0.9 * Math.sin(((g.hour - 6) * Math.PI) / 12),
      0,
      1,
    );
    this.sun.position.set(x - 11 * Math.cos((g.hour - 10) * 0.22), 18, z + 11);
    this.sun.target.position.set(x, 0, z);
    this.sun.intensity = 0.32 + lightness * (g.event === 1 ? 0.79 : 1.89);
    for (const lamp of this.glows)
      lamp.visible = lightness < 0.6 && g.event !== 4;
    this.water.visible = p.level === 1 && g.yards[p.house].flood > 0;
    if (this.water.visible)
      this.water.position.set(
        lots[p.house].x - 4 * lots[p.house].s,
        0.09 + g.yards[p.house].flood * 0.006 + 0.02 * Math.sin(t * 2),
        lots[p.house].z - lots[p.house].f,
      );
    this.amb.intensity = 1.23 + lightness * 0.535;
    this.amb.color.setRGB(0.54 + 0.45 * lightness, 0.61 + 0.36 * lightness, 1);
    s.background.setHex(0x182c5c).lerp(new T.Color(0x87d7ff), lightness);
    s.fog.color.copy(s.background);
    this.land.visible = !p.level;
    this.room.visible = !!p.level;
    if (p.level) {
      let h = lots[p.house];
      this.room.position.set(h.x - 4 * h.s, 0, h.z - h.f);
    }
    const cut = [];
    this.homes.forEach((r, i) => {
      const h = lots[i];
      const open = Array.from({ length: 7 }, (_, j) => ({
        x: mix(x, cam.position.x, j * 0.115),
        z: mix(z, cam.position.z, j * 0.115),
      })).some(
        (q) => Math.abs(h.x - q.x) < 11.1 && Math.abs(h.z - h.f - q.z) < 4.62,
      );
      cut[i] = open;
      r.side.visible = r.top.visible = !open;
      r.inside.visible = open;
      r.lock.visible = g.yards[i].lock > 0;
      r.paint.color.set("#" + palette[g.yards[i].paint]);
      r.glow.visible = !open && lightness < 0.55 && light(g, i);
    });
    this.grass(g);
    const occluded = (q) => {
      if ((q.level || 0) !== p.level || (p.level && parcel(q)?.i !== p.house))
        return true;
      let l = parcel(q);
      return !p.level && l && !cut[l.i] && indoor(l, q);
    };
    const tag = (q, y, text, color = "#ffffff", size = 12, edge = false) => {
      v.set(q.x, y, q.z).project(cam);
      if (v.z > 1 || v.z < 0) return;
      let u = (v.x + 1) * w * 0.5,
        d = (1 - v.y) * h * 0.5;
      if (!edge && (u < 0 || u > w || d < 0 || d > h)) return;
      if (edge) {
        u = clamp(u, 65, w - 65);
        d = clamp(d, 90, h - 118);
      }
      ctx.font = "900 " + size + "px Nunito,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let width = ctx.measureText(text).width + 16;
      ctx.fillStyle = "#092c32ea";
      ctx.beginPath();
      ctx.roundRect(u - width / 2, d - size * 0.9, width, size * 1.86, 8);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(text, u, d + 0.6);
    };
    this.shadows.start();
    for (const [i, q] of [...g.players, ...g.people].entries()) {
      const r = this.chars[i],
        o = r.root;
      const isMe = i === p.i,
        police = i === 8,
        npc = i >= 4;
      const driving = item(g, q.ride)?.k;
      o.visible =
        !occluded(q) &&
        (!q.hidden || isMe) &&
        dist(p, q) < 34 &&
        driving !== "truck";
      r.marker.visible = o.visible && !npc;
      if (!o.visible) {
        if (driving === "truck" && !occluded(q) && !isMe)
          tag(q, 2.86, q.name, colors[q.i]);
        continue;
      }
      let moving = npc ? q.wait <= 0 && q.state !== "Asleep" : q.walking;
      r.animate(
        t + i,
        moving,
        q.carry >= 0 || q.held >= 0,
        q.ride >= 0,
        q.ko || q.sleep || q.trap,
        q.sneak,
        q.combo > 0.16,
      );
      const snap =
        (isMe && !this.remote) ||
        Math.hypot(o.position.x - q.x, o.position.z - q.z) > 4;
      o.position.x = mix(o.position.x, q.x, snap ? 1 : smooth);
      o.position.z = mix(o.position.z, q.z, snap ? 1 : smooth);
      o.position.y += 0.1 + (q.y || 0) + (driving === "tractor" ? 0.56 : 0);
      if (driving === "mower" || driving === "tractor") {
        o.position.x -= Math.sin(q.a) * 0.38;
        o.position.z -= Math.cos(q.a) * 0.38;
      }
      o.rotation.y = turn(o.rotation.y, q.a, snap ? 1 : smooth);
      r.marker.position.set(q.x, 0.163, q.z);
      this.shadows.stamp(q.x, 0.125, q.z, 2);
      if (isMe && q.spray > 0)
        for (let j = 0; j < 7; j++) {
          v.set(
            q.x + Math.sin(t * 8 + j) * 0.81,
            0.417 + 0.45 * Math.cos(j + t * 9),
            q.z + Math.cos(j + t * 6),
          ).project(cam);
          ctx.fillStyle = "#cff77c";
          ctx.fillRect((w * (v.x + 1)) / 2, (h * (1 - v.y)) / 2, 4, 5);
        }
      let label = q.jail
        ? "In custody"
        : q.trap
          ? "Trapped"
          : q.ko
            ? "★   ★   ★"
            : q.sleep
              ? "Z z z"
              : q.hidden
                ? "Hidden"
                : q.call
                  ? "Help!"
                  : q.sneak
                    ? "Sneaking"
                    : q.heat > 0
                      ? "Wanted"
                      : isMe
                        ? ""
                        : npc
                          ? police
                            ? q.target >= 0
                              ? "Police!"
                              : "Patrol"
                            : q.state === "Strolling"
                              ? ""
                              : q.state
                          : q.name;
      if (label && dist(q, p) < 20)
        tag(
          q,
          (q.y || 0) + (q.ride >= 0 ? 4 : 3.33),
          label,
          q.heat || police ? "#ff926b" : colors[i] || "#ffea98",
          isMe ? 13 : 11,
        );
    }
    const cop = g.people[4];
    this.patrol.visible = !p.level && !!p.heat && dist(cop, p) < 16;
    this.patrol.rotation.y = cop.a;
    this.patrol.position.set(cop.x, 0.138, cop.z);
    const active = target(g, p);
    this.focus.visible = !!active && p.ride < 0 && p.carry < 0 && !p.ko;
    if (active) {
      this.focus.position.set(active.x, 0.154, active.z);
      this.focus.scale.setScalar((catalog[active.k]?.[3] || 1) * 0.44 + 0.4);
    }
    const held = item(g, p.carry);
    this.preview.visible = held?.k === "kit";
    if (this.preview.visible) {
      const q = plan(g, p, held.build),
        size = catalog[held.build][3];
      this.preview.position.set(q.x, 0.36, q.z);
      this.preview.scale.set(size, 0.67, size);
      this.preview.material.color.set(q.error ? 0xff6144 : 0x74ffb3);
    }
    const live = new Set();
    for (const q of g.items) {
      live.add(q.id);
      const key = [q.k, q.tint || 0, !!q.empty].join(".");
      let m = this.objs.get(q.id);
      if (!m || m.key !== key) {
        if (m) s.remove(m);
        if (!this.cache.has(key))
          this.cache.set(key, prop(q.k, q.tint, !!q.empty));
        m = this.cache.get(key).clone();
        m.key = key;
        s.add(m);
        this.objs.set(q.id, m);
      }
      m.visible = !occluded(q) && dist(q, p) < 39;
      if (!m.visible) continue;
      let user = g.players[q.user],
        isHeld = user?.carry === q.id,
        isRide = user?.ride === q.id;
      let y = q.y + 0.091;
      m.scale.setScalar(isHeld ? Math.min(1, 1.82 / catalog[q.k][3]) : 1);
      const lerp =
        this.remote &&
        isRide &&
        Math.hypot(m.position.x - q.x, m.position.z - q.z) < 4;
      m.position.set(
        lerp ? mix(m.position.x, q.x, smooth) : q.x,
        y,
        lerp ? mix(m.position.z, q.z, smooth) : q.z,
      );
      m.rotation.set(
        0,
        lerp ? turn(m.rotation.y, q.a, smooth) : q.a,
        q.life <= 0 ? 0.26 : 0,
      );
      if (q.k === "dog" && q.active > 0)
        m.position.y += Math.abs(Math.sin(t * 10)) * 0.18;
      if (q.k === "chicken") m.rotation.z = 0.2 * Math.sin(t * 6 + q.x);
      if (q.k === "grill" && g.yards[parcel(q)?.i]?.party > 0) {
        for (let j = 0; j < 9; j++) {
          const d = (t * 0.6 + j * 0.128) % 1;
          v.set(
            q.x + Math.sin(j) * 0.4 + d * 0.5,
            1.26 + 2.38 * d,
            q.z + Math.cos(j) * 0.25,
          ).project(cam);
          if (v.z > 1 || v.z < 0) continue;
          ctx.fillStyle = "rgba(255,245,210," + 0.45 * (1 - d) + ")";
          ctx.beginPath();
          ctx.arc(
            (w * (v.x + 1)) / 2,
            (h * (1 - v.y)) / 2,
            4 + 9 * d,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      if (isHeld) {
        m.position.set(
          user.x + 0.89 * Math.sin(user.a),
          y + 1.019,
          user.z + 0.89 * Math.cos(user.a),
        );
        m.rotation.z = Math.sin(t * 7) * 0.061;
      } else {
        const w = catalog[q.k][3];
        this.shadows.stamp(q.x, 0.115, q.z, w * 1.76, w * 1.94);
        if (q.vy && q.y > 0.2) m.rotation.x = t * 6;
        if (q.id === p.delivery && q.user < 0 && dist(q, p) <= 10)
          tag(q, 2.134 + 0.17 * Math.sin(t * 4), "Delivery", "#ffde63", 12);
        if (!q.life && q !== active && dist(p, q) < 7)
          tag(q, 2.637, "Broken", "#ff9275");
        if (q.active > 0 && q.k === "lights" && light(g, q.owner)) {
          for (let j = -3; j <= 3; j++) {
            const dx = 0.33 * j;
            v.set(
              q.x + Math.cos(q.a) * dx,
              2.12 + 0.05 * Math.abs(j),
              q.z - Math.sin(q.a) * dx,
            ).project(cam);
            if (v.z > 1 || v.z < 0) continue;
            ctx.fillStyle = ["#fc566c", "#ffe562", "#62fff0"][(j + 3) % 3];
            ctx.beginPath();
            ctx.arc((w * (v.x + 1)) / 2, (h * (1 - v.y)) / 2, 4, 0, 7);
            ctx.fill();
          }
        }
        if (
          q.active > 0 &&
          ["hose", "sprinkler", "irrigation", "washer", "sentry"].includes(q.k)
        ) {
          for (let j = 0; j < 34; j++) {
            let k = (t * 1.17 + j * 0.137) % 1;
            v.set(
              q.x + Math.sin(j * 13) * 3 * k,
              y + 5 * k * (1 - k) + 0.5,
              q.z + Math.cos(j * 13) * 3 * k,
            ).project(cam);
            ctx.fillStyle = "#abf2ff";
            ctx.fillRect(((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2, 3, 4);
          }
        }
      }
    }
    for (let [id, m] of this.objs)
      if (!live.has(id)) {
        s.remove(m);
        this.objs.delete(id);
      }
    if (!p.level) {
      for (let st of stations)
        if (
          (st.owner < 0 || dist(st, p) < 4) &&
          dist(st, p) < 20 &&
          !occluded(st)
        )
          tag(
            st,
            st.owner < 0 ? 4 : 2.1,
            st.k,
            colors[st.owner] || "#ffda79",
            11,
          );
      for (const h of lots)
        if (!cut[h.i] && dist(h, p) < 26) {
          const l = g.yards[h.i];
          tag(
            h,
            6.86,
            (l.party ? "BBQ · " : l.power ? "Outage · " : "") +
              (h.i === p.i ? "Your home" : g.players[h.i].name),
            colors[h.i],
            12,
          );
        }
    }
    if (g.event === 1 || g.event === 8)
      for (let j = 0; j < 125; j++) {
        ctx.fillStyle = "#ecfcff88";
        ctx.fillRect(
          (w + Math.sin(j) * w + t * 65) % w,
          (j * 77 + t * (g.event === 1 ? 650 : 70)) % h,
          g.event === 1 ? 1 : 4,
          g.event === 1 ? 14 : 4,
        );
      }
    const goal = this.waypoint || item(g, p.delivery);
    if (goal && dist(goal, p) > 6) {
      const dx = goal.x - p.x,
        dz = goal.z - p.z,
        r = Math.atan2(
          Math.cos(a) * dx - Math.sin(a) * dz,
          -Math.sin(a) * dx - Math.cos(a) * dz,
        );
      ctx.save();
      ctx.translate(
        w * 0.5 + Math.sin(r) * Math.min(w, h) * 0.215,
        h * 0.5 - Math.cos(r) * Math.min(w, h) * 0.215,
      );
      ctx.rotate(r);
      ctx.strokeStyle = "#102e36";
      ctx.lineWidth = 3;
      ctx.fillStyle = "#ffdc4d";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(-10, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.rotate(-r);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff8ca";
      ctx.font = "14px Lilita";
      const label = Math.ceil(dist(goal, p)) + " m";
      ctx.strokeText(label, 0, 24);
      ctx.fillText(label, 0, 24);
      ctx.restore();
    }

    this.shadows.end();
    renderer.render(s, cam);
  }
}
