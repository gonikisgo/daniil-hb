import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bake the coloured primitives of each rigid part into a single draw call.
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
  ) {
    this.add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z, rz);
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

export function rider() {
  const p = new Part(),
    root = new T.Group(),
    body = new T.Group();
  const coat = 0x4334bf,
    blue = 0x302483,
    black = 0x171929,
    strap = 0x303345;
  p.box(0xff7705, 0, 0.065, 0, 1.66, 0.08, 0.42);
  p.box(0x291e34, 0, 0.019, 0, 1.66, 0.019, 0.42);
  for (const side of [-1, 1]) {
    p.box(0xff8505, 0.896 * side, 0.093, 0, 0.19, 0.076, 0.415, side * 0.33);
    p.ball(0xff8505, side * 0.96, 0.123, 0, 0.095, 0.037, 0.204, side * 0.3);
    p.box(black, 0.31 * side, 0.16, 0, 0.23, 0.145, 0.43);
    p.box(strap, 0.31 * side, 0.216, 0.054, 0.25, 0.081, 0.083);
  }
  const board = p.mesh();
  root.add(board);
  for (const side of [-1, 1]) {
    p.ball(black, 0.32 * side, 0.405, 0.055, 0.15, 0.285, 0.168, -side * 0.09);
    p.ball(0x20202f, 0.21 * side, 0.71, 0.044, 0.18, 0.295, 0.185, side * 0.55);
    p.ball(black, 0.31 * side, 0.585, 0.105, 0.17, 0.145, 0.15);
  }
  p.ball(black, 0, 0.858, 0, 0.338, 0.2, 0.199);
  root.add(p.mesh());
  root.add(body);
  body.position.y = 0.87;
  p.ball(coat, 0, 0.348, 0, 0.382, 0.51, 0.26);
  p.ball(blue, 0, 0.061, 0, 0.386, 0.134, 0.265);
  p.box(0x242148, 0, 0.375, 0.254, 0.024, 0.625, 0.018);
  p.ball(blue, 0, 0.725, -0.07, 0.407, 0.184, 0.302);
  p.ball(black, 0, 0.777, 0.046, 0.2, 0.23, 0.2);
  for (const side of [-1, 1])
    p.box(black, 0.228 * side, 0.49, 0.185, 0.071, 0.525, 0.064, -side * 0.108);
  p.ball(black, 0, 0.383, -0.29, 0.306, 0.436, 0.165);
  p.ball(strap, 0, 0.32, -0.372, 0.27, 0.325, 0.108);
  p.box(black, 0, 0.314, -0.473, 0.399, 0.053, 0.019);
  p.box(0xcd3430, 0.204, 0.45, -0.443, 0.019, 0.093, 0.028);
  body.add(p.mesh());
  p.ball(black, 0, 0.052, 0, 0.26, 0.309, 0.255);
  p.ball(0x22273b, 0, 0.213, 0, 0.305, 0.251, 0.305);
  p.ball(0x141829, 0, 0.27, 0, 0.302, 0.216, 0.302);
  p.tube(0xffeff2, 0, 0.137, 0, 0.31, 0.309, 0.079, 0, 0, 18);
  p.ball(black, 0, 0.084, 0.219, 0.306, 0.165, 0.14);
  p.ball(0xf6b02f, 0, 0.092, 0.243, 0.281, 0.134, 0.137);
  p.ball(0x985e13, 0, 0.126, 0.268, 0.258, 0.081, 0.104);
  p.box(0xffdf83, -0.098, 0.137, 0.36, 0.15, 0.021, 0.015, 0.1);
  p.ball(black, 0, -0.013, 0.32, 0.052, 0.045, 0.045);
  const head = p.mesh();
  body.add(head);
  head.position.y = 1.006;
  const arms = [-1, 1].map((side) => {
    p.ball(coat, 0, -0.228, 0, 0.163, 0.308, 0.166);
    p.ball(coat, 0, -0.477, 0.059, 0.154, 0.242, 0.16);
    p.ball(black, 0, -0.706, 0.096, 0.124, 0.184, 0.127);
    p.ball(black, -side * 0.101, -0.66, 0.157, 0.065, 0.09, 0.07);
    const arm = p.mesh();
    arm.position.set(0.338 * side, 0.626, 0);
    body.add(arm);
    return arm;
  });
  return {
    root,
    board,
    pose(turn: number, time: number, front: number, air: number) {
      const sway = Math.sin(time * 2.9) * 0.035;
      root.rotation.y = -0.32 + (1 - front) * 2.59 - turn * 0.38;
      root.rotation.z = turn * 0.11;
      body.rotation.z = turn * 0.24 + sway;
      body.rotation.x = 0.14 + 0.14 * Math.abs(turn) + air * 0.22;
      body.rotation.y = 0.32 * (1 - front);
      head.rotation.y = 0.44 * (1 - front) - turn * 0.4;
      head.rotation.x = -0.14 + sway;
      arms[0].rotation.z = -0.49 - (1 - front) * 0.6 - turn * 0.28 - air * 0.3;
      arms[1].rotation.z =
        0.76 + front * 1.62 + turn * 0.28 + air * 0.48 + sway * 3;
      arms[0].rotation.x = -0.35;
      arms[1].rotation.x = -0.24;
    },
  };
}

