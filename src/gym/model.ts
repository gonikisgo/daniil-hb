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

// Jim on his bench, seen from a diagonal camera at his feet. The body is
// static; the arms are posed live against the moving bar.
export function lifter() {
  const p = new Part();
  const tank = 0x3f83c0,
    skin = SKIN,
    hair = 0x5e4028,
    band = 0xd34e3a,
    shorts = 0x5a5f6a;
  p.box(0x4a3b3f, 0, 0.61, -0.5, 0.6, 0.14, 1.6);
  p.box(0x5a4a4e, 0, 0.685, -0.5, 0.56, 0.02, 1.56);
  p.box(0x8a8f98, 0, 0.27, -1.2, 0.12, 0.54, 0.5);
  p.box(0x8a8f98, 0, 0.27, 0.15, 0.12, 0.54, 0.5);
  for (const side of [-1, 1]) {
    // Only the head-side uprights carry the bar; foot-side posts would be
    // redundant supports nothing ever rests on.
    p.box(0x8a8f98, side * 0.8, 0.75, -0.95, 0.09, 1.5, 0.09);
    p.box(0xb9bdc6, side * 0.8, 1.42, -0.75, 0.07, 0.06, 0.55);
  }
  const bench = p.mesh();
  const body = new Part();
  body.ball(skin, 0, 0.92, -1.22, 0.17, 0.17, 0.17);
  body.ball(hair, 0, 0.96, -1.28, 0.175, 0.12, 0.16);
  body.ball(hair, 0, 0.76, -1.34, 0.24, 0.13, 0.32);
  body.ball(hair, -0.15, 0.82, -1.26, 0.07, 0.1, 0.2);
  body.ball(hair, 0.15, 0.82, -1.26, 0.07, 0.1, 0.2);
  body.box(band, 0, 1.05, -1.16, 0.34, 0.06, 0.1);
  body.box(skin, 0, 0.92, -1.03, 0.16, 0.14, 0.16);
  body.box(tank, 0, 0.86, -0.575, 0.42, 0.24, 0.85);
  body.box(0x5b9bd0, 0, 0.89, -0.62, 0.3, 0.2, 0.5);
  body.box(shorts, 0, 0.86, 0.15, 0.42, 0.24, 0.7);
  for (const side of [-1, 1]) {
    // Hips sit past the pad's foot edge and the legs flank the bench in a
    // wide stance, so nothing sinks into the bench volume.
    body.limb(skin, side * 0.13, 0.86, 0.45, side * 0.3, 0.5, 0.8, 0.09);
    body.limb(skin, side * 0.3, 0.5, 0.8, side * 0.32, 0.12, 0.98, 0.075);
    body.box(0xd9d9e3, side * 0.32, 0.06, 1.08, 0.15, 0.1, 0.28);
    body.ball(tank, side * 0.24, 0.94, -0.85, 0.1, 0.1, 0.1);
  }
  const torso = body.mesh();
  return { bench, torso };
}

// Real powerlifting bumper plates: green 10, yellow 15, blue 20, red 25 kg.
// The stacks add up for real: bar 20 + two sides = 20/40/60/80/100.
const PLATE_SPEC = [
  { color: 0xb3282d, t: 0.1, r: 0.225 },
  { color: 0x1c4f9c, t: 0.08, r: 0.2 },
  { color: 0xf5c518, t: 0.06, r: 0.17 },
  { color: 0x2f9e44, t: 0.08, r: 0.15 },
];
const STACKS: number[][] = [[], [3], [3, 3], [1, 3], [0, 2]];

export function barbell() {
  const group = new T.Group();
  const bar = new T.Mesh(
    new T.CylinderGeometry(0.032, 0.032, 2.1, 10),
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
      plate.visible = false;
      group.add(plate);
      return { plate, side, i };
    }),
  );
  for (const side of [-1, 1]) {
    const collar = new T.Mesh(
      new T.CylinderGeometry(0.06, 0.06, 0.14, 10),
      new T.MeshStandardMaterial({ color: 0x8b8e99, metalness: 0.5 }),
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = side * 0.48;
    group.add(collar);
  }
  return {
    group,
    setWeight(weight: number) {
      const stack = STACKS[weight] ?? [];
      const taken = plates.map(() => false);
      for (const side of [-1, 1]) {
        let x = 0.56;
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
    upper: new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 1, 8), skin),
    fore: new T.Mesh(new T.CylinderGeometry(0.058, 0.058, 1, 8), skin),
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
    meshes: segments.flatMap((set) => [set.upper, set.fore, set.hand]),
    pose(progress: number, barY: number, jitter: number, lift: number) {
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
          hz = rz + (-0.6 - rz) * lift;
        const ex =
          rex + (side * (0.5 - 0.17 * progress) + jitter * side - rex) * lift;
        const ey = rey + (1.05 + 0.35 * progress - rey) * lift;
        const ez = rez + (-0.75 + 0.12 * progress - rez) * lift;
        place(set.upper, sx, sy, sz, ex, ey, ez);
        place(set.fore, ex, ey, ez, hx, hy, hz);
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
  p.box(0x2f2f36, 0, -0.05, 0, 44, 0.1, 44);
  p.box(0xc08552, 0, 3.5, -4.6, 44, 7.2, 0.2);
  p.box(0xa9713f, 0, 0.09, -4.48, 44, 0.18, 0.06);
  // The room also closes behind the camera, or wide left rays escape it.
  p.box(0xc08552, 0, 3.5, 8, 44, 7.2, 0.2);
  // plate tree on the left
  p.tube(0x55555f, -2.6, 1.05, -0.6, 0.05, 0.05, 2.1);
  p.box(0x55555f, -2.6, 0.03, -0.6, 0.7, 0.06, 0.7);
  const treeColors = [0xb3282d, 0x1c4f9c, 0xf5c518, 0x2f9e44];
  for (let i = 0; i < 4; i++)
    p.tube(
      treeColors[i],
      -2.6,
      0.5 + i * 0.5,
      -0.6,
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
