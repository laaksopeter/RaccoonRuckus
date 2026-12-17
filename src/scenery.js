import {
  T,
  group,
  box,
  ball,
  tube,
  line,
  ring,
  bake,
  binModel,
  itemModel,
  vehicle,
  raccoon,
} from "./models.js";
import { rng, maps, bin, colors } from "./catalog.js";
let soft;
export function glow(p, c, x, y, z, size, opacity = 0.55, shadow = false) {
  if (!soft) {
    let a = document.createElement("canvas");
    a.width = a.height = 128;
    let ctx = a.getContext("2d"),
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "white");
    grad.addColorStop(0.28, "#ffffff87");
    grad.addColorStop(1, "#ffffff00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    soft = new T.CanvasTexture(a);
  }
  let options = {
    map: soft,
    color: c,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: shadow ? T.NormalBlending : T.AdditiveBlending,
  };
  let o = shadow
    ? new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(options))
    : new T.Sprite(new T.SpriteMaterial(options));
  if (shadow) o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  o.scale.set(size, size, 1);
  p.add(o);
  return o;
}
function outdoor(p, x, z, k, scale = 1, mode = "home") {
  let t = group(p, x, 0, z);
  t.scale.setScalar(scale);
  tube(t, "634347", 0, 1.4, 0, 0.296, 2.86, 0.64, 7);
  if (mode === "beach") {
    for (let i = 0; i < 7; i++) {
      let q = group(t, 0, 3.2, 0);
      q.rotation.y = (i * Math.PI * 2) / 7;
      ball(
        q,
        i % 2 ? "44ad71" : "75c368",
        1.07,
        0,
        0,
        1.45,
        0.21,
        0.49,
        7,
      ).rotation.z = -0.19;
    }
  } else if (
    mode === "home" ||
    mode === "villa" ||
    mode === "park" ||
    mode === "farm"
  ) {
    for (let j = 0; j < 4; j++)
      ball(
        t,
        ["26726a", "388660", "54a671", "467d64"][(k + j) % 4],
        Math.cos(j * 2) * 0.798,
        2.72 + (j === 3 ? 1 : 0),
        Math.sin(j * 2) * 0.739,
        1.432,
        1.73,
        1.398,
        7,
      );
  } else
    for (let i = 0; i < 3; i++)
      tube(
        t,
        mode === "snow" && i === 2 ? "cfe6ff" : i % 2 ? "398779" : "29665c",
        0,
        1.8 + i * 1.15,
        0,
        1.74 - i * 0.293,
        2.76,
        0.015,
        8,
      );
}
function roof(p, x, y, z, w, d, c, flat = false) {
  if (flat) {
    box(p, c, x, y + 0.178, z, w + 0.5, 0.46, d + 0.6);
    box(p, "435878", x, y + 0.5, z, w - 0.24, 0.2, d - 0.24);
    return;
  }
  for (let s of [-1, 1]) {
    let q = group(p, x, y, z);
    q.position.z += s * d * 0.25;
    q.position.y += d * 0.091;
    q.rotation.x = s * 0.35;
    box(q, c, 0, 0, 0, w + 0.65, 0.31, d * 0.54 + 0.41);
    box(q, "ffe3b8", 0, -0.14, s * (d * 0.26 + 0.125), w + 0.72, 0.25, 0.17);
    for (let i = -2; i <= 2; i++)
      box(q, c, 0, 0.17, d * 0.096 * i, w + 0.7, 0.105, 0.147);
  }
}
function cottage(p, x, z, w, h, d, col, c) {
  box(p, col, x, h * 0.5, z, w, h, d);
  roof(p, x, h, z, w, d, c);
  let face = z + d / 2;
  for (let j of [-1, 1]) {
    box(p, "43517a", x + w * 0.3 * j, h * 0.55, face, 1.67, 1.9, 0.29);
    box(p, "ffc976", x + w * 0.3 * j, h * 0.55, face + 0.14, 1.35, 1.64, 0.06);
    box(p, "664764", x + w * 0.3 * j, h * 0.55, face + 0.2, 0.1, 1.67, 0.05);
    box(p, "664764", x + w * 0.3 * j, h * 0.55, face + 0.2, 1.38, 0.1, 0.05);
  }
  box(p, "474064", x, 1.11, face, 1.45, 2.42, 0.25);
  box(p, "493e62", x + w * 0.26, h + 1.1, z, 1, 2.2, 1.08);
}
export function lighting(s, menu) {
  s.add(new T.HemisphereLight(0xfff8ff, 0xa4a0e9, menu ? 1.52 : 1.74));
  let sun = new T.DirectionalLight(0xffe1ae, menu ? 2.09 : 1.77);
  sun.position.set(5, 9, 4);
  s.add(sun);
  let rim = new T.DirectionalLight(0x91bcff, menu ? 3.38 : 1.3);
  rim.position.set(-4, 6, -6);
  s.add(rim);
  s.fog = new T.FogExp2(0x293566, menu ? 0.036 : 0.0125);
}
export function titleScene(prefs) {
  let s = new T.Scene(),
    base = group(s),
    rand = rng(132);
  lighting(s, true);
  box(base, "26436a", 0, -0.25, 0, 120, 0.48, 68);
  for (let j = 0; j < 3; j++)
    for (let i = -5; i <= 5; i++) {
      let x = i * 8 + rand() * 2,
        z = -12 - j * 10;
      cottage(
        base,
        x,
        z,
        7,
        3.3 + rand() * 3,
        6,
        ["545b95", "494575", "705780", "586fa2"][Math.floor(rand() * 4)],
        "353660",
      );
      outdoor(base, x - 3.5, z + 3.2, i + 10, 1 + rand() * 0.45, "camp");
    }
  for (let sgn of [-1, 1]) {
    outdoor(base, sgn * 4.5, -5, 2, 1.44, "camp");
    outdoor(base, sgn * 7, -4, 2, 1.23);
  }
  for (let i = -22; i <= 20; i++) {
    let x = i * 0.516;
    box(
      base,
      i % 2 ? "76516a" : "825976",
      x,
      0.691,
      -2.98,
      0.495,
      1.39,
      0.193,
      0.1,
    );
    tube(base, "956580", x, 1.49, -2.98, 0.339, 0.32, 0.08, 4).rotation.y =
      Math.PI / 4;
    if (rand() < 0.34) ball(base, "275556", x, 0.4, -2.17, 0.89, 0.87, 0.92, 8);
  }
  for (let i = 0; i < 50; i++)
    ball(
      base,
      i % 2 ? "348e6f" : "387780",
      rand() * 15 - 7.5,
      0.038,
      rand() * 3 - 1.7,
      0.32,
      0.09,
      0.27,
      7,
    );
  let hero = group(s, 0, 0.07, 0);
  let bin = binModel(hero, "34bfa0");
  bin.scale.set(1.23, 1.08, 1.32);
  let lid = group(hero, 0, 1.75, -1.06);
  lid.rotation.x = -0.52;
  box(lid, "1c324f", 0, 0.84, 0, 3.42, 1.9, 0.15, 0.05);
  for (let x of [-1.3, -0.6, 0, 0.6, 1.3])
    box(lid, "284466", x, 0.85, 0.07, 0.162, 1.5, 0.08);
  let rac = raccoon(colors[0], prefs.hat, prefs.fur, true);
  hero.add(rac.root);
  rac.root.position.set(0.02, 1.49, 0.23);
  rac.root.scale.setScalar(1.37);
  let toast = itemModel(12);
  rac.body.add(toast);
  toast.position.set(-0.18, 0.332, 0.78);
  toast.scale.setScalar(1.36);
  toast.rotation.z = 0.12;
  let tail = rac.tail;
  tail.position.set(0.76, 0.628, -0.45);
  tail.scale.setScalar(1.15);
  hero.rotation.y = -0.26;
  for (let i of [1, 2, 3, 4, 5, 6]) {
    let x = 1.46 + rand();
    let col = i % 2 ? "384165" : "232945";
    ball(base, col, x, 0.45, -0.55 + rand() * 2.4, 0.79, 0.61, 0.586);
    tube(base, col, x, 1.03, -0.16, 0.115, 0.25, 2);
  }
  for (let j = 0; j < 16; j++) {
    let x = -9 + j * 0.93,
      y = 5.36 + (x + 1) ** 2 * 0.038,
      z = -1.7;
    if (j)
      line(
        base,
        "182542",
        [x - 0.93, 5.36 + (x + 0.07) ** 2 * 0.038, z],
        [x, y, z],
      );
    tube(base, "362944", x, y - 0.1, z, 0.042, 0.19);
    let col = ["ffbb67", "ffeec4", "72ebd6"][j % 3];
    ball(base, col, x, y - 0.24, z, 0.086, 0.136, 0.086);
    glow(s, "#" + col, x, y - 0.26, z, 0.93, 0.87);
  }
  for (let j = 0; j < 40; j++)
    glow(
      s,
      "#ffe885",
      rand() * 14 - 7,
      rand() * 5.1,
      -rand() * 6,
      rand() * 0.12 + 0.04,
      0.9,
    );
  let post = group(base, -3.03, 0, 0.23);
  tube(post, "313551", 0, 1.047, 0, 0.569, 2.12, 1.23, 12);
  tube(post, "7d8cab", 0, 2.084, 0, 0.732, 0.14);
  for (let i = 0; i < 4; i++)
    tube(post, "566888", 0, 0.2 + i * 0.56, 0, 0.609 + i * 0.04, 0.09);
  let prop = itemModel(11);
  prop.position.set(-2.96, 2.16, 0.28);
  s.add(prop);
  if (prefs.decor.includes(1))
    box(base, "ba5472", 0, 0.026, 1.6, 4.45, 0.061, 2.35, 0.14);
  if (prefs.decor.includes(2))
    for (let i = 0; i < 7; i++) {
      let x = -2.67 + i * 0.25;
      tube(base, "ffe3ce", x, 0.2, 1.54, 0.09, 0.41);
      ball(base, "ea5651", x, 0.415, 1.54, 0.21, 0.17, 0.21);
    }
  let ids = [22, 21, 36, 47, 50];
  for (let i = 0; i < 5; i++)
    if (prefs.decor.includes(i + 3)) {
      let item = itemModel(ids[i]);
      item.position.set(-2 + i * 0.92, 0.14, 2.27);
      s.add(item);
    }
  if (prefs.decor.includes(0))
    for (let j = 0; j < 9; j++) {
      ball(
        base,
        j % 2 ? "fdf0ab" : "ff9786",
        -1.4 + j * 0.35,
        1.44,
        1.31,
        0.083,
      );
      glow(s, "#ffca65", -1.4 + j * 0.35, 1.44, 1.31, 0.45);
    }
  glow(s, 0x101835, 0, 0.08, 0.67, 6, 0.94, true);
  bake(base);
  bake(bin);
  bake(lid);
  return {
    s,
    draw(cam, t, w, h) {
      let ratio = w / h,
        portrait = ratio < 0.91;
      cam.fov = portrait ? 43 : 34;
      cam.aspect = ratio;
      let dis = portrait ? 13.7 : 11.08;
      cam.position.set(0, portrait ? 3.22 : 3.55, dis);
      cam.lookAt(0, portrait ? 3.28 : 2.78, 0);
      cam.updateProjectionMatrix();
      cam.setViewOffset(
        w,
        h,
        portrait ? 0 : -w * 0.206,
        portrait ? -h * 0.036 : 0,
        w,
        h,
      );
      rac.animate(t, 0, true);
      rac.head.rotation.y = 0.15 + 0.17 * Math.sin(t * 0.91);
      rac.head.rotation.z = 0.08 * Math.cos(t * 1.16);
      rac.arms[0].rotation.z = 0.39;
      rac.arms[1].rotation.z = -0.39;
      rac.tail.rotation.y = -0.55 + Math.sin(t * 2.46) * 0.097;
      toast.rotation.z = 0.12 + 0.032 * Math.sin(t * 2);
    },
  };
}
function furniture(g, b, c) {
  let { width: w, depth: d, height: h, kind: k } = b;
  let t = group(g, b.x, 0, b.z);
  if (k === "fence") {
    for (let i = 0; i < 9; i++)
      box(t, "ab735a", 0, 0.66, 0.67 * (i - 4), 0.27, 1.32, 0.576);
    box(t, "865746", 0, 0.8, 0, 0.318, 0.27, d);
  } else if (k === "car") {
    box(t, c, 0, 0.71, 0, w, 0.86, d, 0.17);
    box(t, "435679", 0, 1.2, 0, w * 0.64, 0.74, d * 0.86, 0.183);
    box(t, c, 0, 1.58, 0, w * 0.53, 0.11, d * 0.76);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        tube(
          t,
          "222840",
          i * w * 0.318,
          0.36,
          j * d * 0.46,
          0.395,
          0.28,
        ).rotation.x = Math.PI / 2;
  }
}
// Each piece owns a mesh and a stable item ID. Nothing stays painted on the floor after theft.
export function objectModel(o, g) {
  if (o.vehicle !== undefined) return vehicle(o.vehicle % 4);
  const t = group(),
    c = o.house % 2 ? "56a4ad" : "df805f",
    w = o.width,
    d = o.depth,
    h = o.height;
  if (o.block !== undefined) {
    if (o.kind === "car" || o.kind === "hay")
      furniture(t, { ...o, x: 0, z: 0 }, c);
    if (o.kind === "table") {
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          box(
            t,
            "75423b",
            u * (w * 0.5 - 0.18),
            h * 0.42,
            v * (d * 0.5 - 0.15),
            0.14,
            h * 0.85,
            0.14,
          );
      box(t, "a36948", 0, h - 0.131, 0, w, 0.16, d, 0.06);
      for (let k = -1; k <= 1; k++)
        box(t, "ddaa75", 0, h - 0.045, k * d * 0.332, w, 0.09, d * 0.323, 0.04);
    }
    if (o.kind === "bed") {
      box(t, "885144", 0, 0.39, 0, w, 0.61, d, 0.08);
      box(t, "fff1ce", 0, 0.84, 0, w, 0.38, d, 0.12);
      box(t, "925438", -0.49 * w, 1.07, 0, 0.16, 0.99, d + 0.07, 0.09);
      box(t, c, w * 0.17, 1.036, 0, w * 0.63, 0.19, d, 0.1);
      for (let k = 0; k < 3; k++)
        box(t, "fff2ce", 0.07 + k * 0.16, 1.14, 0, 0.059, 0.018, d * 0.95);
    }
    if (o.kind === "sofa") {
      box(t, "7b494c", 0, 0.33, 0, w, 0.55, d, 0.11);
      box(t, c, 0, 0.95, -0.55, w, 0.95, 0.43, 0.15);
      for (let k of [-1, 1]) {
        box(t, c, 0.24 * k * w, 0.727, 0.18, w * 0.47, 0.44, d * 0.68, 0.18);
        box(t, c, 0.46 * k * w, 0.81, 0, 0.33, 0.68, d, 0.24);
      }
    }
    if (o.kind === "shelf") {
      box(t, "553745", 0, h * 0.5, -0.34, w, h, 0.41);
      for (let j = 0; j < 3; j++)
        box(t, "bf8057", 0, (j * (h - 0.1)) / 2 + 0.043, 0, w, 0.1, d);
      for (let sign of [-1, 1])
        box(t, "946248", (sign * (w - 0.1)) / 2, h * 0.5, 0, 0.14, h, d);
      for (let j = 0; j < 2; j++)
        for (let i = -5; i < 6; i++)
          box(
            t,
            ["518083", "e68865", "e0b66d"][(i + 5 + j) % 3],
            i * 0.254,
            0.306 + j * 0.65,
            0,
            0.204,
            0.34 + Math.abs(i % 3) * 0.055,
            0.68,
          );
    }
    if (o.kind === "counter") {
      box(t, "468e88", 0, 0.52, 0, w - 0.06, 1, d - 0.07, 0.04);
      box(t, "ffdfae", 0, 1.002, 0, w, 0.12, d, 0.06);
      for (let i = -1; i <= 1; i++)
        for (let s of [-1, 1]) {
          box(
            t,
            "6ab3ac",
            i * w * 0.32,
            0.56,
            s * d * 0.5,
            w * 0.304,
            0.75,
            0.047,
            0.06,
          );
          ball(t, "ffca6c", i * w * 0.32, 0.77, s * (d * 0.5 + 0.06), 0.061);
        }
    }
    return bake(t);
  }
  switch (o.id) {
    case 64:
      box(t, c, 0, 0.009, 0, w, 0.018, d, 0.06);
      box(t, "f3d797", 0, 0.023, 0, w - 0.39, 0.009, d - 0.39);
      box(t, "774c71", 0, 0.035, 0, w - 0.49, 0.009, d - 0.49);
      for (let s of [-1, 1])
        for (let k = -5; k <= 5; k++)
          box(
            t,
            "f3cc88",
            s * (w * 0.5 + 0.06),
            0.021,
            k * 0.295,
            0.15,
            0.035,
            0.092,
          );
      for (let r of [1, 0.61, 0.36])
        box(
          t,
          r === 0.61 ? "98607e" : "e3ac78",
          0,
          0.05 - 0.012 * r,
          0,
          r,
          0.012,
          r,
        ).rotation.y = 0.785;
      break;
    case 65:
      tube(t, "744e4d", 0, 0.79, 0, 0.065, 1.58);
      tube(t, "bd8657", 0, 0.095, 0, 0.385, 0.16);
      tube(t, "ffce89", 0, 1.68, 0, 0.512, 0.681, 0.69, 16);
      ball(t, "ffeca7", 0, 2.008, 0, 0.15);
      break;
    case 66:
      tube(t, "a4533a", 0, 0.36, 0, 0.295, 0.63, 1.28);
      tube(t, "e6925b", 0, 0.65, 0, 0.428, 0.133);
      for (let i = 0; i < 5; i++) {
        let branch = group(t);
        branch.rotation.y = i * 1.257;
        ball(
          branch,
          i % 2 ? "64b77a" : "348668",
          0.217,
          1.05,
          0,
          0.18,
          0.491,
          0.147,
          7,
        ).rotation.z = -0.54;
      }
      break;
    case 67:
      for (const x of [-0.34, 0.34])
        for (const z of [-0.34, 0.34])
          box(t, "98523b", x, 0.41, z, 0.112, 0.82, 0.112);
      box(t, "e2a65c", 0, 0.778, 0, 0.98, 0.16, 0.92, 0.06);
      box(t, "a66043", 0, 1.16, -0.399, 0.932, 0.768, 0.124, 0.12);
      break;
    case 68:
      box(t, "fff3dd", 0, 0.09, 0, 0.825, 0.25, 1.32, 0.24);
      break;
    case 69:
      for (let j = 0; j < 3; j++)
        box(
          t,
          ["ca5647", "efc66c", "5cb1b8"][j],
          0,
          0.08 + 0.13 * j,
          0,
          0.72,
          0.132,
          0.58,
          0.064,
        ).rotation.y = j * 0.115;
      break;
    case 70:
      tube(t, "8cd9e6", 0, 0.308, 0, 0.208, 0.58, 1.22);
      ring(t, "eaffff", 0, 0.595, 0, 0.25, 0.069).rotation.x = Math.PI / 2;
      break;
    case 71:
      box(t, "df5357", 0, 0.22, 0, 0.7, 0.41, 0.7, 0.12);
      tube(t, "8ddbd8", 0, 0.84, 0, 0.277, 0.89, 1.38);
      tube(t, "314264", 0, 1.31, 0, 0.41, 0.09);
      break;
    case 72:
      box(t, "bb824f", 0, 0.5, 0, 1.32, 1, 1.33);
      box(t, "ffcc80", 0, 1.05, 0, 1.4, 0.14, 1.41);
      box(t, "986234", 0, 1.14, 0, 0.29, 0.04, 1.41);
      break;
    case 73:
      tube(t, "154667", 0, 0.16, 0, 1.27, 0.28);
      tube(t, "415274", 0, 0.31, 0, 1.14, 0.08);
      ring(t, "72eac8", 0, 0.34, 0, 1.13, 0.071).rotation.x = Math.PI / 2;
      break;
    case 74:
      tube(t, "253f61", 0, 0.17, 0, 0.26, 0.341);
      tube(t, "47d8ec", 0, 0.261, 0, 0.111, 0.63).rotation.z = 1.57;
      break;
    case 75:
      box(t, "e98956", 0, 0.411, 0, 3.28, 0.178, 0.932).rotation.z = 0.24;
      tube(t, "344871", 0, 0.26, 0, 0.24, 0.52);
      break;
    case 76:
      tube(t, "5c9874", 0, 0.573, 0, 0.34, 1).rotation.z = 0.38;
      ball(t, "d0ec55", -0.2, 1.05, 0, 0.27);
      break;
    case 77:
      tube(t, "ec4d57", 0, 0.39, 0, 0.19, 0.78);
      tube(t, "ffc64d", 0, 0.938, 0, 0.297, 0.38, 0.015);
      break;
    case 84:
      ring(t, "ff9061", 0, 0.18, 0, 0.655, 0.258).rotation.x = Math.PI / 2;
      break;
    case 85:
      tube(t, "f48645", 0, 1.23, 0, 2.19, 2.46, 0.023, 4).rotation.y =
        Math.PI / 4;
      box(t, "783941", 0, 0.6, 1.02, 0.92, 1.17, 0.11);
      break;
    case 63:
      box(t, "efbf62", 0, 0.59, 0, 2.61, 1.18, 2, 0.07);
      break;
    case 86:
      tube(t, "172039", 0, 0.28, 0, 0.458, 0.56);
      tube(t, "28334b", 0, 0.05, 0, 0.628, 0.09);
      break;
    case 87:
      for (let i = 0; i < 3; i++)
        box(
          t,
          [c, "5273b9", "ffd756"][i],
          0,
          0.34 + i * 0.632,
          0,
          3.14 - i * 0.52,
          0.63,
          2.77 - i * 0.48,
          0.13,
        );
      break;
    default:
      return itemModel(o.id);
  }
  return bake(t);
}

