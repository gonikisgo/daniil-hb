import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Same baking trick as the slope game: coloured primitives merge into one
// mesh per rigid part.
export class Part {
  private shapes: T.BufferGeometry[] = [];
  private add(
    source: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    rz = 0,
    rx = 0,
  ) {
    const g = source.index ? source.toNonIndexed() : source;
    g.deleteAttribute("uv");
    g.rotateX(rx);
    g.rotateZ(rz);
    g.translate(x, y, z);
    g.computeVertexNormals();
    const tint = new T.Color(color);
    const values = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) tint.toArray(values, i);
    g.setAttribute("color", new T.BufferAttribute(values, 3));
    this.shapes.push(g);
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rz, rx);
  }
  ball(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
  ) {
    this.add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z, rz, rx);
  }
  tube(
    c: number,
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    rz = 0,
    rx = 0,
    n = 10,
  ) {
    this.add(new T.CylinderGeometry(top, bottom, h, n), c, x, y, z, rz, rx);
  }
  // A limb (cylinder) between any two points in 3D space.
  limb(
    c: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
  ) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    this.add(
      new T.CylinderGeometry(r, r, len, 8),
      c,
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      Math.atan2(-dx, dy),
      Math.asin(T.MathUtils.clamp(dz / len, -1, 1)),
    );
  }
  mesh() {
    const g = mergeGeometries(this.shapes);
    for (const part of this.shapes) part.dispose();
    this.shapes = [];
    return new T.Mesh(
      g,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
    );
  }
}

export const SKIN = 0xe8b48a;

export function lifter() {
  const p = new Part(),
    steel = 0x323d43,
    trim = 0x97a4a8;
  p.box(0x161b1f, 0, 0.61, -0.48, 0.55, 0.13, 1.88);
  p.box(0xa32a1d, 0, 0.65, -0.48, 0.57, 0.025, 1.89);
  p.box(0x2a292c, 0, 0.685, -0.48, 0.57, 0.055, 1.87);
  p.box(steel, 0, 0.45, -0.5, 0.14, 0.15, 1.65);
  for (const z of [-1.12, 0.26]) {
    p.box(steel, 0, 0.24, z, 0.15, 0.46, 0.15);
    p.box(steel, 0, 0.06, z, 1.12, 0.1, 0.16);
    for (const s of [-1, 1])
      p.box(0x101419, s * 0.54, 0.055, z, 0.13, 0.11, 0.19);
  }
  for (const s of [-1, 1]) {
    const x = 0.66 * s;
    p.box(steel, x, 0.8, -1.03, 0.095, 1.6, 0.105);
    p.box(steel, x, 0.06, -0.87, 0.14, 0.12, 0.98);
    p.box(trim, x, 1.45, -1, 0.1, 0.25, 0.115);
    p.box(steel, x, 1.405, -0.842, 0.1, 0.08, 0.33);
    p.box(0xffb514, x, 1.41, -0.68, 0.105, 0.12, 0.045);
    for (let i = 0; i < 8; i++)
      p.box(0x0e1619, x, 0.55 + i * 0.1, -0.971, 0.04, 0.04, 0.01);
  }
  const b = new Part(),
    skin = SKIN,
    red = 0xc22920,
    black = 0x18202a,
    hair = 0x37221c;
  b.ball(black, 0, 0.858, 0.22, 0.295, 0.168, 0.34);
  b.ball(red, 0, 0.87, -0.33, 0.25, 0.17, 0.57);
  b.ball(red, 0, 0.91, -0.69, 0.325, 0.19, 0.32);
  b.tube(skin, 0, 0.9, -0.965, 0.11, 0.11, 0.26, 0, Math.PI / 2);
  b.ball(skin, 0, 0.91, -1.16, 0.183, 0.188, 0.23);
  b.ball(hair, 0, 0.897, -1.29, 0.194, 0.193, 0.165);
  for (let i = -2; i <= 2; i++)
    b.ball(
      hair,
      i * 0.065,
      1.048 - Math.abs(i) * 0.025,
      -1.295,
      0.07,
      0.07,
      0.085,
    );
  b.ball(0xe49d73, 0, 1.095, -1.134, 0.034, 0.045, 0.04);
  b.ball(hair, 0, 1.078, -1.071, 0.058, 0.013, 0.012);
  b.box(0xf6ce6b, 0, 1.104, -1.246, 0.31, 0.022, 0.052);
  for (const s of [-1, 1]) {
    b.ball(skin, s * 0.175, 0.93, -1.16, 0.042, 0.04, 0.054);
    b.ball(hair, s * 0.168, 0.97, -1.235, 0.03, 0.095, 0.075);
    b.ball(hair, s * 0.072, 1.088, -1.193, 0.045, 0.013, 0.013);
    b.ball(0x281816, s * 0.07, 1.087, -1.16, 0.028, 0.012, 0.013);
    b.ball(skin, s * 0.277, 0.934, -0.782, 0.115, 0.126, 0.136);
    b.ball(red, s * 0.2, 0.992, -0.745, 0.106, 0.104, 0.212);
    b.box(0xf3daaa, s * 0.244, 0.924, -0.33, 0.022, 0.068, 0.59);
    b.limb(black, s * 0.15, 0.858, 0.2, s * 0.35, 0.87, 0.57, 0.144);
    b.ball(black, s * 0.35, 0.87, 0.57, 0.145, 0.145, 0.145);
    b.limb(skin, s * 0.35, 0.87, 0.57, s * 0.416, 0.777, 0.78, 0.126);
    b.ball(skin, s * 0.416, 0.777, 0.78, 0.127, 0.13, 0.128);
    b.limb(skin, s * 0.416, 0.777, 0.78, s * 0.46, 0.15, 0.73, 0.082);
    b.ball(skin, s * 0.44, 0.53, 0.748, 0.106, 0.18, 0.101);
    b.limb(0xf1edd8, s * 0.46, 0.14, 0.73, s * 0.45, 0.38, 0.741, 0.103);
    b.tube(red, s * 0.45, 0.336, 0.741, 0.11, 0.11, 0.03);
    b.ball(0xeae5d8, s * 0.46, 0.119, 0.82, 0.122, 0.105, 0.226);
    b.box(0x202327, s * 0.46, 0.046, 0.83, 0.236, 0.065, 0.435);
    b.box(red, s * 0.46, 0.125, 0.819, 0.248, 0.041, 0.087);
  }
  return { bench: p.mesh(), torso: b.mesh() };
}

