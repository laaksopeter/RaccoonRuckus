import {
  T,
  group,
  box,
  ball,
  ring,
  bake,
  raccoon,
  npc,
  itemModel,
  vehicle,
} from "./models.js";
import { maps, colors, bin, loot, clamp, distance, inside } from "./catalog.js";
import { lighting, town, titleScene, glow } from "./scenery.js";
import { value, load } from "./game.js";
const v = new T.Vector3(),
  ink = "#121932";
function discard(s) {
  if (!s) return;
  s.traverse((o) => {
    if (o.geometry?.userData.baked || (o.isMesh && o.material.map))
      o.geometry.dispose();
    if (o.material?.map) {
      if (o.material.map.image?.width === 1536) o.material.map.dispose();
      o.material.dispose();
    }
  });
}
const lerpAngle = (x, y, k) =>
  x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * k;
export class View {
  constructor() {
    this.canvas = document.querySelector("#stage");
    this.hud = document.querySelector("#labels");
    this.ctx = this.hud.getContext("2d");
    this.r = new T.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.cam = new T.PerspectiveCamera(37, 1, 0.08, 150);
    this.yaw = 0;
    this.zoom = 1;
    this.high = true;
    this.width = 0;
    this.resize();
  }
  resize() {
    let w = innerWidth,
      h = innerHeight,
      d = Math.min(
        devicePixelRatio,
        this.high ? 1.6 : 1,
        Math.sqrt((this.high ? 2450000 : 1150000) / w / h),
      );
    this.width = w;
    this.height = h;
    this.r.setPixelRatio(d);
    this.r.setSize(w, h, false);
    this.hud.width = w * d;
    this.hud.height = h * d;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  title(prefs) {
    discard(this.scene);
    this.game = null;
    this.menu = titleScene(prefs);
    this.scene = this.menu.s;
    this.high = prefs.quality !== 0;
    this.resize();
  }
  start(g, me) {
    discard(this.scene);
    this.menu = null;
    this.game = g;
    this.me = me;
    let s = (this.scene = new T.Scene());
    lighting(s, false);
    this.town = town(s, g);
    let baseShadow = glow(s, 0x14132e, 0, 0, 0, 1, 0.79, true);
    s.remove(baseShadow);
    this.blobs = new T.InstancedMesh(
      baseShadow.geometry,
      baseShadow.material,
      128,
    );
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 2;
    s.add(this.blobs);
    this.shadowObject = baseShadow;
    this.sun = s.children.find((n) => n.isDirectionalLight);
    this.ambient = s.children.find((n) => n.isHemisphereLight);
    this.mapTime = 0;
    this.characters = g.players.map((p, i) => {
      let a = p.guard ? { root: npc(7) } : raccoon(colors[i], p.hat, p.fur);
      if (!p.guard) a.root.scale.setScalar(0.69);
      let holder = group(s);
      holder.add(a.root);
      a.holder = holder;
      a.aura = ring(
        s,
        colors[i],
        p.x,
        0.153,
        p.z,
        i === me ? 1.04 : 0.8,
        0.047,
      );
      a.aura.rotation.x = -Math.PI / 2;
      a.shadow = glow(s, 0x161930, 0, 0.149, 0, 2.89, 0.87, true);
      a.crate = box(s, "a66544", 0, 0, 0, 1.51, 1.47, 1.37, 0.05);
      a.cage = group(s);
      for (let j = 0; j < 10; j++)
        box(
          a.cage,
          "68799a",
          Math.sin(j * 0.628) * 1.19,
          1.19,
          Math.cos(j * 0.628) * 1.19,
          0.09,
          2.38,
          0.09,
        );
      for (let y of [0.1, 2.31])
        ring(a.cage, "879ab4", 0, y, 0, 1.19, 0.085).rotation.x = Math.PI / 2;
      bake(a.cage);
      return a;
    });
    this.people = g.actors.map((a) => {
      let q = npc(a.kind, maps[g.c.map][6]);
      s.add(q);
      q.position.set(a.x, 0, a.z);
      return q;
    });
    this.items = g.items.map((o) => this.makeItem(o));
    this.rides = g.cars.map((o) => {
      let veh = vehicle(o.type);
      s.add(veh);
      return veh;
    });
    this.traps = Array.from({ length: 4 }, () => {
      let q = ring(s, "ff4c64", 0, 0.16, 0, 0.87, 0.113);
      q.rotation.x = -Math.PI / 2;
      return q;
    });
    this.timers = g.w.props.map((o) => {
      let q = ring(s, "61edfc", o.x, 0.197, o.z, 1.3, 0.033);
      q.rotation.x = -Math.PI / 2;
      return q;
    });
    this.yaw = 0;
    this.cam.clearViewOffset();
    this.cam.fov = 39;
    this.center = { x: g.players[me].x, z: g.players[me].z };
    this.stars = [];
  }
  makeItem(o) {
    let a = itemModel(o.id);
    this.scene.add(a);
    let circle = ring(
      this.scene,
      value(this.game, o.id) >= 150 ? "ffd456" : "a8fbdf",
      0,
      0,
      0,
      0.52,
      0.048,
    );
    circle.rotation.x = -Math.PI / 2;
    return { a, circle, id: o.id };
  }
  project(x, y, z) {
    v.set(x, y, z).project(this.cam);
    return [(v.x + 1) * this.width * 0.5, (1 - v.y) * this.height * 0.5];
  }
  tag(x, y, z, txt, col = "#fff", size = 14) {
    let [u, l] = this.project(x, y, z);
    if (u < 0 || l < 0 || u > this.width || l > this.height) return;
    this.label(u, l, txt, col, size);
  }
  label(x, y, txt, col, size = 14) {
    let a = this.ctx;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.font = "900 " + size + "px Nunito, sans-serif";
    let w = a.measureText(txt).width + 14;
    a.fillStyle = "#101632e8";
    a.beginPath();
    a.roundRect(x - w / 2, y - size * 0.84, w, size * 1.68, 8);
    a.fill();
    a.fillStyle = col;
    a.fillText(txt, x, y + 1);
  }
  marker(obj, text, col) {
    let [x, y] = this.project(obj.x, 2.13, obj.z),
      w = this.width,
      h = this.height;
    let a = Math.atan2(y - h / 2, x - w / 2),
      far = x < 48 || x > w - 48 || y < 90 || y > h - 70;
    if (far) {
      let m = Math.min(
        (w * 0.5 - 54) / Math.abs(Math.cos(a)),
        (h * 0.5 - 101) / Math.abs(Math.sin(a)),
      );
      x = w * 0.5 + m * Math.cos(a);
      y = h * 0.5 + m * Math.sin(a);
      let c = this.ctx;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(51, 0);
      c.lineTo(41, -7);
      c.lineTo(41, 7);
      c.fill();
      c.restore();
    }
    this.label(x, y, text, col, 13);
  }
  draw(t, dt) {
    let cam = this.cam,
      w = this.width,
      h = this.height,
      ctx = this.ctx;
    if (w !== innerWidth || h !== innerHeight) {
      this.resize();
      w = this.width;
      h = this.height;
    }
    ctx.clearRect(0, 0, w, h);
    if (this.menu) {
      this.menu.draw(cam, t, w, h);
      this.r.render(this.scene, cam);
      return;
    }
    const g = this.game,
      p = g.players[this.me],
      home = bin(p.i),
      smoothing = 1 - Math.exp(-dt * 13);
    let dist = this.zoom * (w < h ? 27 : 21.8);
    if (distance(p, this.center) > 9) {
      this.center.x = p.x;
      this.center.z = p.z;
    }
    this.center.x += (p.x - this.center.x) * smoothing;
    this.center.z += (p.z - this.center.z) * smoothing;
    let { x, z } = this.center;
    cam.aspect = w / h;
    cam.position.set(
      x + Math.sin(this.yaw) * dist * 0.594,
      dist * 0.81,
      z + Math.cos(this.yaw) * dist * 0.594,
    );
    cam.lookAt(x, 0.36, z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    let index = 0;
    const shadow = (o, size) => {
      let b = this.shadowObject;
      b.position.set(o.x - 0.104, 0.164, o.z + 0.127);
      b.scale.set(size, size * 0.88, 1);
      b.updateMatrix();
      this.blobs.setMatrixAt(index++, b.matrix);
    };
    let sunrise = g.c.mode !== 6 ? Math.max(0, 1 - g.left / 65) : 0;
    this.sun.intensity = g.event === 0 ? 0.36 : 1.43 + sunrise * 1.28;
    this.ambient.intensity = g.event === 0 ? 1.25 : 1.69 + sunrise * 0.41;
    let cut = [];
    for (let house of g.w.houses) {
      let i = house.i,
        dx = Math.abs(house.x - x),
        dz = Math.abs(house.z - z);
      let open =
        (dx < 13.7 && dz < 10.5) ||
        (Math.abs(house.x - x - Math.sin(this.yaw) * 5) < 11 &&
          Math.abs(house.z - z - Math.cos(this.yaw) * 5) < 8.5) ||
        p.scan > 0;
      cut[i] = open;
      this.town.walls[i].visible = this.town.roofs[i].visible = !open;
    }
    const hidden = (o) => g.w.houses.some((q) => !cut[q.i] && inside(o, q));
    this.timers.forEach((q, i) => (q.visible = !!g.timers[i]));
    this.traps.forEach((q, i) => {
      q.visible = !!g.traps[i];
      if (q.visible) q.position.set(g.traps[i].x, 0.187, g.traps[i].z);
    });
    for (let q of g.players) {
      let r = this.characters[q.i],
        u = r.holder;
      u.visible = !hidden(q) && !q.hidden;
      let d = distance({ x: u.position.x, z: u.position.z }, q);
      u.position.lerp(
        v.set(q.x, q.y + (q.ride >= 0 ? 0.41 : 0), q.z),
        q.i === this.me || d > 3.5 ? 1 : smoothing,
      );
      u.rotation.y = lerpAngle(u.rotation.y, q.angle, 1 - Math.exp(-dt * 21));
      r.root.rotation.x = q.stun || q.dive || q.pose ? 1.36 : 0;
      r.root.position.y =
        q.stun || q.dive || q.pose ? 0.57 : q.sneak ? -0.237 : 0;
      r.animate?.(t + q.i, q.walking, q.bag.length > 0 || q.ride >= 0);
      r.aura.position.set(q.x, 0.173, q.z);
      r.aura.visible =
        u.visible && (q.i === this.me || !q.safe || t % 0.3 < 0.17);
      r.crate.visible = q.hidden > 0;
      r.crate.position.set(q.x, 0.828, q.z);
      r.cage.visible = !!q.cage;
      r.cage.position.set(q.x, 0.14, q.z);
      r.shadow.position.set(q.x, 0.154, q.z);
      if (u.visible && (q.i === this.me || distance(p, q) > 1.58)) {
        let label =
          q.i === this.me
            ? q.stun
              ? "Dazed"
              : q.safe > 3
                ? "Safe"
                : q.bankFlash
                  ? "+" + q.score
                  : "YOU"
            : q.name;
        if (q.help >= 0) label = "Helping";
        this.tag(
          q.x,
          q.y + (q.bag.length ? 3.26 : 2.67),
          q.z,
          label,
          colors[q.i],
          q.i === this.me ? 12 : 13,
        );
      }
    }
    g.actors.forEach((a, i) => {
      let m = this.people[i];
      m.visible =
        !hidden(a) &&
        !(a.kind === 6 && g.event !== 7 && Math.max(...g.heat) < 82);
      if (!m.visible) return;
      shadow(a, 2.26);
      m.position.lerp(
        v.set(a.x, a.walking ? Math.abs(Math.sin(t * 9 + i)) * 0.145 : 0, a.z),
        smoothing,
      );
      m.rotation.y = lerpAngle(m.rotation.y, a.angle, smoothing);
      m.rotation.z = a.stun
        ? 0.76
        : Math.sin(t * 8 + i) * (a.walking ? 0.066 : 0.02);
      if (a.mad || a.friend || a.invest || a.stun)
        this.tag(
          a.x,
          a.kind === 4 || a.kind === 5 ? 1.86 : 3.15,
          a.z,
          a.stun ? "Zzz" : a.friend ? "♥" : a.mad ? "!" : "?",
          a.friend ? "#5dffbe" : a.mad ? "#ff786c" : "#ffdc6a",
          17,
        );
    });
    for (let o of g.cars) {
      shadow(o, 3);
      let m = this.rides[o.i];
      m.rotation.y = o.owner >= 0 ? g.players[o.owner].angle : o.angle;
      m.position.set(o.x, o.y + 0.07, o.z);
    }
    let special;
    for (let o of g.items) {
      let m = this.items[o.i];
      if (m.id !== o.id) {
        this.scene.remove(m.a, m.circle);
        discard(m.a);
        m = this.items[o.i] = this.makeItem(o);
      }
      let q = g.players[o.owner],
        held = q && q.bag.at(-1) === o.i;
      m.a.visible =
        (o.owner === -1 && !hidden(o)) || (!!held && !hidden(q) && !q.hidden);
      m.circle.visible = m.a.visible && !q;
      if (
        (o.id === 20 && g.c.mode === 4) ||
        (o.id === 19 && g.c.mode === 2 && o.owner !== -2)
      )
        special = q || o;
      if (!m.a.visible) continue;
      let weight = loot[o.id][2],
        highlight =
          p.scan ||
          (g.c.mode === 3 && p.list.includes(o.id) && !p.found.includes(o.id));
      let scale = (weight >= 3 ? 1.44 : 1.14) * (highlight ? 1.23 : 1);
      m.a.scale.setScalar(scale);
      if (held) {
        m.a.position.set(
          q.x + Math.sin(q.angle) * 0.84,
          q.y + (weight >= 3 ? 1.75 : 0.66),
          q.z + Math.cos(q.angle) * 0.84,
        );
        m.a.rotation.set(0, q.angle, Math.sin(t * 9) * 0.04);
      } else {
        shadow(o, weight >= 3 ? 2.57 : 1.74);
        m.a.position.set(
          o.x,
          0.22 + o.y + 0.063 * Math.sin(o.i + t * 2.5),
          o.z,
        );
        m.a.rotation.set(0, o.spin + o.i * 3.6 + Math.sin(t * 0.96) * 0.34, 0);
        m.circle.position.set(o.x, 0.16, o.z);
        if (highlight && distance(o, p) < 14)
          this.tag(
            o.x,
            o.y + 1.59,
            o.z,
            loot[o.id][0] + " $" + value(g, o.id),
            "#ffe282",
            12,
          );
        else if (value(g, o.id) >= 150) {
          let [u, l] = this.project(o.x + 0.3, 1.32 + o.y, o.z);
          ctx.fillStyle = "#ffe589";
          ctx.font =
            "bold " + (13 + Math.sin(t * 5 + o.i) * 4) + "px sans-serif";
          ctx.fillText("✦", u, l);
        }
      }
    }
    this.blobs.count = index;
    this.blobs.instanceMatrix.needsUpdate = true;
    if (
      !p.guard &&
      g.c.mode !== 4 &&
      (p.bag.length || distance(p, home) < 8) &&
      distance(p, home) > 2.2
    )
      this.marker(home, "MY BIN", colors[this.me]);
    if (special)
      this.marker(special, g.c.mode === 4 ? "GNOME" : "PIANO", "#ffe074");
    for (let e of g.feed)
      if (e.kind === "bank" && g.time - e.t < 1.1) {
        let b = bin(e.p),
          dt = g.time - e.t;
        for (let k = 0; k < 23; k++) {
          let [u, l] = this.project(
            b.x + Math.sin(k * 34) * dt * 3,
            1.84 + dt * ((k % 6) + 3) - 6 * dt * dt,
            b.z + Math.cos(k * 4) * dt * 2,
          );
          ctx.fillStyle = k % 2 ? "#ffc338" : colors[e.p];
          ctx.fillRect(u, l, 5, 6);
        }
      }
    if (g.event === 1 || g.c.map === 7) {
      ctx.fillStyle = "#d5f1ff81";
      for (let i = 0; i < 100; i++)
        ctx.fillRect(
          (i * 967 + t * 37) % w,
          (i * 193 + t * (g.event === 1 ? 650 : 60)) % h,
          2,
          g.event === 1 ? 12 : 3,
        );
    }
    this.r.render(this.scene, cam);
  }
}