export function town(scene, g) {
  let base = group(scene),
    rand = rng(g.c.seed),
    [, , grass, road, c1, c2, theme] = maps[g.c.map];
  box(base, grass, 0, -0.18, 0, 81, 0.3, 70);
  box(base, road, 0, -0.053, 0, 74, 0.12, 7.5);
  for (let i = -11; i <= 11; i++)
    box(base, "efd8a0", i * 3, 0.018, 0, 1.35, 0.023, 0.119);
  for (let s of [-1, 1]) {
    box(base, "9da89f", 0, 0.001, 4.22 * s, 68, 0.093, 1.13);
    for (let i = -10; i <= 10; i++) {
      outdoor(
        base,
        i * 3.64,
        s * (26 + rand() * 3),
        i + 11,
        0.65 + rand() * 0.89,
        theme,
      );
      if (i % 2 === 0) outdoor(base, s * 32, i * 2.5, i + 11, 1, theme);
    }
    for (let j of [-1, 1]) {
      outdoor(base, s * 28, 12 * j, 1, 0.86, theme);
      outdoor(base, s * 6, j * 22.9, 3, 0.73, theme);
    }
    for (let x of [-19, 0, 19]) {
      tube(base, "394460", x, 1.97, 4.62 * s, 0.105, 3.94);
      tube(base, "222d55", x, 0.514, 4.62 * s, 0.205, 1.028);
      tube(base, "fff2ab", x, 4.19, 4.62 * s, 0.291, 0.66, 1.279, 6);
      tube(base, "2d3953", x, 4.697, 4.62 * s, 0.538, 0.378, 0.08, 6);
      glow(scene, 0xffc34e, x, 4.28, s * 4.62, 2.93, 0.83);
    }
  }
  for (let k = 0; k < 510; k++) {
    let x = rand() * 61 - 30.5,
      z = (rand() - 0.5) * 51;
    if (
      Math.abs(z) < 5 ||
      g.w.houses.some((h) => Math.abs(x - h.x) < 10 && Math.abs(z - h.z) < 7)
    )
      continue;
    if (k % 6 === 0)
      ball(
        base,
        k % 12 ? "e6d472" : "ffacb4",
        x,
        0.136,
        z,
        0.108,
        0.103,
        0.11,
        6,
      );
    else
      box(
        base,
        k % 3 ? "74a571" : grass,
        x,
        0.028,
        z,
        0.13 + rand() * 0.285,
        0.06,
        0.112,
      );
  }
  let walls = [],
    roofs = [];
  for (let h of g.w.houses) {
    let { x, z, face, i } = h,
      col = i % 2 ? c2 : c1;
    let w = group(scene),
      r = group(scene);
    walls.push(w);
    roofs.push(r);
    for (let j = 0; j < 14; j++)
      box(
        base,
        g.c.map === 4 || g.c.map === 2
          ? j % 2
            ? "ecdcc9"
            : "d5c1bd"
          : j % 2
            ? "bd865e"
            : "ca946e",
        x,
        0.026,
        z + (j - 6.5),
        20,
        0.115,
        0.988,
      );
    for (let j = 0; j < 14; j++) {
      for (let k = -1; k <= 1; k++)
        box(
          base,
          "966049",
          x + (j % 2 ? 1.5 : -1.5) + k * 5.1,
          0.084,
          z + j - 6.5,
          0.025,
          0.005,
          0.953,
        );
      for (let k = 0; k < 6; k++)
        box(
          base,
          "af7557",
          x + rand() * 19 - 9.5,
          0.084,
          z + j - 6.5 + rand() * 0.8 - 0.4,
          0.17 + rand() * 0.51,
          0.004,
          0.028,
        );
    }
    for (const b of h.boards) {
      // Worn planks creak along the hallway.
      box(base, "975640", b.x, 0.095, b.z, 3.96, 0.024, 0.79);
      for (let j = -1; j <= 1; j++) {
        box(base, "cc8d58", b.x + j * 1.278, 0.114, b.z, 1.219, 0.026, 0.706);
        for (let k of [-1, 1])
          tube(
            base,
            "593643",
            b.x + j * 1.278 + k * 0.456,
            0.135,
            b.z,
            0.042,
            0.027,
          );
      }
    }
    // Built-in sink and faucet. Furniture is drawn separately.
    const basin = group(base, x - 7.12 * h.side, 0, z - 6.61 * face);
    box(basin, "448589", 0, 0.59, 0, 2.59, 1.12, 0.6);
    box(basin, "b3dce1", 0, 1.17, 0, 2.71, 0.13, 0.64);
    tube(basin, "95a9bf", 0, 1.48, 0, 0.067, 0.62);
    box(basin, "95a9bf", 0, 1.746, face * 0.21, 0.14, 0.132, 0.47);

    box(base, "b69b8b", x, 0.039, z + face * 8.6, 3.7, 0.067, 3.3);
    for (let j = 0; j < 3; j++)
      box(
        base,
        "ded0ae",
        x,
        0.09,
        z + face * (7.3 + j * 0.56),
        3.7,
        0.064,
        0.473,
      );
    for (let s of [-1, 1]) {
      tube(base, "754f55", x + s * 2, 1.56, z + face * 7.02, 0.122, 3.12);
      ball(base, "ffe293", x + s * 2, 3.18, z + face * 7.02, 0.209);
      glow(scene, 0xffc66e, x + 2 * s, 3.18, z + face * 7, 1.8);
      for (let t of [-1, 1]) {
        let j = x + 5.8 * s,
          l = z + 7 * t;
        box(w, "485171", j, 1.94, l, 3.62, 2.23, 0.51);
        box(w, "ffc176", j, 1.94, l, 3.23, 1.93, 0.574);
        box(w, "51394f", j, 1.94, l, 0.115, 1.99, 0.589);
        box(w, "51394f", j, 1.94, l, 3.38, 0.11, 0.589);
      }
    }
    for (let b of g.w.blocks.filter((b) => b.house === i)) {
      if (["partition", "window", "wall"].includes(b.kind)) {
        box(base, col, b.x, 0.32, b.z, b.width, 0.64, b.depth);
        box(
          base,
          "ffe1b6",
          b.x,
          0.667,
          b.z,
          b.width + 0.07,
          0.11,
          b.depth + 0.068,
        );
        if (b.kind === "wall")
          box(w, col, b.x, b.height * 0.5, b.z, b.width, b.height, b.depth);
        if (b.kind === "partition")
          box(base, "ffe3b6", b.x, 0.867, b.z, b.width, 0.42, b.depth);
      }
    }
    roof(
      r,
      x,
      3.65,
      z,
      20,
      14,
      theme === "snow" ? "dae6fb" : i % 2 ? "4c6082" : "824b62",
      ["mall", "park", "villa"].includes(theme),
    );
    if (theme === "camp" || theme === "farm" || theme === "home")
      box(r, "8f5955", x + 4, 5.45, z + 1, 1.29, 3, 1.25);
    bake(r);
    bake(w);
  }
  for (let s of [-1, 1])
    for (let v of [-1, 1]) {
      let t = group(base, 3.1 * s, 0, 21.7 * v);
      switch (theme) {
        case "park":
        case "villa":
        case "home":
        case "beach": {
          tube(t, "e6ebce", 0, 0.112, 0, 2.24, 0.221, 1, 18);
          tube(t, "288bad", 0, 0.24, 0, 2.044, 0.1, 1, 18);

          for (let j = 0; j < 5; j++)
            box(
              t,
              "77dce1",
              rand() * 2 - 1,
              0.299,
              rand() * 2 - 1,
              0.36,
              0.017,
              0.091,
            );
          if (theme === "villa") tube(t, "e9efef", 0, 1.13, 0, 0.35, 2, 0.69);
          break;
        }

        case "snow": {
          for (let j = 0; j < 3; j++)
            ball(t, "ffffff", 0, 0.86 + j * 1.14, 0, 1.05 - j * 0.23);
          for (let d of [-1, 1]) ball(t, "303550", d * 0.21, 3.27, 0.54, 0.067);
          tube(t, "f16c40", 0, 3.07, 0.694, 0.142, 0.551, 0.017).rotation.x =
            Math.PI / 2;
          break;
        }
      }
    }
  for (let o of g.w.blocks)
    if (o.house < 0 && o.kind === "fence") furniture(base, o, c1);
  for (let i = 0; i < 4; i++) {
    let b = bin(i),
      q = binModel(base, colors[i]);
    q.position.set(b.x, 0, b.z);
    q.rotation.y = i < 2 ? 0 : Math.PI;
    ring(base, colors[i], b.x, 0.08, b.z, 2, 0.038).rotation.x = -Math.PI / 2;
  }
  for (let o of g.w.props) {
    if (o.item !== null) continue;
    let t = group(base, o.x, 0.085, o.z);
    if (o.type === 7) {
      tube(t, "5898b5", 0, 0.055, 0, 1.27, 0.1);
      tube(t, "8fe3f7", 0, 0.123, 0, 1.13, 0.052);
      continue;
    }
    tube(t, "272642", 0, 0.64, 0, 0.089, 1.28);
    box(t, "f6eee1", 0, 1.26, 0, 0.58, 0.38, 0.63);
    ball(t, o.type === 0 ? "ffa132" : "b94d4d", 0, 1.25, 0.34, 0.118);
  }
  bake(base);
  const ao = document.createElement("canvas");
  ao.width = 1536;
  ao.height = 1280;
  const c = ao.getContext("2d");
  c.translate(768, 640);
  c.scale(24, 24);
  function shade(x, z, w, d, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.shadowBlur = 15;
    c.shadowColor = "#1b1d43";
    c.fillStyle = "#191731";
    c.beginPath();
    c.roundRect(x - w / 2 - 0.14, z - d / 2 + 0.061, w + 0.17, d + 0.21, 0.18);
    c.fill();
    c.restore();
  }
  for (let b of g.w.blocks)
    if (b.item === undefined)
      shade(b.x, b.z, b.width, b.depth, b.kind === "window" ? 0.16 : 0.36);
  for (let o of g.w.props)
    if (o.item === null) shade(o.x, o.z, 0.51, 0.51, 0.35);
  for (let q of [-1, 1])
    for (let x of [-19, 0, 19]) {
      let light = c.createRadialGradient(x, q * 4.62, 0.03, x, q * 4.62, 4.6);
      light.addColorStop(0, "#ffe687a3");
      light.addColorStop(1, "#ffca6a00");
      c.fillStyle = light;
      c.fillRect(x - 5, q * 4.62 - 5, 10, 10);
    }
  let tex = new T.CanvasTexture(ao);
  tex.colorSpace = T.SRGBColorSpace;
  let plane = new T.Mesh(
    new T.PlaneGeometry(64, 53.333),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.155;
  scene.add(plane);
  return { walls, roofs, plane };
}
