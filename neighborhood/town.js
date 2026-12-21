import {
  T,
  group,
  bake,
  trim,
  tree,
  flamingo,
  bloom,
  box,
  line,
  ball,
  tube,
  ring,
  dad,
  prop,
} from "./art.js";
import { lots, point, local, colors, landmarks } from "./data.js";
import { walls } from "./world.js";
const pale = "fff3d7",
  stone = "b5b9aa",
  border = "f4ead2",
  dark = "294253",
  tile = "b53b2c",
  wood = "ac5632",
  gold = "ffbd44",
  leaf = "69af4d",
  navy = "224052";
export const palette = [
  "46b8ae",
  "f4965d",
  "87a6e1",
  "f2797a",
  "f5b63b",
  "9cc362",
  "dbc6a8",
  "fa4bba",
];
const duo = [-1, 1];
export function roof(
  g,
  x,
  y,
  z,
  w,
  d,
  c = "364e61",
  height = w * 0.27,
  detail = true,
) {
  const len = Math.hypot(w * 0.5, height),
    angle = Math.atan2(height, w * 0.5);
  for (const s of duo) {
    let r = group(g, x + (s * w) / 4, y + height / 2, z);
    r.rotation.z = -s * angle;
    box(r, c, 0, 0, 0, len + 0.14, 0.265, d);
    for (let t of duo)
      box(r, border, 0, -0.079, d * 0.501 * t, len + 0.19, 0.321, 0.159);
    if (detail)
      for (let j = 0; j < Math.floor(len / 0.55); j++)
        box(
          r,
          "152c43",
          s * (len * 0.5 - j * 0.56 - 0.09),
          0.131,
          0,
          0.039,
          0.026,
          d - 0.025,
        );
    box(g, pale, x + w * 0.49 * s, y - 0.143, z, 0.257, 0.25, d + 0.16);
  }
  box(g, c, x, y + height + 0.039, z, 0.433, 0.277, d + 0.13, 0.112);
  for (let j = 0; j < 16; j++)
    box(
      g,
      pale,
      x,
      y + (height * (j + 0.48)) / 16,
      z,
      w * (0.97 - j / 16),
      height / 16 + 0.01,
      d - 0.91,
    );
  for (const s of duo)
    box(g, dark, x, y + 0.78, z + ((d - 0.9) / 2) * s, 1.107, 0.493, 0.072);
}
function windowBox(g, x, y, z, w, front = 1) {
  const p = group(g, x, y, z);
  if (front < 0) p.rotation.y = Math.PI;
  box(p, dark, 0, 0, 0, w + 0.23, 1.88, 0.207);
  box(p, "89c8db", 0, 0, 0.117, w, 1.686, 0.085);
  for (let j of duo) {
    box(p, pale, 0, j * 0.854, 0.151, w + 0.363, 0.13, 0.216);
    box(p, pale, w * 0.504 * j, 0, 0.158, 0.139, 1.716, 0.21);
    box(p, navy, (w * 0.5 + 0.36) * j, 0, 0.081, 0.472, 1.835, 0.147);
    for (let k = 0; k < 8; k++)
      box(
        p,
        "406276",
        (w * 0.5 + 0.36) * j,
        0.746 - k * 0.211,
        0.152,
        0.412,
        0.082,
        0.048,
      );
  }
  box(p, pale, 0, 0, 0.198, w, 0.086, 0.072);
  box(p, pale, 0, 0, 0.201, 0.089, 1.689, 0.096);
  box(p, wood, 0, -1.013, 0.236, w + 0.289, 0.287, 0.406);
  for (let i = -3; i <= 3; i++) {
    ball(p, "2a865b", i * w * 0.142, -0.845, 0.29, 0.19, 0.179, 0.174, 7);
    ball(
      p,
      i % 2 ? gold : "fa645e",
      i * w * 0.142,
      -0.728,
      0.397,
      0.113,
      0.119,
      0.127,
      7,
    );
  }
}
function yardHouse(p, h) {
  const base = group(p),
    top = group(p),
    inside = group(p),
    lock = group(p),
    side = group(p);
  const { s, f } = h;
  const lh = point(h, -4, -1),
    garage = point(h, 6, -1);
  const paint = new T.MeshLambertMaterial({ color: "#" + palette[h.i] });
  const panel = (x, y, z, w, h, d) => {
    let q = box(side, paint, x, y, z, w, h, d);
    q.receiveShadow = q.castShadow = true;
  };
  box(base, "d4a675", lh.x, 0.023, lh.z, 12, 0.089, 8.07);
  for (let j = 0; j < 13; j++)
    box(base, "a46942", lh.x, 0.074, lh.z - 3.6 + j * 0.6, 12, 0.012, 0.022);
  box(base, stone, garage.x, 0.026, garage.z, 8, 0.098, 8.13);
  box(base, "c9c4ab", garage.x, 0.016, h.z + 8.5 * f, 7.459, 0.095, 11.114);
  for (let j = 0; j < 8; j++) {
    const a = point(h, -4, 3.8 + j * 1.28);
    box(base, "e3dec3", a.x, 0.045, a.z, 2.25, 0.077, 1.199, 0.057);
  }
  for (let b of walls.filter((q) => q.i === h.i)) {
    if (b.type === "rail") {
      const dir = b.w > b.d;
      const rail = group(base, b.x, 0, b.z),
        len = Math.max(b.w, b.d);
      if (!dir) rail.rotation.y = Math.PI * 0.5;
      for (let j of [0.39, 0.843])
        box(rail, "d9b784", 0, j, 0, len, 0.163, 0.146);
      for (let i = 0; i < len; i += 0.57)
        box(
          rail,
          border,
          -len / 2 + i + 0.19,
          0.57,
          0,
          0.42,
          1.147,
          0.15,
          0.055,
        );
      continue;
    }
    box(base, "dcad81", b.x, 0.394, b.z, b.w, 0.765, b.d);
    box(base, border, b.x, 0.812, b.z, b.w + 0.052, 0.128, b.d + 0.046);
    if (b.type === "partition") continue;
    panel(b.x, 2.119, b.z, b.w, 3.98, b.d);
    if (b.w > b.d)
      for (let j = 0; j < 10; j++)
        box(top, "f2d597", b.x, 0.313 + j * 0.39, b.z, b.w, 0.022, b.d + 0.073);
  }
  for (const j of [-10, 2, 10])
    for (let v of [-5, 3]) {
      const a = point(h, j, v);
      box(top, border, a.x, 2, a.z, 0.39, 4.11, 0.39);
    }
  for (const j of [-7.61, -0.242])
    for (const v of [3, -5]) {
      const a = point(h, j, v);
      windowBox(
        top,
        a.x,
        2.13,
        a.z + (v === 3 ? 0.178 : -0.178) * f,
        2.151,
        (v === 3 ? 1 : -1) * f,
      );
    }
  for (let u of [-5.2, -2.8]) {
    let a = point(h, u, 3.68);
    box(base, border, a.x, 1.678, a.z, 0.194, 3.361, 0.202);
    box(base, "bb6042", a.x, 0.42, a.z, 0.395, 0.798, 0.391);
    ball(base, gold, a.x, 3.223, a.z, 0.198);
  }
  let front = point(h, -4, 3);
  box(top, "a74d35", front.x, 1.528, front.z, 2.68, 3.151, 0.172);
  box(top, gold, front.x, 2, front.z, 2.5, 4, 0.151);
  box(top, dark, front.x, 2.368, front.z + 0.116 * f, 1.462, 0.618, 0.112);
  ball(top, gold, front.x + 0.778, 0.989, front.z + 0.142 * f, 0.114);
  box(top, navy, front.x, 3.486, front.z + 0.576 * f, 3.438, 0.311, 1.795);
  for (let j = 0; j < 9; j++)
    box(
      lock,
      "bdcfd4",
      garage.x,
      0.2 + j * 0.409,
      h.z + 3 * f,
      7.935,
      0.377,
      0.15,
    );
  box(top, border, garage.x, 3.887, h.z + 3 * f, 8, 0.424, 0.44);
  roof(top, lh.x, 4.06, lh.z, 13.43, 9.514, h.i % 2 ? "315375" : "394962", 3.1);
  roof(top, garage.x, 4, garage.z, 9.118, 9.11, "394962", 2.15);
  box(top, "a44c37", lh.x + 3 * s, 5.77, lh.z - 1.52 * f, 0.876, 3.49, 0.973);
  box(top, "773d31", lh.x + 3 * s, 7.539, lh.z - 1.52 * f, 1.041, 0.288, 1.216);
  let m = point(h, 3, 12.9),
    mb = group(base, m.x, 0, m.z);
  if (f < 0) mb.rotation.y = Math.PI;
  box(mb, wood, 0, 0.694, 0, 0.174, 1.347, 0.174);
  box(mb, "335174", 0, 1.383, 0, 0.693, 0.608, 0.992, 0.218);
  box(mb, colors[h.i], 0, 1.368, 0.488, 0.64, 0.518, 0.082, 0.144);
  box(mb, "ee393c", 0.392, 1.763, 0, 0.061, 0.838, 0.104);
  box(mb, "ee393c", 0.384, 2.081, 0.159, 0.081, 0.219, 0.377);
  const wb = point(h, 9, 1),
    power = point(h, 3.4, 0.1);
  box(inside, wood, wb.x, 0.549, wb.z, 1.854, 1.074, 1.717);
  box(inside, "754639", wb.x, 1.109, wb.z, 2.017, 0.162, 1.773);
  box(inside, "ee4d37", wb.x, 1.383, wb.z, 1.44, 0.478, 0.793, 0.085);
  box(inside, navy, power.x, 1, power.z, 0.66, 1.995, 0.698);
  box(inside, gold, power.x, 1.3, power.z + 0.383, 0.423, 0.311, 0.09);
  for (let j of [-1, 1]) {
    let a = point(h, j < 0 ? -9.15 : 1, j < 0 ? -0.3 : -3.94);
    box(inside, navy, a.x, 0.115, a.z, 1.477, 0.116, 1.533);
    for (let n = 0; n < 5; n++)
      box(inside, wood, a.x, 0.2, a.z - 0.587 + 0.283 * n, 1.214, 0.063, 0.163);
  }
  for (let u of [-12.1, 12.14]) {
    const q = point(h, u, -9.63);
    tree(base, q.x, q.z, 1.107, h.i + (u > 0 ? 1 : 0));
  }
  for (let j = 0; j < 5; j++) {
    let a = point(h, -7.54 + j * 0.64, 3.685);
    ball(
      base,
      j % 2 ? "498b44" : "6bb641",
      a.x,
      0.374,
      a.z,
      0.591,
      0.467,
      0.476,
      8,
    );
  }
  trim(base);
  trim(top);
  trim(lock);
  trim(inside);
  return { base, top, side, paint, inside, lock };
}
export function ground(p) {
  const land = group(p);
  box(land, "79bd52", 0, -0.225, 0, 137, 0.411, 120);
  for (let j = 0; j < 2; j++) {
    const a = group(land);
    a.rotation.y = (j * Math.PI) / 2;
    box(a, "c9c5aa", 0, 0.001, 0, 138, 0.05, 8.6);
    box(a, "596878", 0, 0.016, 0, 138, 0.059, 6.876);
    for (let i = -18; i <= 18; i++)
      if (Math.abs(i) > 1)
        box(a, "f2dc9d", i * 3.213, 0.053, 0, 1.455, 0.017, 0.107);
    for (let s of duo) box(a, "ede0c4", 0, 0.041, 3.5 * s, 135, 0.102, 0.196);
  }
  tube(land, "596878", 0, 0.051, 0, 7.5, 0.043, 1, 42);
  tube(land, "d8c5a2", 0, 0.107, 0, 3.48, 0.151, 1, 32);
  tube(land, "69b641", 0, 0.191, 0, 3.27, 0.073, 1, 32);
  for (let n = 0; n < 18; n++)
    ball(
      land,
      n % 2 ? "44863f" : "5ba344",
      Math.sin(n * 0.349) * 2.853,
      0.376,
      Math.cos(n * 0.349) * 2.853,
      0.61,
      0.53,
      0.61,
      7,
    );
  let award = flamingo(land, 0, 0.276, 0, true);
  award.scale.setScalar(2.8);
  award.rotation.y = -0.84;
  tube(land, "56c8de", 0, 0.052, 37, 5.414, 0.119, 1, 34);
  ring(land, "dfc27c", 0, 0.099, 37, 5.414, 0.071).rotation.x = Math.PI / 2;
  for (let j of duo) {
    const a = group(land, 48 * j, 0, 0);
    a.rotation.y = -j * Math.PI * 0.5;
    box(a, j < 0 ? "de7144" : "469495", 0, 2.5, 0, 12, 5, 7);
    box(a, navy, 0, 5, 0, 12.41, 0.59, 7.6);
    for (let k = -4; k <= 4; k++)
      box(
        a,
        k % 2 === 0 ? "fdf3ce" : "ed5a42",
        k * 1.3,
        3.654,
        4.09,
        1.312,
        0.377,
        1.85,
      ).rotation.x = 0.173;
    for (let k of [-1, 0, 1])
      box(a, k ? "599fbe" : navy, k * 3.712, 1.627, 3.503, 3.376, 3.187, 0.069);
    for (let f of duo) {
      const x = j * 47,
        z = f * 19;
      box(land, j === 1 ? "ea9e66" : "74aba6", x, 2, z, 9, 4, 10);
      roof(land, x, 4, z, 10, 11, navy, 2, false);
      for (let d of [-1, 1])
        windowBox(land, x + 2.18 * d, 2, z - 5.08 * f, 1.7, -f);
      for (let k = 0; k < 7; k++)
        tree(
          land,
          j * (6 + k * 6.8),
          f * (45 + Math.sin(k * 23) * 1.74),
          1.34 + Math.cos(k) * 0.37,
          k % 3,
        );
      for (let k = 0; k < 5; k++)
        tree(land, j * 55, f * (8 + k * 7.8), 1.4, k % 3);
    }
  }
  for (let j of [-21, -8, 8, 21])
    for (let s of duo) {
      tube(land, navy, j, 2.35, s * 3.862, 0.079, 4.688);
      tube(land, navy, j, 0.397, s * 3.862, 0.162, 0.788);
      tube(land, "fff3b3", j, 4.845, s * 3.862, 0.289, 0.656, 1.193, 6);
      tube(land, navy, j, 5.304, s * 3.862, 0.524, 0.348, 0.04, 8);
    }
  trim(land);
  return lots.map((h) => yardHouse(p, h));
}