// Real powerlifting bumper plates: green 10, yellow 15, blue 20, red 25 kg.
// The stacks add up for real: bar 20 + two sides = 20/40/60/80/100.
const PLATE_SPEC = [
  { color: 0xb3282d, t: 0.1, r: 0.225 },
  { color: 0x1c4f9c, t: 0.08, r: 0.2 },
  { color: 0xf5c518, t: 0.06, r: 0.17 },
  { color: 0x2f9e44, t: 0.08, r: 0.15 },
];
const STACKS: number[][] = [[], [3], [1], [1, 3], [0, 2]];

export function barbell() {
  const group = new T.Group();
  const bar = new T.Mesh(
    new T.CylinderGeometry(0.028, 0.028, 2.23, 24),
    new T.MeshStandardMaterial({
      color: 0xc9ccd4,
      roughness: 0.4,
      metalness: 0.6,
    }),
  );
  bar.rotation.z = Math.PI / 2;
  group.add(bar);
  const plates = [-1, 1].flatMap((side) =>
    PLATE_SPEC.map((spec, i) => {
      const plate = new T.Mesh(
        new T.CylinderGeometry(spec.r, spec.r, spec.t, 20),
        new T.MeshStandardMaterial({ color: spec.color, roughness: 0.6 }),
      );
      plate.rotation.z = Math.PI / 2;
      const rings = new Part();
      for (const s of [-1, 1]) {
        rings.tube(0xbab9af, 0, s * spec.t * 0.5, 0, 0.065, 0.065, 0.012);
        rings.tube(
          0x202429,
          0,
          s * (spec.t * 0.5 + 0.009),
          0,
          0.036,
          0.036,
          0.009,
        );
        for (let j = 0; j < 20; j++) {
          const a = (j * Math.PI) / 10;
          rings.box(
            0xede2c6,
            Math.cos(a) * spec.r * 0.86,
            s * spec.t * 0.5,
            Math.sin(a) * spec.r * 0.86,
            0.011,
            0.006,
            0.011,
          );
        }
      }
      plate.add(rings.mesh());
      plate.name = "plate";
      plate.visible = false;
      group.add(plate);
      return { plate, side, i };
    }),
  );
  for (const side of [-1, 1]) {
    const collar = new T.Mesh(
      new T.CylinderGeometry(0.052, 0.052, 0.06, 20),
      new T.MeshStandardMaterial({ color: 0x8b8e99, metalness: 0.5 }),
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = side * 0.74;
    group.add(collar);
  }
  return {
    group,
    setWeight(weight: number) {
      const stack = STACKS[weight] ?? [];
      const taken = plates.map(() => false);
      for (const side of [-1, 1]) {
        let x = 0.78;
        for (const i of stack) {
          const k = plates.findIndex(
            (p, j) => !taken[j] && p.side === side && p.i === i,
          );
          taken[k] = true;
          plates[k].plate.visible = true;
          plates[k].plate.position.x = side * (x + PLATE_SPEC[i].t / 2);
          x += PLATE_SPEC[i].t;
        }
      }
      plates.forEach((p, k) => {
        if (!taken[k]) p.plate.visible = false;
      });
    },
  };
}

// The arms are posed every frame: shoulder → elbow → hand, two cylinders
// each, oriented between their joints.
export function arms() {
  const skin = new T.MeshStandardMaterial({ color: SKIN, roughness: 0.7 });
  const up = new T.Vector3(0, 1, 0);
  const segments = [-1, 1].map(() => ({
    elbow: new T.Mesh(new T.SphereGeometry(0.081, 12, 10), skin),
    upper: new T.Mesh(new T.CylinderGeometry(0.079, 0.096, 1, 14), skin),
    fore: new T.Mesh(new T.CylinderGeometry(0.057, 0.081, 1, 14), skin),
    // The hand is a grip sleeve laid across the bar axis, so it always reads
    // as closed around the bar no matter the camera angle.
    hand: new T.Mesh(new T.CylinderGeometry(0.056, 0.056, 0.19, 10), skin),
  }));
  for (const set of segments) set.hand.rotation.z = Math.PI / 2;
  function place(
    mesh: T.Mesh,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ) {
    mesh.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    const dir = new T.Vector3(bx - ax, by - ay, bz - az);
    const len = dir.length();
    mesh.scale.set(1, Math.max(0.001, len), 1);
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  return {
    meshes: segments.flatMap((set) => [
      set.upper,
      set.fore,
      set.hand,
      set.elbow,
    ]),
    pose(
      progress: number,
      barY: number,
      jitter: number,
      lift: number,
      barZ: number,
    ) {
      segments.forEach((set, i) => {
        const side = i ? 1 : -1;
        const sx = side * 0.24,
          sy = 0.94,
          sz = -0.85;
        // At lift 0 the arms rest at the sides while the bar sits on the hooks.
        const rx = side * 0.3,
          ry = 0.82,
          rz = -0.35;
        const rex = side * 0.32,
          rey = 0.78,
          rez = -0.62;
        const hx = rx + (side * 0.32 - rx) * lift,
          hy = ry + (barY - ry) * lift,
          hz = rz + (barZ - rz) * lift;
        const ex =
          rex + (side * (0.566 - 0.22 * progress) + jitter * side - rex) * lift;
        const ey = rey + (0.846 + 0.48 * progress - rey) * lift;
        const ez = rez + (-0.48 - 0.21 * progress - rez) * lift;
        place(set.upper, sx, sy, sz, ex, ey, ez);
        place(set.fore, ex, ey, ez, hx, hy, hz);
        set.elbow.position.set(ex, ey, ez);
        set.hand.position.set(hx, hy, hz);
      });
    },
  };
}

// A pilsner-style bottle: glossy green glass, gold crown cap, cream neck and
// main labels with a red seal, so it reads as the real thing at a glance.
export function bottle() {
  const group = new T.Group();
  const glass = new T.MeshStandardMaterial({
    color: 0x2f6b33,
    roughness: 0.16,
  });
  const paper = new T.MeshStandardMaterial({
    color: 0xf2ead6,
    roughness: 0.72,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xd9b53a,
    roughness: 0.35,
    metalness: 0.45,
  });
  const red = new T.MeshStandardMaterial({ color: 0xb3282d, roughness: 0.5 });
  const green = new T.MeshStandardMaterial({ color: 0x1d5c3a, roughness: 0.7 });
  const add = (mesh: T.Mesh, y: number) => {
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  };
  // Beer proportions: a squat 0.5-litre body, short neck, no wine-bottle taper.
  add(new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.34, 16), glass), 0.2);
  add(new T.Mesh(new T.CylinderGeometry(0.038, 0.095, 0.1, 16), glass), 0.42);
  add(new T.Mesh(new T.CylinderGeometry(0.037, 0.037, 0.09, 12), glass), 0.515);
  add(new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 0.035, 12), gold), 0.575);
  add(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.08, 12), gold), 0.52);
  add(new T.Mesh(new T.CylinderGeometry(0.098, 0.098, 0.18, 16), paper), 0.22);
  add(new T.Mesh(new T.CylinderGeometry(0.097, 0.097, 0.05, 16), green), 0.075);
  for (const side of [-1, 1]) {
    const seal = new T.Mesh(
      new T.CylinderGeometry(0.028, 0.028, 0.012, 12),
      red,
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 0.26, side * 0.098);
    group.add(seal);
  }
  return group;
}

