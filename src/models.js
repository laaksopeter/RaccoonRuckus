import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { loot, colors } from "./catalog.js";
export { T };
const geometries = new Map(),
  mats = new Map();
const geo = (name, create) => {
  if (!geometries.has(name)) geometries.set(name, create());
  return geometries.get(name);
};
const mat = (c) => {
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: color(c) }));
  return mats.get(c);
};
const color = (c) => (typeof c === "string" && c[0] !== "#" ? "#" + c : c);
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  p?.add(g);
  return g;
}
function mesh(p, g, c, x, y, z, w, h, d) {
  let o = new T.Mesh(g, typeof c === "object" ? c : mat(c));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  p.add(o);
  return o;
}
export function box(p, c, x, y, z, w, h, d, b = 0) {
  return mesh(
    p,
    b
      ? geo("box" + b, () => new RoundedBoxGeometry(1, 1, 1, 1, b))
      : geo("cube", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export function ball(p, c, x, y, z, w, h = w, d = w, s = 12) {
  return mesh(
    p,
    geo(
      "sphere" + s,
      () => new T.SphereGeometry(1, s, Math.max(6, (s * 0.67) | 0)),
    ),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export function tube(p, c, x, y, z, r, h, top = 1, n = 12) {
  return mesh(
    p,
    geo("tube" + top + ":" + n, () => new T.CylinderGeometry(top, 1, 1, n)),
    c,
    x,
    y,
    z,
    r,
    h,
    r,
  );
}
export function ring(p, c, x, y, z, r, t = 0.18) {
  return mesh(
    p,
    geo("ring" + t, () => new T.TorusGeometry(1, t, 6, 20)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
  );
}
export function line(p, c, a, b, r = 0.025) {
  let va = new T.Vector3(...a),
    vb = new T.Vector3(...b),
    mid = va.clone().lerp(vb, 0.5);
  let o = tube(p, c, ...mid.toArray(), r, va.distanceTo(vb), 1, 7);
  o.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    vb.sub(va).normalize(),
  );
  return o;
}
const lit = new T.MeshLambertMaterial({ vertexColors: true });
// Bake rigid groups into one indexed draw, retaining normals and per-part color.
export function bake(p) {
  const positions = [],
    normals = [],
    rgb = [],
    indices = [],
    v = new T.Vector3(),
    normal = new T.Matrix3();
  p.updateWorldMatrix(true, true);
  const base = p.matrixWorld.clone().invert();
  p.traverse((o) => {
    if (!o.isMesh) return;
    let mat = base.clone().multiply(o.matrixWorld),
      a = o.geometry.attributes,
      index = o.geometry.index,
      offset = positions.length / 3;
    normal.getNormalMatrix(mat);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(mat);
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      normals.push(v.x, v.y, v.z);
      if (a.color) {
        v.fromBufferAttribute(a.color, i);
        rgb.push(v.x, v.y, v.z);
      } else {
        let c = o.material.color;
        rgb.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < (index?.count ?? a.position.count); i++)
      indices.push(offset + (index ? index.getX(i) : i));
  });
  p.clear();
  if (positions.length) {
    let g = new T.BufferGeometry();
    for (let [key, values] of [
      ["position", positions],
      ["normal", normals],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    g.setIndex(indices);
    g.userData.baked = true;
    p.add(new T.Mesh(g, lit));
  }
  return p;
}
const ink = "21233b",
  cream = "fff3d9",
  black = "16172b",
  pink = "f58e8d",
  white = "ffffff";
const furColors = ["929aae", "c68b63", "e4dcc6", "676485", "95abb9"];
function hatModel(g, h, c) {
  const gold = "ffc744";
  if (h === 1) {
    ball(g, c, 0, 0.59, -0.03, 0.73, 0.4, 0.65, 24);
    tube(g, c, 0, 0.58, 0, 0.735, 0.22, 0.98, 28);
    ball(g, cream, 0, 1.01, -0.05, 0.19);
    box(g, cream, 0.14, 0.57, 0.73, 0.27, 0.16, 0.05, 0.16);
    box(g, ink, 0.14, 0.57, 0.76, 0.11, 0.07, 0.02);
  } else if (h === 2) {
    let b = tube(g, "bc703c", 0, 0.6, 0, 1, 0.11, 1, 28);
    b.scale.z = 0.87;
    tube(g, "da9458", 0, 0.8, 0, 0.64, 0.49, 0.8);
    tube(g, "713a30", 0, 0.69, 0, 0.635, 0.13);
    box(g, gold, 0, 0.69, 0.65, 0.18, 0.15, 0.06);
  } else if (h === 3) {
    tube(g, gold, 0, 0.69, 0, 0.56, 0.25, 1.05);
    for (let i = 0; i < 7; i++) {
      let t = (i * Math.PI * 2) / 7;
      tube(
        g,
        gold,
        Math.sin(t) * 0.5,
        0.92,
        Math.cos(t) * 0.5,
        0.19,
        0.44,
        0.1,
        5,
      );
    }
    ball(g, "ef3765", 0, 0.75, 0.6, 0.12);
  } else if (h === 4 || h === 6) {
    tube(g, ink, 0, 0.57, 0, 0.85, 0.11);
    tube(g, ink, 0, 0.87, 0, 0.54, h === 4 ? 0.71 : 0.45, 1.08);
    tube(g, h === 4 ? c : "df4142", 0, 0.7, 0, 0.573, 0.16);
    if (h === 6) {
      ball(g, cream, 0, 0.91, 0.58, 0.14);
      for (let s of [-1, 1]) ball(g, black, s * 0.06, 0.92, 0.71, 0.035);
    }
  } else if (h === 5) {
    for (let j = 0; j < 7; j++) {
      let t = (2 * Math.PI * j) / 7;
      ball(
        g,
        "ff7193",
        0.45 + 0.21 * Math.sin(t),
        0.66 + 0.2 * Math.cos(t),
        0.49,
        0.145,
      );
    }
    ball(g, gold, 0.45, 0.68, 0.58, 0.18);
  } else if (h === 7 || h === 10) {
    tube(g, h === 7 ? "7458e2" : "f7547e", 0, 1.06, 0, 0.62, 1.19, 0.01);
    tube(g, gold, 0, 0.64, 0, 0.574, 0.12, 0.93);
    ball(g, gold, 0, 1.65, 0, 0.11);
  } else if (h === 8) {
    ring(g, ink, 0, 0.12, 0, 1.03, 0.07);
    for (let s of [-1, 1]) ball(g, c, s * 1.04, 0.04, 0, 0.24, 0.4, 0.36);
  } else if (h === 9) {
    ball(g, gold, 0, 0.54, 0, 0.78, 0.5, 0.69);
    box(g, gold, 0, 0.56, 0.59, 1.52, 0.13, 0.57, 0.2);
    box(g, gold, 0, 0.85, 0, 0.21, 0.46, 1, 0.16);
  } else if (h === 11)
    ring(g, "ffdd53", 0, 1.12, 0, 0.68, 0.08).rotation.x = Math.PI / 2;
}
export function raccoon(c, hat = 0, fur = 0, hero = false) {
  let root = group(),
    body = group(root),
    chest = group(body),
    head = group(body, 0, 1.72, 0.08),
    face = group(head),
    tail = group(body, 0.12, 0.62, -0.36);
  let s = hero ? 32 : 16,
    f = furColors[fur] || furColors[0],
    dark = fur === 1 ? "583440" : "2a293e";
  ball(chest, f, 0, 0.78, 0, 0.66, 0.77, 0.58, s);
  ball(chest, cream, 0, 0.69, 0.18, 0.56, 0.62, 0.5, s);
  box(chest, c, 0, 0.87, -0.44, 1.2, 1.2, 0.54, 0.24);
  box(chest, ink, 0, 0.79, -0.75, 0.89, 0.57, 0.14, 0.15);
  box(chest, c, 0, 0.87, -0.82, 0.7, 0.24, 0.1, 0.12);
  ball(chest, c, 0, 1.18, 0, 0.76, 0.235, 0.71, s);
  for (let dir of [-1, 1]) {
    ball(face, dark, dir * 0.72, 0.55, -0.06, 0.36, 0.495, 0.22, s).rotation.z =
      -dir * 0.39;
    ball(
      face,
      cream,
      dir * 0.72,
      0.55,
      0.015,
      0.309,
      0.434,
      0.199,
      s,
    ).rotation.z = -dir * 0.39;
    ball(face, pink, dir * 0.74, 0.59, 0.065, 0.228, 0.33, 0.18, s).rotation.z =
      -dir * 0.39;
  }
  ball(face, f, 0, 0.015, 0, 1.07, 0.829, 0.805, s);
  for (let dir of [-1, 1]) {
    ball(
      face,
      cream,
      dir * 0.53,
      -0.181,
      0.205,
      0.63,
      0.434,
      0.529,
      s,
    ).rotation.z = dir * 0.11;
    for (let j = 0; j < 2; j++)
      tube(
        face,
        cream,
        dir * (1.01 + j * 0.02),
        -0.26 + j * 0.16,
        0.21,
        0.195,
        0.43,
        0.04,
        8,
      ).rotation.z = -dir * (1.55 - j * 0.36);
    ball(
      face,
      dark,
      dir * 0.504,
      0.057,
      0.456,
      0.565,
      0.34,
      0.387,
      s,
    ).rotation.z = dir * 0.185;
    ball(
      face,
      cream,
      dir * 0.44,
      0.408,
      0.604,
      0.196,
      0.063,
      0.072,
      s,
    ).rotation.z = dir * -0.22;
    ball(face, black, dir * 0.43, 0.058, 0.797, 0.177, 0.222, 0.111, s);
    ball(face, "080f27", dir * 0.43, 0.072, 0.849, 0.14, 0.178, 0.092, s);
    ball(face, white, dir * 0.43 - 0.046, 0.151, 0.923, 0.058, 0.064, 0.033);
    ball(face, white, dir * 0.43 + 0.057, 0.034, 0.943, 0.026, 0.026, 0.018);
    ball(face, pink, dir * 0.715, -0.185, 0.757, 0.098, 0.052, 0.04);
    if (hero)
      for (let i = 0; i < 3; i++)
        line(
          face,
          ink,
          [dir * 0.68, -0.223 - i * 0.045, 0.71],
          [dir * (1.32 - i * 0.054), -0.145 - i * 0.154, 0.79],
          0.011,
        );
  }
  ball(face, ink, 0, -0.335, 0.799, 0.19, 0.156, 0.087, s);
  ball(face, "ff7e84", 0, -0.4, 0.858, 0.12, 0.073, 0.04, s);
  for (let dir of [-1, 1])
    ball(face, cream, dir * 0.124, -0.214, 0.765, 0.261, 0.17, 0.179, s);
  ball(face, black, 0, -0.115, 0.928, 0.173, 0.125, 0.112, s);
  ball(face, "807b90", -0.034, -0.067, 1.025, 0.07, 0.028, 0.016);
  hatModel(face, hat, c);
  for (let i = 0; i < 8; i++) {
    let t = i / 7;
    let r = 0.234 + 0.14 * Math.sin(t * Math.PI);
    ball(
      tail,
      i % 2 ? dark : f,
      Math.sin(t * 1.49) * 1.08,
      t * t * 1.32 - 0.2 * t,
      -t * 1.27,
      r * 1.19,
      r,
      r,
      hero ? 20 : 10,
    );
  }
  let feet = [],
    arms = [];
  for (let d of [-1, 1]) {
    let foot = group(root, d * 0.318, 0.37, 0),
      arm = group(body, d * 0.575, 1.035, 0.13);
    ball(foot, dark, 0, -0.167, 0.085, 0.239, 0.232, 0.343);
    ball(arm, dark, d * 0.074, -0.243, 0.096, 0.207, 0.359, 0.212);
    ball(arm, ink, d * 0.082, -0.467, 0.15, 0.211, 0.183, 0.232);
    for (let i = -1; i <= 1; i++)
      ball(arm, dark, d * 0.083 + i * 0.103, -0.55, 0.28, 0.076, 0.096, 0.101);
    feet.push(bake(foot));
    arms.push(bake(arm));
  }
  bake(face);
  bake(tail);
  bake(chest);
  return {
    root,
    body,
    head,
    tail,
    feet,
    arms,
    animate(t, moving = 0, holding = false) {
      let beat = Math.sin(t * (moving ? 13 : 2.6));
      body.position.y = moving ? Math.abs(beat) * 0.12 : beat * 0.028;
      body.rotation.z = moving ? 0.061 * beat : 0;
      head.rotation.z = 0.047 * Math.sin(t * 2.4);
      tail.rotation.y = -0.12 + Math.sin(t * 3) * 0.25;
      tail.rotation.x = 0.12 * Math.cos(t * 3.8);
      feet.forEach((o, i) => {
        o.rotation.x = moving ? (i ? 1 : -1) * beat * 0.85 : 0;
        arms[i].rotation.x = holding
          ? -1.34
          : moving
            ? (i ? -1 : 1) * beat * 0.89
            : -0.29 + 0.11 * beat;
      });
    },
  };
}
export function binModel(p, col) {
  let g = group(p);
  box(g, "205063", 0, 0.74, 0, 2.48, 1.38, 1.52, 0.09);
  box(g, col, 0, 0.78, 0.11, 2.4, 1.11, 1.48, 0.05);
  for (let s of [-1, 1]) {
    box(g, "25475c", s * 1.06, 0.83, 0.87, 0.14, 1.24, 0.08);
    box(g, "1a233c", s * 0.86, 0.13, 0, 0.32, 0.27, 1.32, 0.08);
    box(g, "f3f6e5", s * 0.81, 1.13, 0.884, 0.29, 0.13, 0.05);
  }
  box(g, "173854", 0, 1.46, 0, 2.68, 0.21, 1.78, 0.08);
  box(g, col, 0, 1.57, 0, 2.6, 0.08, 1.69, 0.08);
  box(g, "1f324b", 0, 1.625, 0, 2.32, 0.035, 1.42);
  box(g, ink, 0, 0.82, 0.86, 1.14, 0.7, 0.09, 0.13);
  for (let k = 0; k < 3; k++)
    box(
      g,
      col,
      0.22 * (k - 1),
      0.82,
      0.925,
      0.125,
      0.411,
      0.05,
      0.09,
    ).rotation.z = -0.32;
  return g;
}
export function itemModel(id) {
  let [, , weight, kind, c] = loot[id],
    g = group();
  switch (kind) {
    case "gnome":
      tube(g, c, 0, 0.22, 0, 0.28, 0.46, 0.6);
      ball(g, cream, 0, 0.51, 0, 0.25);
      ball(g, "f99769", 0, 0.52, 0.215, 0.11);
      tube(g, c, 0, 0.88, 0, 0.321, 0.64, 0.035);
      break;
    case "tv":
    case "radio":
    case "case":
    case "toast":
    case "fridge":
    case "box":
    case "gift":
      let w = kind === "tv" ? 1.05 : 0.76,
        h = kind === "fridge" ? 1.21 : 0.561;
      box(g, c, 0, h / 2, 0, w, h, 0.49, 0.11);
      if (kind === "tv") {
        box(g, "202440", 0, 0.29, 0.251, 0.96, 0.479, 0.055);
        box(g, "57c9ee", 0, 0.29, 0.29, 0.849, 0.38, 0.022);
      }
      if (kind === "radio" || kind === "case") {
        for (let s of [-1, 1])
          ball(g, ink, s * 0.19, 0.26, 0.223, 0.153, 0.153, 0.052);
        box(g, ink, 0, h, 0, 0.43, 0.155, 0.125);
      }
      if (kind === "toast") {
        for (let s of [-1, 1]) {
          box(g, ink, 0, 0.564, 0.104 * s, 0.62, 0.025, 0.12, 0.1);
          box(
            g,
            "b45c27",
            0,
            0.664,
            0.104 * s,
            0.51,
            0.36,
            0.089,
            0.16,
          ).rotation.z = 0.067 * s;
          box(
            g,
            "ffdc85",
            0,
            0.68,
            0.106 * s + 0.042,
            0.429,
            0.271,
            0.021,
            0.16,
          );
        }
        for (let t = 0; t < 3; t++)
          ball(g, t ? "f55a54" : ink, 0.25 - t * 0.103, 0.146, 0.249, 0.042);
        line(g, ink, [0.38, 0.32, 0], [0.48, 0.32, 0]);
        box(g, ink, 0.48, 0.32, 0, 0.09, 0.055, 0.172, 0.18);
      }
      if (kind === "fridge") {
        box(g, ink, 0, 0.84, 0.25, 0.75, 0.03, 0.04);
        box(g, ink, -0.26, 0.51, 0.26, 0.055, 0.35, 0.06);
      }
      if (kind === "gift" || kind === "box") {
        box(g, cream, 0, 0.28, 0, 0.14, 0.572, 0.514);
        box(g, cream, 0, 0.29, 0, 0.77, 0.095, 0.51);
      }
      break;
    case "piano":
    case "sofa":
      box(g, c, 0, 0.42, 0, 1.34, 0.65, 0.71, 0.08);
      box(g, c, 0, 0.77, -0.23, 1.35, 0.53, 0.31, 0.08);
      box(
        g,
        kind === "piano" ? white : "ffae78",
        0,
        0.68,
        0.32,
        1.29,
        0.17,
        0.39,
        0.06,
      );
      if (kind === "piano")
        for (let i = 0; i < 8; i++)
          box(g, ink, i * 0.15 - 0.5, 0.779, 0.26, 0.06, 0.04, 0.2);
      break;
    case "can":
    case "cup":
      tube(g, c, 0, 0.31, 0, 0.265, 0.59, kind === "cup" ? 1.26 : 1);
      tube(g, cream, 0, 0.61, 0, 0.283, 0.043);
      tube(g, c, 0, 0.638, 0, 0.128, 0.026);
      if (kind === "cup") ring(g, c, 0.29, 0.37, 0, 0.17);
      break;
    case "gem":
      ball(g, c, 0, 0.35, 0, 0.43, 0.46, 0.43, 6);
      break;
    case "donut":
      ring(g, c, 0, 0.32, 0, 0.288, 0.43).rotation.x = 0.55;
      break;
    case "clock":
      ball(g, c, 0, 0.36, 0, 0.4, 0.4, 0.16);
      ball(g, cream, 0, 0.36, 0.123, 0.32, 0.32, 0.1);
      line(g, ink, [0, 0.35, 0.23], [0.17, 0.5, 0.23]);
      break;
    case "slice":
      tube(g, c, 0, 0.16, 0, 0.45, 0.28, 1, 3);
      for (let i = 0; i < 3; i++)
        ball(
          g,
          "da492a",
          Math.cos(i * 2) * 0.13,
          0.309,
          Math.sin(i * 2) * 0.13,
          0.073,
          0.03,
          0.073,
        );
      break;
    case "bone":
      box(g, cream, 0, 0.2, 0, 0.6, 0.16, 0.2);
      for (let s of [-1, 1])
        for (let j of [-1, 1])
          ball(g, cream, s * 0.27, 0.2 + 0.09 * j, 0, 0.13);
      break;
    case "teddy":
      ball(g, c, 0, 0.28, 0, 0.29);
      ball(g, c, 0, 0.624, 0, 0.268);
      for (let s of [-1, 1]) {
        ball(g, c, 0.21 * s, 0.789, 0, 0.129);
        ball(g, ink, s * 0.12, 0.638, 0.231, 0.045);
      }
      break;
    default:
      ball(g, c, 0, 0.35, 0, 0.356, 0.39, 0.356);
      tube(g, "6c432a", 0, 0.73, 0, 0.04, 0.18);
      ball(g, "89cb54", 0.1, 0.799, 0, 0.15, 0.043, 0.07);
  }
  return bake(g);
}
export function npc(kind, theme) {
  const g = group(),
    dog = kind === 4,
    cat = kind === 5;
  if (dog && theme === "farm") {
    ball(g, "fffaf1", 0, 0.53, 0, 0.39, 0.37, 0.6);
    tube(g, cream, 0, 0.91, 0.39, 0.144, 0.752);
    ball(g, white, 0, 1.31, 0.4, 0.23);
    box(g, "ff881f", 0, 1.28, 0.665, 0.22, 0.14, 0.33, 0.15);
    for (let s of [-1, 1]) ball(g, ink, 0.153 * s, 1.36, 0.534, 0.045);
  } else if (cat || dog) {
    let c = dog ? "c8894a" : "ff9349";
    ball(g, c, 0, 0.59, 0, 0.38, 0.4, 0.68);
    ball(g, c, 0, 0.864, 0.52, 0.498, 0.46, 0.412);
    for (let s of [-1, 1]) {
      if (dog) ball(g, "814827", s * 0.408, 0.87, 0.51, 0.152, 0.4, 0.242);
      else tube(g, c, s * 0.266, 1.26, 0.53, 0.2, 0.414, 0.08, 4);
      ball(g, ink, s * 0.177, 0.95, 0.886, 0.063);
      for (let d of [-1, 1])
        ball(g, cream, s * 0.22, 0.239, d * 0.34, 0.134, 0.263, 0.143);
    }
    ball(g, cream, 0, 0.764, 0.866, 0.25, 0.201, 0.21);
    ball(g, ink, 0, 0.843, 1.036, 0.111, 0.075, 0.078);
    ball(g, c, 0.11, 0.769, -0.622, 0.15, 0.431, 0.143).rotation.x = -0.59;
  } else {
    let c = [
      "56a0df",
      "f4697a",
      "74d385",
      "a175d6",
      "9b6948",
      "db8247",
      "384f73",
      "f2ac45",
    ][kind];
    for (let s of [-1, 1]) {
      box(g, ink, s * 0.209, 0.33, 0, 0.32, 0.68, 0.43, 0.15);
      ball(g, "fcc49a", s * 0.425, 0.904, 0.06, 0.171, 0.44, 0.2);
    }
    box(g, c, 0, 1.056, 0, 0.89, 1, 0.64, 0.2);
    ball(g, "ffca9d", 0, 1.894, 0, 0.63, 0.632, 0.586);
    ball(
      g,
      kind === 3 ? "e6e0dc" : "603949",
      0,
      2.24,
      -0.11,
      0.659,
      0.421,
      0.594,
    );
    for (let s of [-1, 1]) {
      if (kind === 3) ring(g, ink, s * 0.229, 1.953, 0.594, 0.167, 0.12);
    }
    ball(g, "eb8769", 0, 1.82, 0.593, 0.117, 0.088, 0.097);
    if (kind >= 6) {
      tube(g, c, 0, 2.485, 0, 0.62, 0.3, 0.93);
      box(g, c, 0, 2.393, 0.43, 1.03, 0.095, 0.686);
      ball(g, "ffdc59", 0, 2.492, 0.635, 0.12);
    }
    if (kind === 3) ball(g, "d9d7d3", 0, 2.59, -0.17, 0.321);
    if (kind === 2) g.scale.setScalar(0.79);
    if (kind >= 6)
      tube(g, "ffde76", 0.56, 1.19, 0.4, 0.123, 0.563).rotation.x = Math.PI / 2;
  }
  bake(g);
  if (!dog && !cat) {
    const eyes = group(g, 0, 1.948, 0);
    for (let s of [-1, 1])
      ball(eyes, ink, s * 0.232, 0, 0.536, 0.074, 0.084, 0.05);
    g.userData.eyes = bake(eyes);
  }
  return g;
}
export function vehicle(t) {
  let g = group();
  if (t === 1) {
    tube(g, ink, 0, 0.15, 0, 0.79, 0.26);
    tube(g, "efefdf", 0, 0.321, 0, 0.74, 0.143);
    tube(g, "65ddce", 0, 0.4, 0.29, 0.144, 0.044);
  } else {
    box(g, t === 2 ? "ff685a" : "465374", 0, 0.3, 0, 1.12, 0.185, 1.872, 0.12);
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) {
        tube(
          g,
          "202135",
          s * 0.538,
          0.198,
          j * 0.626,
          0.223,
          0.219,
        ).rotation.z = Math.PI / 2;
        if (t === 0)
          box(g, "b4d5de", s * 0.55, 0.693, j * 0.834, 0.066, 0.813, 0.052);
      }
      if (t === 0)
        for (let j = 0; j < 4; j++)
          box(g, "cfedfc", s * 0.55, 0.518 + j * 0.18, 0, 0.046, 0.048, 1.765);
    }
    if (t === 0) box(g, "ff7555", 0, 1.083, -0.845, 1.257, 0.12, 0.12);
    if (t === 3) {
      box(g, "f44b35", 0, 0.602, 0.449, 1.112, 0.617, 1.053, 0.11);
      box(g, ink, 0, 0.776, -0.583, 1.072, 0.767, 0.325, 0.11);
    }
  }
  return bake(g);
}

export function controlTruck(parent) {
  const truck = group(parent);
  box(truck, "3d577a", 0, 0.73, -0.85, 2.7, 0.8, 4.59, 0.12);
  box(truck, "f2e9cc", 0, 1.22, -2.31, 2.64, 1.46, 1.61, 0.16);
  box(truck, "25355b", 0, 1.93, -2.23, 2.56, 1.01, 1.58, 0.14);
  box(truck, "f5e7cb", 0, 2.46, -2.19, 2.73, 0.19, 1.77, 0.12);
  box(truck, "486589", 0, 2.61, -2.23, 1.78, 0.17, 0.46, 0.08);
  for (const d of [-1, 1]) {
    box(
      truck,
      d > 0 ? "ff5347" : "7dcafa",
      d * 0.47,
      2.76,
      -2.23,
      0.76,
      0.24,
      0.42,
      0.08,
    );
    box(truck, "ffe67e", d * 0.87, 1.1, -3.131, 0.59, 0.31, 0.09, 0.05);
    box(truck, "f5e9c9", d * 1.32, 1.06, -0.81, 0.078, 0.45, 4.3);
    for (const j of [-2.29, 0.52]) {
      tube(truck, ink, d * 1.24, 0.48, j, 0.498, 0.35, 1, 12).rotation.z =
        Math.PI / 2;
      tube(truck, "92a6c3", d * 1.44, 0.48, j, 0.269, 0.1).rotation.z =
        Math.PI / 2;
    }
    ball(truck, "28787d", d * 1.37, 1.11, -2.17, 0.042, 0.15, 0.21);
    for (const j of [-1, 0, 1])
      ball(
        truck,
        "28787d",
        d * 1.37,
        1.33,
        -2.17 + j * 0.17,
        0.042,
        0.077,
        0.074,
      );
  }
  return bake(truck);
}