export function prop(kind: string) {
  const p = new Part();
  if (kind === "beer") {
    p.tube(0xe7840e, 0, 0.39, 0, 0.268, 0.23, 0.69);
    p.tube(0xffde81, 0, 0.1, 0, 0.25, 0.255, 0.1);
    p.box(0xffc448, -0.09, 0.39, 0.234, 0.051, 0.45, 0.04);
    p.box(0xffedb6, 0.365, 0.39, 0, 0.075, 0.41, 0.095);
    for (const h of [0.21, 0.57])
      p.box(0xffedb6, 0.29, h, 0, 0.204, 0.072, 0.1);
    for (let i = 0; i < 5; i++)
      p.ball(
        0xfffce6,
        0.183 * Math.sin(i * 1.26),
        0.74,
        0.178 * Math.cos(i * 1.26),
        0.15,
        0.13,
        0.15,
      );
    p.ball(0xffffff, 0, 0.805, 0, 0.19, 0.146, 0.19);
  } else if (kind === "shot") {
    p.tube(0xc1f7ff, 0, 0.24, 0, 0.235, 0.174, 0.47);
    p.tube(0xf23a6d, 0, 0.322, 0, 0.238, 0.197, 0.311);
  } else if (kind === "pickle") {
    p.ball(0x449423, 0, 0.46, 0, 0.182, 0.49, 0.185, -0.37);
    for (let i = 0; i < 5; i++)
      p.ball(
        0xc6f542,
        (i - 2) * 0.049,
        0.21 + 0.12 * i,
        0.16,
        0.042,
        0.042,
        0.042,
      );
  } else if (kind === "rock") {
    p.ball(0x465573, 0, 0.33, 0, 0.84, 0.71, 0.76);
    p.ball(0xf6fdff, 0, 0.765, 0, 0.74, 0.38, 0.68);
  } else if (kind === "tree") {
    p.tube(0x5c4234, 0, 0.65, 0, 0.135, 0.19, 1.3);
    for (let j = 0; j < 3; j++) {
      const r = 1.17 - 0.24 * j;
      p.tube(0x124b50, 0, 1.55 + j * 0.77, 0, 0, r, 1.9, 0, 0, 7);
      p.tube(0xe8f7ff, 0, 1.79 + j * 0.77, 0, 0, r * 0.91, 1.74, 0, 0, 7);
    }
  } else if (kind === "hut") {
    p.box(0x904125, 0, 1.55, 0, 5, 3.1, 4);
    for (let i = 0; i < 8; i++)
      p.box(0x8c4128, 0, 3.13 + i * 0.155, 0, 4.55 - i * 0.56, 0.16, 4);
    p.box(0xffcf70, 0, 3.55, 2.01, 0.57, 0.53, 0.06);
    for (const side of [-1, 1]) {
      p.box(0x592c31, side * 1.41, 3.65, 0, 3.29, 0.25, 5, -side * 0.51);
      p.box(0xf6fdff, side * 1.41, 3.86, 0, 3.29, 0.23, 5, -side * 0.51);
      for (const z of [-1, 1])
        p.box(0xffb837, side * 2.51, 1.61, z, 0.04, 1, 1);
      p.box(0xffb837, side * 1.56, 1.6, 2.01, 0.92, 0.89, 0.06);
    }
    for (let i = -5; i <= 5; i++) {
      const h = 2.57 + i * i * 0.018;
      p.box(0x422031, i * 0.46, h, 2.08, 0.48, 0.045, 0.045);
      p.box(
        [0xff5934, 0xffee71, 0x52faff][(i + 6) % 3],
        i * 0.46,
        h - 0.09,
        2.09,
        0.135,
        0.18,
        0.135,
      );
    }
    for (const side of [-1, 1]) {
      p.box(0x522e28, side * 1.56, 1.6, 2.06, 0.08, 0.91, 0.05);
      p.box(0x522e28, side * 1.56, 1.6, 2.06, 0.97, 0.08, 0.05);
      p.box(0xffffff, side * 1.56, 1.13, 2.08, 1.17, 0.1, 0.23);
    }
    p.box(0x452a29, 0, 1.02, 2.01, 1, 2, 0.07);
    p.box(0x753431, -1.62, 4, 0, 0.6, 2, 0.6);
  } else if (kind === "courier") {
    for (const side of [-1, 1]) {
      p.tube(0x152939, side * 0.76, 0.39, 0, 0.38, 0.38, 0.14, 0, Math.PI / 2);
      p.tube(0xd0e3de, side * 0.76, 0.39, 0, 0.26, 0.26, 0.15, 0, Math.PI / 2);
    }
    p.box(0xe8b709, 0, 0.63, 0, 1.49, 0.114, 0.13);
    p.box(0x19314b, 0.65, 0.937, 0, 0.1, 1.08, 0.1);
    p.ball(0xffb90e, 0, 1.42, 0, 0.257, 0.47, 0.262, -0.32);
    p.box(0xffd600, -0.413, 1.52, 0, 0.57, 0.721, 0.61);
    p.ball(0x282938, 0.22, 1.961, 0, 0.212, 0.233, 0.21);
    p.ball(0xffc500, 0.23, 2.06, 0, 0.24, 0.17, 0.249);
    p.box(0x191913, 0.36, 1.5, 0, 0.69, 0.14, 0.12);
    p.box(0x192133, 0.08, 0.86, 0, 0.25, 0.62, 0.22);
  }
  return p.mesh();
}