export function gymRoom() {
  const p = new Part();
  for (let i = 0; i < 3; i++) {
    const y = 3.38 + i * 0.15;
    p.tube(0x525753, -3.22, y, -0.6, 0.061, 0.061, 9, 0, Math.PI / 2);
    for (let z = -4; z < 4; z += 1.2)
      p.tube(0x222326, -3.22, y, z, 0.082, 0.082, 0.07, 0, Math.PI / 2);
  }
  for (let z = -3.9; z < 3.6; z += 2.1) {
    p.box(0x393e3d, -3.38, 1.9, z, 0.24, 3.8, 0.18);
    p.box(0xe0a230, -3.25, 0.84, z, 0.04, 0.3, 0.19);
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.2 + i * 0.34;
    for (const y of [0.42, 0.89]) {
      p.tube(0x7d8482, -2.98, y, z, 0.035, 0.035, 0.48, Math.PI / 2);
      for (const s of [-1, 1])
        p.tube(
          0x202328,
          -2.98 + s * 0.167,
          y,
          z,
          0.118,
          0.118,
          0.148,
          Math.PI / 2,
          0,
          8,
        );
    }
  }
  for (const y of [0.28, 0.75]) p.box(0x23252a, -3, y, 1.21, 0.56, 0.056, 2.52);
  for (const z of [0.21, 2.24]) p.box(0x444746, -3, 0.41, z, 0.13, 0.82, 0.14);
  for (let i = 0; i < 4; i++)
    p.tube(
      i === 2 ? 0xa73121 : 0x181a1b,
      -1.35,
      0.055 + i * 0.09,
      1,
      0.28,
      0.28,
      0.085,
    );
  // plate tree on the left
  p.tube(0x55555f, -2.6, 1.05, -0.12, 0.05, 0.05, 2.1);
  p.box(0x55555f, -2.6, 0.03, -0.12, 0.7, 0.06, 0.7);
  const treeColors = [0xb3282d, 0x1c4f9c, 0xf5c518, 0x2f9e44];
  for (let i = 0; i < 4; i++)
    p.tube(
      treeColors[i],
      -2.6,
      0.5 + i * 0.5,
      -0.12,
      0.26 - i * 0.025,
      0.26 - i * 0.025,
      0.09,
      Math.PI / 2,
      0,
      16,
    );
  // spare rack with a loaded bar on the right
  for (const side of [-1, 1])
    p.box(0x8a8f98, 2.5 + side * 0.5, 0.7, -2.6, 0.09, 1.4, 0.09);
  p.tube(0xc9ccd4, 2.5, 1.32, -2.6, 0.03, 0.03, 1.3, Math.PI / 2, 0, 8);
  for (const side of [-1, 1])
    p.tube(
      0x4f9e5f,
      2.5 + side * 0.42,
      1.32,
      -2.6,
      0.24,
      0.24,
      0.09,
      Math.PI / 2,
      0,
      16,
    );
  return p.mesh();
}
