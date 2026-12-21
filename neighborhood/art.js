import { T, box, group, line, tube, ball, bake, ring } from "../src/models.js";
import { colors, shirts, catalog } from "./data.js";
export { T, box, group, line, tube, ball, bake, ring };
const ink = "1d2b3e",
  cream = "fff2d1",
  wood = "b66538",
  pine = "28775a",
  sun = "ffba28",
  red = "ed493c",
  chrome = "b7cdd2",
  rubber = "213047",
  white = "fffaf0",
  glass = "497487";
const skins = ["ffb175", "d98852", "965437", "6b392c"],
  hair = ["563127", "36233a", "c27128", "ecdbcc", "b14e2b"];
const duo = [-1, 1];
export function trim(g) {
  bake(g);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return g;
}
export function dad(p, profile = {}, cop = false) {
  const root = group(p),
    body = group(root),
    head = group(body, 0, 1.79, 0),
    legs = [],
    arms = [],
    c = cop ? "305782" : shirts[profile.shirt] || shirts[0],
    skin = skins[profile.skin] || skins[0],
    beard = hair[profile.hair] || hair[0],
    cap = cop ? "223457" : c;
  const shirt = group(body);
  ball(shirt, c, 0, 1.026, 0, 0.536, 0.57, 0.427, 18);
  ball(shirt, "e0a566", 0, 0.739, -0.019, 0.47, 0.235, 0.36);
  tube(shirt, "583d31", 0, 0.799, 0, 0.481, 0.099, 1, 18).scale.z = 0.401;
  box(shirt, sun, 0, 0.81, 0.4, 0.18, 0.112, 0.04, 0.1);
  ball(shirt, skin, 0, 1.468, 0, 0.25, 0.19, 0.237);
  for (let s of duo) {
    box(
      shirt,
      white,
      s * 0.149,
      1.407,
      0.233,
      0.256,
      0.067,
      0.226,
      0.04,
    ).rotation.z = s * 0.38;
    const leg = group(root, s * 0.243, 0.728, 0);
    tube(leg, "d39a59", 0, -0.126, 0, 0.215, 0.324, 0.97).scale.z = 0.257;
    box(leg, "e7b575", s * 0.14, -0.166, 0, 0.167, 0.199, 0.281, 0.07);
    tube(leg, skin, 0, -0.346, 0, 0.125, 0.272);
    tube(leg, white, 0, -0.486, 0, 0.132, 0.209);
    for (let j of [0, 1])
      tube(leg, j ? red : c, 0, -0.43 - j * 0.047, 0, 0.134, 0.023);
    box(leg, ink, 0, -0.668, 0.061, 0.35, 0.095, 0.57, 0.25);
    box(leg, white, 0, -0.585, 0.065, 0.356, 0.16, 0.572, 0.3);
    for (let j of [-1, 1])
      box(leg, c, s * 0.179, -0.588, j * 0.043, 0.013, 0.087, 0.05).rotation.x =
        -0.45;
    legs.push(trim(leg));
    const arm = group(body, s * 0.464, 1.275, 0);
    ball(arm, c, 0.056 * s, -0.092, 0, 0.214, 0.225, 0.224);
    tube(arm, skin, s * 0.067, -0.308, 0.023, 0.149, 0.343);
    ball(arm, skin, s * 0.065, -0.505, 0.08, 0.165, 0.185, 0.176);
    ball(arm, skin, -s * 0.048, -0.485, 0.189, 0.087, 0.099, 0.086);
    if (s === 1) {
      tube(arm, ink, s * 0.067, -0.394, 0.029, 0.164, 0.079);
      ball(arm, chrome, 0.191, -0.394, 0.066, 0.05, 0.066, 0.067);
    }
    arms.push(trim(arm));
  }
  box(shirt, "ffffff", 0.255, 1.16, 0.367, 0.182, 0.144, 0.031, 0.07);
  box(shirt, "ffae36", 0.28, 1.263, 0.365, 0.033, 0.079, 0.03);
  for (let j of [0, 1, 2])
    ball(shirt, cream, 0, 1.34 - j * 0.118, 0.374 + j * 0.029, 0.032);
  trim(shirt);
  box(head, skin, 0, 0.025, 0, 0.956, 0.898, 0.842, 0.39);
  ball(head, skin, 0, -0.213, 0.172, 0.463, 0.272, 0.335, 18);
  ball(head, beard, 0, 0.235, -0.095, 0.514, 0.332, 0.456, 18);
  for (let s of duo) {
    ball(head, skin, s * 0.488, -0.055, -0.006, 0.115, 0.168, 0.099);
    ball(head, "d8774d", s * 0.534, -0.054, 0.073, 0.054, 0.082, 0.041);
    box(head, beard, s * 0.449, 0.103, -0.068, 0.079, 0.325, 0.448, 0.2);
    ball(head, white, s * 0.19, 0.036, 0.393, 0.133, 0.156, 0.079, 14);
    ball(head, ink, s * 0.179, 0.036, 0.463, 0.068, 0.092, 0.032);
    ball(head, white, s * 0.179 - 0.016, 0.074, 0.491, 0.018);
    ball(head, beard, s * 0.216, 0.192, 0.407, 0.164, 0.045, 0.046).rotation.z =
      s * 0.16;
    ball(head, "fa8453", s * 0.342, -0.104, 0.37, 0.084, 0.044, 0.027);
  }
  ball(head, "572e2b", 0, -0.252, 0.483, 0.133, 0.078, 0.026);
  box(head, white, 0, -0.228, 0.51, 0.179, 0.047, 0.018, 0.15);
  if (profile.stache !== false)
    for (let s of duo)
      ball(
        head,
        beard,
        s * 0.134,
        -0.15,
        0.506,
        0.196,
        0.084,
        0.072,
        16,
      ).rotation.z = -s * 0.245;
  ball(head, skin, 0, -0.053, 0.503, 0.141, 0.115, 0.098, 16);
  const hat = cop ? 0 : (profile.hat ?? 0);
  if (hat === 0 || hat === 4 || hat === 2) {
    let paint = hat === 4 ? sun : cap;
    ball(head, paint, 0, 0.4, -0.039, 0.57, 0.297, 0.54, 20);
    tube(head, paint, 0, 0.354, -0.025, 0.557, 0.122, 0.966, 20);
    if (hat === 0) ball(head, paint, 0, 0.306, 0.4, 0.496, 0.05, 0.375, 24);
    else tube(head, paint, 0, 0.325, 0, hat === 2 ? 0.73 : 0.622, 0.059, 1, 20);
    ball(head, paint, 0, 0.69, -0.04, 0.063, 0.039, 0.063);
    ball(head, white, 0, 0.485, 0.474, 0.127, 0.119, 0.027);
    box(head, cop ? sun : red, 0, 0.479, 0.505, 0.107, 0.089, 0.025);
    for (let s of duo)
      box(
        head,
        cop ? sun : red,
        s * 0.037,
        0.536,
        0.505,
        0.109,
        0.03,
        0.027,
      ).rotation.z = -s * 0.67;
  } else if (hat === 3) {
    ball(head, "ac582d", 0, 0.353, -0.01, 0.796, 0.069, 0.765, 18);
    tube(head, "e09245", 0, 0.53, 0, 0.477, 0.38, 0.79);
    tube(head, "673422", 0, 0.421, 0, 0.459, 0.081);
  } else if (hat === 5) {
    tube(head, sun, 0, 0.427, 0, 0.515, 0.25);
    for (let n = 0; n < 9; n++)
      tube(
        head,
        sun,
        0.424 * Math.sin(n * 0.698),
        0.64,
        0.424 * Math.cos(n * 0.698),
        0.16,
        0.249,
        0.01,
        4,
      );
  }
  trim(head);
  return {
    root,
    body,
    head,
    animate(t, walk, holding, ride, stun, duck, hit) {
      const beat = Math.sin(t * 12);
      root.rotation.x = stun ? -1.42 : duck ? 0.29 : 0;
      root.position.y = stun ? 0.63 : ride ? 0.51 : duck ? -0.18 : 0;
      body.position.y =
        walk && !ride ? 0.079 * Math.abs(beat) : 0.021 * Math.sin(t * 2.3);
      body.rotation.z = stun ? 0.22 : walk && !ride ? beat * 0.036 : 0;
      head.rotation.y = 0.066 * Math.sin(t * 2.18);
      head.rotation.x = duck ? -0.22 : 0.036 * Math.cos(t * 2.8);
      for (let j = 0; j < 2; j++) {
        const k = j ? 1 : -1;
        legs[j].rotation.x = ride ? -1.19 : walk ? k * beat * 0.79 : 0;
        arms[j].rotation.x =
          hit && j
            ? -1.8
            : holding
              ? -1.53
              : ride
                ? -1.13
                : walk
                  ? -k * beat * 0.63
                  : -0.08;
        arms[j].rotation.z = stun ? k * 1.8 : holding ? k * 0.15 : k * 0.11;
      }
    },
  };
}
export function flamingo(g, x = 0, y = 0, z = 0, gold = false) {
  let f = group(g, x, y, z),
    c = gold ? "ffc31d" : "fb5380",
    wing = gold ? "ff8d1c" : "d62b64";
  for (let s of duo) {
    line(f, "ec7a2d", [s * 0.109, 0.02, -0.05], [s * 0.109, 0.73, 0], 0.025);
    ball(f, wing, s * 0.186, 0.778, 0, 0.08, 0.128, 0.24);
  }
  ball(f, c, 0, 0.763, 0, 0.236, 0.199, 0.367, 18);
  line(f, c, [0, 0.78, 0.244], [0, 1.13, 0.39], 0.071);
  line(f, c, [0, 1.1, 0.39], [0, 1.36, 0.31], 0.068);
  ball(f, c, 0, 1.385, 0.407, 0.154, 0.155, 0.195, 18);
  ball(f, "ffefb4", 0, 1.356, 0.58, 0.12, 0.096, 0.149);
  ball(f, ink, 0, 1.296, 0.668, 0.092, 0.093, 0.095);
  for (let s of duo) {
    ball(f, white, s * 0.131, 1.418, 0.451, 0.038);
    ball(f, ink, s * 0.15, 1.419, 0.462, 0.025);
  }
  return f;
}
function wheel(p, x, y, z, r) {
  for (const [c, dx, rad, len] of [
    [rubber, 0, r, 0.252],
    ["ece7d1", 0.127, r * 0.57, 0.038],
    ["839bb1", 0.163, r * 0.25, 0.044],
  ])
    tube(p, c, x + Math.sign(x) * dx, y, z, rad, len, 1, 16).rotation.z =
      Math.PI / 2;
}
export function machine(g, k, c) {
  let truck = k === "truck",
    tractor = k === "tractor",
    mower = k === "mower",
    big = truck || tractor;
  const w = truck ? 1.14 : tractor ? 0.93 : mower ? 0.683 : 0.536,
    r = big ? 0.488 : 0.275;
  if (truck) {
    box(g, c, 0, 0.877, 0, 2.32, 0.822, 4.39, 0.127);
    box(g, c, 0, 1.699, 0.31, 2.19, 1.26, 1.95, 0.16);
    box(g, "235178", 0, 1.799, 0.319, 2.211, 0.739, 1.971, 0.15);
    box(g, "f2f4dd", 0, 2.235, 0.323, 2.243, 0.147, 1.96, 0.17);
    box(g, "243d4b", 0, 1.304, -1.25, 1.944, 0.054, 1.46);
    for (const s of duo) {
      box(g, c, s * 1.056, 1.47, -1.25, 0.176, 0.403, 1.88);
      box(g, c, s * 1.092, 1.793, 0.325, 0.076, 0.815, 0.102);
      box(g, cream, s * 0.831, 1.089, 2.189, 0.46, 0.32, 0.13, 0.099);
      box(g, red, s * 0.822, 0.99, -2.214, 0.322, 0.37, 0.082);
      box(g, chrome, 0, 0.58, s * 2.197, 2.41, 0.169, 0.224, 0.149);
    }
    box(g, rubber, 0, 0.96, 2.212, 0.996, 0.341, 0.083);
    for (let n = -3; n <= 3; n++)
      box(g, chrome, n * 0.137, 0.96, 2.266, 0.069, 0.292, 0.03);
  } else if (tractor || mower) {
    let v = group(g);
    if (tractor) v.scale.set(1.37, 1.58, 1.27);
    box(v, rubber, 0, 0.424, 0, 1.22, 0.345, 2.1, 0.082);
    box(v, c, 0, 0.704, 0.588, 1.11, 0.747, 1.21, 0.118);
    box(v, "ffca47", 0, 0.876, 0.618, 1.135, 0.089, 1.198, 0.035);
    box(v, rubber, 0, 0.745, 1.215, 0.802, 0.372, 0.084, 0.12);
    for (let j = -3; j <= 3; j++)
      box(v, chrome, j * 0.096, 0.723, 1.265, 0.042, 0.25, 0.04);
    for (let s of duo) {
      box(v, cream, s * 0.43, 0.95, 1.222, 0.221, 0.144, 0.11, 0.15);
      box(v, c, s * 0.583, 0.68, -0.71, 0.455, 0.111, 0.978, 0.16);
    }
    box(v, "e8992e", 0, 0.204, 0, 1.76, 0.21, 1.25, 0.2);
    box(v, rubber, 0, 0.797, -0.467, 0.85, 0.18, 0.81, 0.168);
    box(v, rubber, 0, 1.008, -0.842, 0.894, 0.511, 0.19, 0.231).rotation.x =
      -0.13;
    line(v, ink, [0, 0.73, 0.2], [0, 1.215, 0.021], 0.06);
    ring(v, ink, 0, 1.22, 0.043, 0.274, 0.157).rotation.x = 1.16;
    if (tractor) {
      tube(v, ink, 0.395, 1.2, 0.748, 0.055, 0.884);
      tube(v, chrome, 0.395, 1.696, 0.748, 0.078, 0.149);
    }
  } else {
    box(g, chrome, 0, 0.524, 0, 1.094, 0.111, 1.487);
    for (const s of duo) {
      box(g, k === "cart" ? chrome : c, s * 0.495, 0.814, 0, 0.085, 0.57, 1.56);
      line(
        g,
        chrome,
        [s * 0.48, 0.513, -0.64],
        [s * 0.48, 1.137, -1.016],
        0.042,
      );
      for (const j of duo)
        box(
          g,
          k === "cart" ? chrome : c,
          0,
          0.799,
          j * 0.737,
          0.94,
          0.55,
          0.07,
        );
    }
    box(g, red, 0, 1.117, -1.029, 1.129, 0.127, 0.122, 0.192);
  }
  for (let s of duo)
    for (let j of duo)
      wheel(
        g,
        s * w,
        r,
        j * (truck ? 1.472 : tractor ? 0.962 : 0.691),
        r * (j < 0 && tractor ? 1.24 : 1),
      );
}
export function tree(p, x, z, s = 1, variant = 0) {
  const g = group(p, x, 0, z);
  g.scale.setScalar(s);
  tube(g, "865639", 0, 1.517, 0, 0.33, 3.04, 0.63, 8);
  const leaves = [
    ["286e51", "328555", "63a845", "8bbf46"],
    ["34705a", "3a9366", "68ac52", "a6c853"],
    ["ad5530", "ec7c36", "f99d32", "ffc246"],
  ][variant % 3];
  for (let n = 0; n < 7; n++) {
    let a = n * 2.4,
      x = Math.sin(a) * 1.02,
      z = Math.cos(a) * 1.06;
    if (n % 2 === 0) line(g, "754432", [0, 1.36, 0], [x, 3, z], 0.126);
    ball(g, leaves[n % 3], x, 3.2 + n * 0.16, z, 1.525, 1.46, 1.46, 8);
  }
  ball(g, leaves[3], -0.23, 4.99, 0.018, 1.685, 1.5, 1.65, 8);
}
export function bloom(p, x, y, z, s, c) {
  let g = group(p, x, y, z);
  g.scale.setScalar(s);
  tube(g, "508437", 0, 0.266, 0, 0.026, 0.54);
  for (let j of duo)
    ball(g, "56a133", j * 0.102, 0.21, 0, 0.133, 0.052, 0.088, 6).rotation.z =
      j * 0.55;
  for (let j = 0; j < 5; j++)
    ball(
      g,
      c,
      0.11 * Math.sin(j * 1.257),
      0.559 + 0.11 * Math.cos(j * 1.257),
      0,
      0.082,
      0.088,
      0.058,
      6,
    );
  ball(g, sun, 0, 0.57, 0.06, 0.088, 0.083, 0.055, 7);
}