export function title(scene, p) {
  const g = group(scene);
  box(g, "8fca4f", 0, -0.149, 0, 130, 0.28, 104);
  for (let j = -11; j < 12; j++)
    box(g, j % 2 ? "83c743" : "94d354", j * 1.61, -0.029, -1, 1.613, 0.069, 34);
  for (let j = -8; j < 9; j++)
    box(g, "d9c69b", j * 2.19, 0.033, -4.2, 2.117, 0.064, 1.798, 0.065);
  let seed = 8;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 320; i++) {
    let x = rand() * 24 - 12,
      z = rand() * 9.84 - 3.2;
    if (z > 1.19 && rand() < 0.253)
      bloom(g, x, 0.05, z, 0.26 + rand() * 0.44, i % 2 ? whiteColor : "ff794d");
    else
      for (let j of duo)
        tube(
          g,
          i % 2 ? "78ad37" : "add844",
          x + 0.043 * j,
          0.128,
          z,
          0.053,
          0.192 + rand() * 0.147,
          0.05,
          4,
        ).rotation.z = j * 0.37;
  }
  for (let i = 0; i < 20; i++) {
    let x = i * 3.22 - 28;
    tree(g, x, -17 + rand() * 2, 1.12 + rand() * 0.62, i % 2);
    ball(g, "68ae93", x, -1, -27, 9, 7 + rand() * 5, 8, 10);
  }
  for (let j = 0; j < 15; j++) {
    const x = rand() * 44 - 19,
      z = -18 - rand() * 9;
    for (let k = -2; k < 3; k++)
      ball(
        g,
        "fff9e7",
        x + k * 1.17,
        9 + Math.sin(j * 3) * 3.1,
        z,
        2,
        1.7 - Math.abs(k) * 0.52,
        1.7,
        12,
      );
  }
  for (let j of [-1, 0, 1]) {
    const x = j * 14 + 1.6,
      z = -10 + Math.abs(j) * 1.4;
    let house = group(g, x, 0, z);
    box(
      house,
      ["ffbf5c", "51bdae", "ea9671"][j + 1],
      2.331,
      1.936,
      0,
      11.18,
      3.86,
      6.3,
    );
    roof(house, 2.331, 3.8, 0, 11.924, 7.452, "374964", 2.689);
    box(house, "af5736", 4.661, 5.22, 0.026, 0.717, 3.76, 0.779);
    box(house, "713a32", 4.661, 7.114, 0, 0.886, 0.289, 0.928);
    box(house, "ffb03e", 1.325, 1.417, 3.181, 1.86, 2.849, 0.167);
    for (let d of duo) {
      box(house, pale, 1.325 + d * 0.948, 1.414, 3.261, 0.176, 2.95, 0.21);
      windowBox(house, 1.541 + d * 3.411, 1.919, 3.185, 1.77);
    }
    box(house, navy, 1.325, 3.142, 3.59, 3.119, 0.205, 1.279);
    for (let k = -5; k <= 6; k++)
      ball(
        house,
        k % 2 ? "63a535" : "46863b",
        k * 0.896,
        0.654,
        3.838,
        0.855,
        0.815,
        0.77,
        9,
      );
  }
  for (let j of [-1, 1]) {
    tree(g, j * 8.5, -5.256, 1.46, 1);
    let fence = group(g, j * 8.4, 0, -2.956);
    for (let y of [0.42, 1.049]) box(fence, "e4c49c", 0, y, 0, 12, 0.157, 0.13);
    for (let n = -10; n <= 10; n++)
      box(fence, whiteColor, n * 0.576, 0.767, 0, 0.497, 1.543, 0.19, 0.12);
  }
  const mail = group(g, 5.994, 0, -1.283);
  box(mail, wood, 0, 1.155, 0, 0.205, 2.245, 0.195);
  box(mail, navy, 0, 2.031, 0, 1.068, 0.934, 1.29, 0.24);
  box(mail, "ed6647", -0.539, 2.47, 0, 0.098, 1.221, 0.133);
  box(mail, "f34432", -0.55, 3.01, 0.224, 0.074, 0.324, 0.433);
  for (let j = 0; j < 9; j++)
    bloom(
      g,
      5.28 + j * 0.27,
      0,
      -0.646,
      0.86 + rand() * 0.53,
      j % 2 ? "ff773f" : "faf4ad",
    );
  const f = flamingo(g, 5.182, 0.034, 1.43, true);
  f.scale.setScalar(1.55);
  f.rotation.y = -0.86;
  trim(g);
  const actor = dad(scene, p);
  const rig = group(scene, 2.295, 0.09, 0.32);
  rig.rotation.y = -0.69;
  rig.scale.setScalar(1.37);
  const ride = prop("mower");
  rig.add(ride);
  ride.scale.setScalar(1.22);
  const pivot = group(rig, 0, 0.059, -0.408);
  pivot.add(actor.root);
  const rival = dad(scene, { shirt: 1, hat: 3, skin: 1, hair: 2 }),
    grill = prop("grill");
  rival.root.position.set(-0.79, 0.061, -3.85);
  rival.root.rotation.y = 1.44;
  scene.add(grill);
  grill.position.set(0.107, 0.621, -3.816);
  grill.rotation.y = 1.4;
  return (t, cam, w, h) => {
    const mobile = w / h < 0.95,
      aspect = w / h;
    const z = mobile ? 14.1 : Math.max(9.66, 12.25 / aspect);
    const look = mobile ? 2.43 : 2.42 - aspect * 1.695;
    cam.fov = mobile ? 44 : 39;
    cam.position.set(look + 0.24 * Math.sin(t * 0.23), mobile ? 3.91 : 3.16, z);
    cam.lookAt(look, mobile ? 2.35 : 2.026, 0);
    cam.updateProjectionMatrix();
    actor.animate(t, false, false, true, false, false, false);
    actor.head.rotation.y = 0.44 + 0.184 * Math.sin(t * 0.89);
    actor.body.rotation.z = 0.046 * Math.sin(t * 2);
    rival.animate(t, true, true);
    rival.root.position.x = -0.846 + Math.sin(t * 0.67) * 0.56;
    grill.position.x = rival.root.position.x + 0.846;
    f.rotation.y = -0.85 + 0.11 * Math.sin(t);
  };
}
const whiteColor = "fffced";
