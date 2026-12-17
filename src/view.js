import { vanPosition, locked, needle, linedUp } from "./rescue.js";
import { Watch } from "./watch.js";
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
  controlTruck,
} from "./models.js";
import { maps, colors, bin, loot, clamp, distance, inside } from "./catalog.js";
import { lighting, town, titleScene, glow, objectModel } from "./scenery.js";
import { value, load, prompt, price, propLocation } from "./game.js";
const v = new T.Vector3(),
  ink = "#121932";
function discard(s) {
  if (!s) return;
  s.traverse((o) => {
    if (o.geometry?.userData.baked || (o.isMesh && o.material.map))
      o.geometry.dispose();
    if (o.material?.userData?.dynamic) o.material.dispose();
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
      g.items.length + 32,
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
      box(a.cage, "98613b", 0, 1.1, 1.17, 0.58, 0.57, 0.17, 0.11);
      box(a.cage, "ffc83d", 0, 1.1, 1.29, 0.51, 0.44, 0.1, 0.09);
      ball(a.cage, "352b46", 0, 1.11, 1.36, 0.072);
      bake(a.cage);
      a.van = controlTruck(s);
      a.beacon = glow(s, 0xff643d, 0, 0, 0, 3.7, 0.89);
      return a;
    });
    this.people = g.actors.map((a) => {
      let q = npc(a.kind, maps[g.c.map][6]);
      s.add(q);
      return q;
    });
    this.watch = new Watch(s, g, this.people);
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
    let a = objectModel(o, this.game);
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
    let aura =
      o.id === 65 ? glow(this.scene, 0xffbb5a, 0, 0, 0, 2.71, 0.69) : null;
    return { a, circle, id: o.id, aura };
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
  latch(p) {
    const c = this.ctx,
      x = this.width * 0.5,
      y = Math.min(this.height * 0.63, this.height - 134),
      w = Math.min(246, this.width * 0.65);
    c.save();
    c.translate(x, y);
    c.fillStyle = "#111937f5";
    c.beginPath();
    c.roundRect(-w / 2 - 14, -30, w + 28, 76, 16);
    c.fill();
    c.font = "900 15px Nunito,sans-serif";
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillStyle = p.cage <= 6 ? "#ff8661" : "#fff2cb";
    c.fillText("Animal control in " + Math.ceil(p.cage) + "s", 0, -12);
    c.fillStyle = "#605579";
    c.fillRect(-w / 2, 2, w, 11);
    c.fillStyle = "#53eec3";
    c.fillRect(-0.21 * w, 2, 0.42 * w, 11);
    c.fillStyle = linedUp(p) ? "#fff" : "#ffd373";
    c.fillRect((needle(p) - 0.5) * w - 3, -2, 6, 19);
    for (let i = 0; i < 3; i++) {
      let a = (i - 1) * w * 0.33 - w * 0.14;
      c.fillStyle = "#475370";
      c.fillRect(a, 26, w * 0.28, 7);
      c.fillStyle = "#ffcb59";
      c.fillRect(a, 26, w * 0.28 * clamp(p.locks - i, 0, 1), 7);
    }
    c.restore();
  }
  dizzy(q, t) {
    const a = this.ctx;
    const [x, y] = this.project(q.x, q.y + 1.78, q.z);
    for (let i = 0; i < 3; i++) {
      const theta = t * 4.4 + (i * 2 * Math.PI) / 3;
      a.save();
      a.translate(x + 24 * Math.cos(theta), y + 9 * Math.sin(theta));
      a.rotate(theta * 0.6);
      a.fillStyle = i === 1 ? "#fff4ac" : "#ffd04a";
      a.strokeStyle = "#58385c";
      a.lineWidth = 1.5;
      a.beginPath();
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 4 : 9;
        a.lineTo(
          Math.cos((j * Math.PI) / 5) * r,
          Math.sin((j * Math.PI) / 5) * r,
        );
      }
      a.closePath();
      a.stroke();
      a.fill();
      a.restore();
    }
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
    this.sun.intensity = g.event === 0 ? 0.36 : 1.01 + sunrise * 1.68;
    this.ambient.intensity = g.event === 0 ? 1.25 : 1.38 + sunrise * 0.62;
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
    this.timers.forEach((q, i) => {
      let at = propLocation(g, g.w.props[i]);
      q.visible = !!g.timers[i] && !!at;
      if (q.visible) q.position.set(at.x, 0.212, at.z);
    });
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
      r.animate?.(
        t + q.i,
        q.walking,
        q.bag.length > 0 || q.ride >= 0 || q.holding >= 0,
      );
      r.root.rotation.z = 0;
      r.root.position.z = 0;
      if (q.ko) {
        const flying =
          q.heldBy < 0 ? Math.min(1, Math.hypot(q.vx, q.vz) / 6) : 0;
        r.root.rotation.x = -1.49 + q.vy * 0.085;
        r.root.rotation.z = flying * Math.sin(t * 13) * 0.99;
        r.root.position.z = 0.74;
        r.root.position.y = 0.65 + flying * 0.28;
        if (u.visible) this.dizzy(q, t);
      }
      r.aura.position.set(q.x, 0.173, q.z);
      r.aura.visible =
        u.visible && (q.i === this.me || !q.safe || t % 0.3 < 0.17);
      r.crate.visible = q.hidden > 0;
      r.crate.position.set(q.x, 0.828, q.z);
      r.cage.visible = locked(q) || q.depart > 0;
      r.cage.position.set(q.x, q.y + 0.14, q.z);
      r.van.visible = r.beacon.visible = !!q.depart || (!!q.cage && q.cage < 6);
      if (r.van.visible) {
        const van = vanPosition(q);
        r.van.position.set(van.x, 0, van.z);
        r.van.rotation.y = van.angle;
        r.beacon.position.set(van.x - Math.sign(q.penX) * 2.25, 2.9, van.z);
        r.beacon.material.opacity = 0.48 + 0.39 * Math.sin(t * 12);
      }
      if (q.carrier >= 0) {
        r.root.rotation.x = -0.38;
        r.root.rotation.z = Math.sin(t * 13) * 0.12;
      }
      if (q.rattle > 0) r.cage.rotation.z = Math.sin(t * 46) * 0.049;
      else r.cage.rotation.z = 0;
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
        if (q.cage)
          label =
            (q.carrier >= 0 ? "Caught " : q.howl ? "Help! " : "Caged ") +
            Math.ceil(q.cage) +
            "s";
        else if (q.depart) label = "Animal control";
        else if (q.ko) label = "KO " + q.ko.toFixed(1) + "s";
        else if (q.holding >= 0) label = "Heave!";
        else if (q.chased > 0) label = "Spotted";
        else if (q.exposure > 0.06)
          label = "Seen " + Math.round(q.exposure * 100) + "%";
        else if (q.lift >= 0)
          label = "Lifting " + Math.round(q.progress * 100) + "%";
        else if (q.sneak && q.i === this.me) label = "Sneaking";

        this.tag(
          q.x,
          q.y + (q.holding >= 0 ? 4.45 : q.bag.length ? 3.26 : 2.67),
          q.z,
          label,
          colors[q.i],
          q.i === this.me ? 12 : 13,
        );
      }
    }
    this.watch.draw(this, g, p, t, dt, hidden, shadow);
    const selected =
      p.guard || p.cage || p.ko || p.depart || p.holding >= 0
        ? null
        : prompt(g, p).o;
    for (let o of g.cars) {
      const m = this.rides[o.i];
      m.visible = o.owner >= 0;
      if (!m.visible) continue;
      const rider = g.players[o.owner];
      m.position.set(rider.x, rider.y + 0.07, rider.z);
      m.rotation.y = rider.angle;
    }
    let special;
    const cargo = new Map();
    for (let o of g.items) {
      let m = this.items[o.i];
      if (m.id !== o.id) {
        this.scene.remove(m.a, m.circle);
        discard(m.a);
        m = this.items[o.i] = this.makeItem(o);
      }
      const q = g.players[o.owner],
        held = q && q.bag.at(-1) === o.i;
      const stored =
        o.owner <= -3 && o.owner > -100 ? g.cars[-o.owner - 3] : null;
      const riding = q?.ride >= 0 && q.ride % 4 === 0;
      const cart = stored || (riding ? g.cars[q.ride] : null);
      let base = cart || q || o;
      m.a.visible =
        !hidden(base) && (o.owner === -1 || !!cart || (!!held && !q.hidden));
      m.circle.visible = false;
      if (m.aura) {
        m.aura.visible = m.a.visible && o.owner === -1 && g.event !== 0;
        m.aura.position.set(o.x, o.y + 1.87, o.z);
      }
      if (
        (o.id === 20 && g.c.mode === 4) ||
        (o.id === 19 && g.c.mode === 2 && o.owner !== -2)
      )
        special = base;
      if (!m.a.visible) continue;
      const chosen = selected === o,
        weight = loot[o.id][2];
      const task =
        g.c.mode === 3 && p.list.includes(o.id) && !p.found.includes(o.id);
      const onFloor = o.owner === -1;
      const staticShape = o.id >= 60 || o.block !== undefined;
      let scale = staticShape
        ? 1
        : weight >= 3
          ? 1.4
          : o.support !== undefined
            ? 0.89
            : 1.1;
      if (cart) {
        let count = cargo.get(cart.i) || 0;
        cargo.set(cart.i, count + 1);
        m.a.scale.setScalar(scale * (o.width ? 0.34 : 0.68));
        m.a.position.set(
          cart.x + Math.sin(count * 3) * 0.25,
          0.56 + count * 0.21,
          cart.z + 0.27,
        );
        m.a.rotation.set(0, cart.angle, 0.1 * Math.sin(count * 2));
      } else if (held) {
        m.a.scale.setScalar(scale * (o.width ? 0.77 : 0.93));
        m.a.position.set(
          q.x + Math.sin(q.angle) * 0.72,
          q.y + (weight >= 3 ? 1.64 : 0.73),
          q.z + Math.cos(q.angle) * 0.72,
        );
        m.a.rotation.set(0, q.angle, 0.035 * Math.sin(t * 8));
      } else if (onFloor) {
        m.a.scale.setScalar(scale);
        if (!o.rug && o.y < 0.4)
          shadow(o, o.width ? o.width * 1.54 : weight >= 3 ? 2.68 : 1.61);
        const ground = o.rug ? 0.088 : 0.103;
        m.a.position.set(o.x, ground + o.y, o.z);
        m.a.rotation.set(
          0,
          o.spin + (staticShape ? 0 : Math.sin(o.i * 12) * 0.23),
          0,
        );
        const highlighted = (p.scan > 0 && distance(p, o) < 9.8) || task;
        m.circle.visible = chosen || highlighted;
        if (m.circle.visible) {
          const rad = o.width ? o.width * 0.546 : 0.586;
          m.circle.position.set(o.x, 0.215 + o.y, o.z);
          m.circle.scale.set(rad, o.depth ? o.depth * 0.61 : rad, rad);
        }
        if (highlighted && distance(p, o) < 9.1 && (!o.rug || chosen)) {
          this.tag(
            o.x,
            o.y + (o.height || 0.81) + 0.53,
            o.z,
            loot[o.id][0] + " $" + price(g, o),
            "#ffe282",
            11,
          );
        } else if (chosen) {
          const [x, y] = this.project(
            o.x,
            o.y + (o.height || 0.93) + 0.66 + Math.sin(t * 5) * 0.093,
            o.z,
          );
          ctx.fillStyle = "#ffe06f";
          ctx.strokeStyle = "#131532";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y + 7);
          ctx.lineTo(x - 8, y - 5);
          ctx.lineTo(x + 8, y - 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    for (let [i, n] of cargo) {
      const v = g.cars[i];
      if (v.owner < 0)
        this.tag(v.x, 1.89 + n * 0.21, v.z, n + " in cart", "#ffd56a", 12);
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
    for (const q of g.players)
      if (q !== p && q.cage && q.howl)
        this.marker(q, "HELP " + Math.ceil(q.cage) + "s", colors[q.i]);
    if (locked(p)) this.latch(p);
    this.r.render(this.scene, cam);
  }
}