export function prop(k, tint = 0, empty = false) {
  const g = group(),
    c = colors[tint % 4] || colors[0],
    w = catalog[k][3];
  const b = (...args) => box(g, ...args),
    t = (...args) => tube(g, ...args),
    a = (...args) => ball(g, ...args);
  const poles = (w, d, h, col = wood) => {
    for (let s of duo)
      for (let j of duo)
        b(col, (s * w) / 2, h / 2, (d * j) / 2, 0.109, h, 0.109);
  };
  if (["mower", "tractor", "truck", "cart", "barrow"].includes(k))
    machine(g, k, k === "truck" ? c : k === "tractor" ? "55973a" : red);
  else
    switch (k) {
      case "flamingo":
        flamingo(g);
        break;
      case "gnome":
        a("4060a2", 0, 0.294, 0, 0.234, 0.267, 0.194);
        a("ffb073", 0, 0.577, 0, 0.197, 0.195, 0.187);
        t(red, 0, 0.889, 0, 0.262, 0.591, 0.025);
        a(white, 0, 0.451, 0.151, 0.182, 0.232, 0.118);
        for (let s of duo) {
          a(ink, s * 0.088, 0.594, 0.173, 0.026);
          a(ink, s * 0.134, 0.079, 0.063, 0.103, 0.091, 0.13);
        }
        a("ff9766", 0, 0.528, 0.241, 0.072);
        break;
      case "duck":
      case "chicken":
      case "float": {
        let hen = k === "chicken",
          f = hen ? cream : sun;
        a(f, 0, 0.267, 0, 0.24, 0.219, 0.31);
        a(f, 0, 0.528, 0.166, 0.183);
        for (const s of duo) {
          a(ink, 0.11 * s, 0.565, 0.303, 0.029);
          a("f68b23", s * 0.11, 0.05, 0, 0.083, 0.052, 0.112);
          a(
            hen ? "d2bda3" : "ff8f22",
            s * 0.198,
            0.293,
            -0.044,
            0.084,
            0.108,
            0.162,
          );
        }
        b("ff7532", 0, 0.471, 0.347, 0.182, 0.071, 0.135, 0.17);
        if (hen) a(red, 0, 0.716, 0.145, 0.077, 0.113, 0.118);
        if (k === "float") g.scale.setScalar(2.5);
        break;
      }
      case "dog":
        a("b1653c", 0, 0.571, 0, 0.334, 0.324, 0.51);
        a("eaa05c", 0, 0.876, 0.361, 0.376);
        for (let s of duo) {
          for (let j of duo)
            t("a56544", s * 0.201, 0.222, j * 0.293, 0.093, 0.43);
          a("7e3f30", s * 0.333, 0.892, 0.368, 0.113, 0.245, 0.158);
          a(ink, s * 0.142, 0.962, 0.682, 0.047);
        }
        a(cream, 0, 0.819, 0.684, 0.213, 0.151, 0.166);
        a(ink, 0, 0.88, 0.82, 0.082);
        a("ae6339", 0, 0.756, -0.443, 0.064, 0.361, 0.083).rotation.x = -0.57;
        break;
      case "paint":
      case "can":
      case "fertilizer":
        t(k === "can" ? pine : cream, 0, 0.48, 0, 0.386, 0.9, 1.17);
        t(k === "can" ? "1d594b" : chrome, 0, 0.957, 0, 0.48, 0.097);
        b(k === "paint" ? "fc5a9d" : sun, 0, 0.54, 0.431, 0.38, 0.22, 0.059);
        b(ink, 0, 1.046, 0, 0.275, 0.103, 0.123);
        if (k === "can")
          for (let s of duo) wheel(g, 0.335 * s, 0.123, -0.23, 0.139);
        break;
      case "trash":
        a("39465c", 0, 0.352, 0, 0.438, 0.428, 0.403, 9);
        t(ink, 0, 0.801, 0, 0.152, 0.209, 0.34, 7);
        t(sun, 0, 0.749, 0, 0.14, 0.062);
        break;
      case "leaves":
        for (let n = 0; n < 12; n++)
          a(
            ["f5bb39", "b45228", "e87a27"][n % 3],
            Math.sin(n * 2) * 0.43,
            0.083 + 0.095 * Math.cos(n),
            Math.cos(n * 4) * 0.361,
            0.223,
            0.077,
            0.24,
            6,
          ).rotation.z = n * 0.76;
        break;
      case "scrap":
        for (let n = 0; n < 4; n++)
          b(
            n % 2 ? chrome : wood,
            0,
            0.113 + n * 0.144,
            0,
            0.88,
            0.143,
            0.42,
          ).rotation.y = n * 0.64;
        break;
      case "box":
      case "kit":
        b("be773e", 0, 0.46, 0, 1.021, 0.899, 0.922, 0.04);
        b("edb869", 0, 0.467, 0, 0.207, 0.904, 0.938);
        b(white, 0.222, 0.562, 0.471, 0.306, 0.217, 0.025);
        if (k === "kit") {
          b("407b9c", 0, 0.967, 0, 1.21, 0.125, 0.75);
          for (let j of duo) b(wood, 0, 1.085, j * 0.198, 1.465, 0.123, 0.287);
        }
        break;
      case "cord":
      case "wheel":
      case "hose":
        for (let i = 0; i < 3; i++)
          ring(
            g,
            k === "hose" ? "27987d" : k === "cord" ? "e07624" : ink,
            0,
            0.102 + i * 0.114,
            0,
            0.377,
            0.19,
          ).rotation.x = Math.PI / 2;
        if (k !== "wheel") b(sun, 0.3, 0.415, 0, 0.165, 0.109, 0.336);
        break;
      case "drill":
      case "washer":
      case "blower":
        b(ink, 0, 0.197, 0, 0.165, 0.384, 0.196);
        b(sun, 0, 0.401, 0.044, 0.332, 0.297, 0.488, 0.091);
        b(ink, 0, 0.417, 0.417, 0.163, 0.164, k === "drill" ? 0.358 : 0.865);
        b(ink, 0, 0.069, 0, 0.286, 0.133, 0.302);
        break;
      case "tv":
      case "clock":
        b(ink, 0, 0.583, 0, w, 0.79, 0.185, 0.088);
        b(k === "tv" ? glass : red, 0, 0.575, 0.101, w * 0.87, 0.624, 0.058);
        b(ink, 0, 0.117, 0, w * 0.6, 0.158, 0.393);
        if (k === "clock") {
          a(cream, 0, 0.578, 0.166, 0.232, 0.232, 0.046);
          b(ink, 0, 0.645, 0.216, 0.033, 0.132, 0.023);
          b(ink, 0.044, 0.583, 0.22, 0.11, 0.032, 0.022);
        }
        break;
      case "bed":
      case "sofa":
      case "chair":
        poles(w * 0.83, 1, 0.41);
        b(wood, 0, 0.408, 0, w, 0.274, 1.24, 0.088);
        b(k === "bed" ? cream : c, 0, 0.627, 0, w, 0.266, 1.205, 0.18);
        b(k === "bed" ? wood : c, 0, 0.886, -0.58, w, 0.917, 0.238, 0.16);
        if (k === "bed") {
          b(white, 0, 0.794, -0.322, w * 0.789, 0.15, 0.395, 0.25);
          b(c, 0, 0.802, 0.226, w * 0.96, 0.123, 0.766, 0.16);
        } else
          for (const s of duo)
            b(c, s * (w * 0.5 - 0.109), 0.818, 0, 0.222, 0.479, 1.2, 0.151);
        break;
      case "grill":
      case "kitchen":
      case "stand":
      case "table":
      case "coop":
        poles(w * 0.83, 0.815, 0.817);
        b(wood, 0, 0.819, 0, w, 0.153, 1.01, 0.04);
        if (k === "stand" || k === "coop") {
          poles(w * 0.9, 0.87, 1.978, cream);
          b("e79242", 0, 0.534, 0, w, 0.753, 1.06);
          for (let j = 0; j < 7; j++)
            b(
              j % 2 ? cream : red,
              ((j - 3) * w) / 6,
              2.04,
              0,
              w / 6,
              0.181,
              1.355,
            );
          if (k === "stand")
            for (let j = -2; j <= 2; j++)
              t("ffe462", j * 0.237, 1, 0, 0.086, 0.219, 1.3);
          else b(ink, 0, 0.47, 0.54, 0.61, 0.668, 0.041);
        } else if (k !== "table") {
          b(rubber, 0, 0.845, 0, w * 0.89, 0.23, 0.954, 0.089);
          b(red, 0, 1.094, -0.04, w * 0.79, 0.452, 0.951, 0.23);
          b(chrome, 0, 1.155, 0.466, 0.795, 0.072, 0.081);
          for (let s of duo)
            t(ink, s * 0.63, 0.151, 0, 0.15, 0.102).rotation.z = Math.PI / 2;
        }
        break;
      case "garden":
      case "flowers":
      case "bush":
        b("834932", 0, 0.14, 0, w, 0.27, w * 0.75, 0.05);
        if (k === "bush") {
          t(wood, 0, 0.604, 0, 0.138, 1.19);
          a("338845", 0, 1.123, 0, 0.706, 0.669, 0.656, 9);
          a("6aac3e", 0, 1.781, 0, 0.438, 0.438, 0.416, 9);
        } else
          for (let j = -1; j <= 1; j++)
            for (let s of duo) {
              let x = j * w * 0.306,
                z = s * w * 0.182;
              if (k === "garden") {
                a("569835", x, 0.428, z, 0.282, 0.22, 0.294, 8);
                a("ff5d36", x, 0.566, z, 0.122);
              } else
                bloom(
                  g,
                  x,
                  0.219,
                  z,
                  0.86 + j * 0.09,
                  s > 0 ? "fff5c1" : "ff782b",
                );
            }
        break;
      case "deck":
      case "patio":
      case "court":
      case "ramp":
      case "gazebo":
      case "treehouse":
        const high = k === "treehouse" ? 2.5 : 0.29;
        if (k === "treehouse") t(wood, 0, 1.3, 0, 0.372, 2.6);
        for (let i = 0; i < 10; i++)
          b(
            k === "court"
              ? "38899d"
              : k === "patio"
                ? "c4b6a1"
                : i % 2
                  ? "b97648"
                  : "c68953",
            0,
            k === "ramp" ? 0.16 + i * 0.17 : high,
            ((i - 4.5) * w) / 10,
            w,
            0.214,
            w * 0.097,
          );
        if (k === "court") {
          t(ink, 0, 1.417, -1.81, 0.055, 2.84);
          b(cream, 0, 2.856, -1.81, 1.4, 0.935, 0.118);
          ring(g, red, 0, 2.62, -1.423, 0.349, 0.092).rotation.x = Math.PI / 2;
          a("e97428", 0.7, 0.685, 1, 0.254);
        }
        if (k === "treehouse" || k === "gazebo") {
          for (let s of duo)
            for (let j of duo)
              b(cream, s * 1.25, high + 1.067, j * 1.25, 0.134, 2.21, 0.134);
          t(
            k === "treehouse" ? red : pine,
            0,
            high + 2.635,
            0,
            2.471,
            1,
            0.055,
            4,
          ).rotation.y = 0.785;
        }
        break;
      case "garage":
      case "shed":
        b(k === "shed" ? wood : pine, 0, 1.18, 0, w, 2.34, w * 0.82);
        t(ink, 0, 2.825, 0, w * 0.764, 1.01, 0.06, 4).rotation.y = 0.785;
        b(cream, 0, 1.046, w * 0.417, w * 0.61, 2.13, 0.069);
        for (let i = 0; i < 5; i++)
          b(chrome, 0, 0.236 + i * 0.411, w * 0.434, w * 0.602, 0.037, 0.039);
        break;
      case "pool":
      case "tub":
      case "trampoline":
      case "tunnel":
        t(
          k === "tunnel" ? ink : k === "tub" ? wood : "3c79c6",
          0,
          0.286,
          0,
          w * 0.483,
          0.53,
          1,
          24,
        );
        t(
          empty || k === "tunnel" || k === "trampoline" ? rubber : "4fdbfa",
          0,
          0.56,
          0,
          w * 0.454,
          0.055,
          1,
          24,
        );
        ring(
          g,
          k === "trampoline" ? sun : white,
          0,
          0.59,
          0,
          w * 0.463,
          0.059,
        ).rotation.x = Math.PI / 2;
        break;
      case "tall":
      case "fence":
      case "wall":
      case "lights":
      case "ladder":
        const ht =
          k === "tall" ? 2.8 : k === "ladder" ? 3 : k === "lights" ? 2.56 : 1.2;
        for (const s of duo)
          b(
            k === "ladder" ? chrome : wood,
            s * w * 0.437,
            ht / 2,
            0,
            0.136,
            ht,
            0.169,
          );
        if (k === "lights") {
          b(ink, 0, ht, 0, w, 0.041, 0.041);
          for (let j = -4; j <= 4; j++)
            a(j % 2 ? red : sun, j * 0.26, ht - 0.13, 0, 0.107);
        } else if (k === "ladder")
          for (let j = 0; j < 8; j++)
            b(chrome, 0, 0.255 + j * 0.355, 0, 0.974, 0.067, 0.124);
        else
          for (let j = 0; j < 8; j++)
            b(
              k === "wall" ? "988670" : k === "tall" ? "c5844a" : cream,
              ((j - 3.5) * w) / 8,
              ht / 2,
              0,
              w * 0.118,
              ht * 0.92,
              0.15,
            );
        break;
      case "flag":
        t(cream, 0, 1.646, 0, 0.062, 3.29);
        a(sun, 0, 3.31, 0, 0.103);
        b(c, 0.557, 2.793, 0, 1.124, 0.77, 0.042);
        b(white, 0.513, 2.796, 0.025, 0.392, 0.392, 0.038).rotation.z = 0.785;
        break;
      case "lock":
        t(sun, 0, 0.277, 0, 0.279, 0.5);
        ring(g, chrome, 0, 0.602, 0, 0.188, 0.276);
        break;
      case "lamp":
      case "camera":
      case "alarm":
      case "sentry":
      case "irrigation":
      case "sprinkler":
        const height = ["sentry", "irrigation", "sprinkler"].includes(k)
          ? 0.542
          : 1.94;
        t(ink, 0, height / 2, 0, 0.063, height);
        t(ink, 0, 0.09, 0, 0.32, 0.168);
        b(k === "alarm" ? red : cream, 0, height, 0, 0.584, 0.387, 0.558, 0.16);
        a(k === "lamp" ? sun : ink, 0, height, 0.295, 0.147, 0.148, 0.075);
        break;
      default:
        throw Error("Missing model " + k);
    }
  return trim(g);
}
