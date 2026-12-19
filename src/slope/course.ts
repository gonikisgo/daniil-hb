import * as T from "three";
import { Part, prop } from "./model";

// Work in the rider's local frame so the hit line stays at z = 0 on bends.
export function bend(d: number, z: number) {
  return (
    7 *
    (Math.sin((d - z) / 31) - Math.sin(d / 31) + (z / 31) * Math.cos(d / 31))
  );
}
export function height(d: number, z: number) {
  return 0.065 * z + 0.78 * (Math.sin((d - z) / 18) - Math.sin(d / 18));
}

function piste() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const c = canvas.getContext("2d");
  if (!c) throw Error("Canvas unavailable");
  c.fillStyle = "#f5faff";
  c.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 512; i += 5) {
    c.fillStyle = "#96afcf21";
    c.fillRect(i, 0, 1, 1024);
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 2 ? "#a8c4eb38" : "#ffffffaa";
    c.fillRect(
      Math.random() * 512,
      Math.random() * 1024,
      1 + Math.random() * 2,
      Math.random() * 19,
    );
  }
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    for (let j = 0; j <= 1024; j += 4)
      c.lineTo(56 + i * 81 + 44 * Math.sin((j * Math.PI) / 512 + i * 2), j);
    c.strokeStyle = "#b4cbe675";
    c.lineWidth = 3;
    c.stroke();
    c.translate(3, 0);
    c.strokeStyle = "white";
    c.stroke();
    c.translate(-3, 0);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function course(scene: T.Scene) {
  const columns = [
    -65, -23, -15, -10, -7, -5.4, -5, -4.8, -4.6, -4, 0, 4, 4.6, 4.8, 5, 5.4, 7,
    10, 15, 23, 65,
  ];
  const ground = new T.PlaneGeometry(1, 1, columns.length - 1, 58);
  const { position, uv } = ground.attributes;
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  ground.setAttribute("color", colors);
  for (let i = 0; i < position.count; i++) {
    const a = Math.abs(columns[i % columns.length]);
    const tint = new T.Color(
      a === 4.8
        ? 0x87bfdf
        : a >= 7
          ? i % 3
            ? 0xc1dbf8
            : 0xe9f8ff
          : a >= 4.6
            ? 0xffffff
            : 0xe0f0ff,
    );
    tint.toArray(colors.array, i * 3);
    uv.setXY(
      i,
      columns[i % columns.length] / 10,
      Math.floor(i / columns.length) / 10,
    );
  }
  const map = piste();
  const floor = new T.Mesh(
    ground,
    new T.MeshBasicMaterial({ map, vertexColors: true, side: T.BackSide }),
  );
  floor.frustumCulled = false;
  scene.add(floor);
  const dummy = new T.Object3D();
  function batch(model: T.Mesh, count: number) {
    const mesh = new T.InstancedMesh(model.geometry, model.material, count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const p = new Part();
  p.tube(0x244562, 0, 0.68, 0, 0.036, 0.048, 1.36);
  p.box(0xff5115, 0, 1.18, 0, 0.16, 0.51, 0.15);
  p.box(0xffffff, 0, 1.2, 0, 0.17, 0.13, 0.16);
  const poles = batch(p.mesh(), 40);
  const trees = batch(prop("tree"), 155),
    houses = batch(prop("hut"), 24);
  const shade = batch(
    new T.Mesh(
      new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0x5173a1,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    ),
    170,
  );
  const smoke = batch(
    new T.Mesh(
      new T.IcosahedronGeometry(1),
      new T.MeshBasicMaterial({
        color: 0xfffaff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    ),
    100,
  );
  p.box(0x743c26, 0, 0.54, 0, 0.2, 1.3, 0.24);
  for (const h of [0.4, 1]) p.box(0xa6522c, 0, h, 0, 0.16, 0.19, 2.1);
  p.box(0xffffff, 0, 1.14, 0, 0.21, 0.1, 2.1);
  const rails = batch(p.mesh(), 60);
  const batches = [rails, trees, houses, poles, shade, smoke];
  const evening = new T.Color(0xffcfca);
  return (d: number, t: number, dusk: number) => {
    floor.material.color.set(0xffffff).lerp(evening, dusk);
    map.offset.y = (d % 20) / 20;
    for (let row = 0; row <= 58; row++) {
      const z = 10 - 2 * row,
        dx = bend(d, z),
        dy = height(d, z);
      for (const [col, x] of columns.entries()) {
        const bank = Math.max(0, Math.abs(x) - 5);
        const gorge =
          T.MathUtils.smoothstep(d - z, 349, 362) -
          T.MathUtils.smoothstep(d - z, 393, 406);
        const rise =
          bank *
          (0.18 -
            gorge * 1.35 +
            0.1 * Math.sin((d - z) / 8 + x) +
            0.06 * Math.cos((d - z) / 4));
        position.setXYZ(row * columns.length + col, x + dx, dy + rise, z);
      }
    }
    position.needsUpdate = true;
    for (const mesh of batches) mesh.count = 0;
    function place(
      mesh: T.InstancedMesh,
      x: number,
      y: number,
      z: number,
      size: number,
      angle = 0,
    ) {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(size);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count++, dummy.matrix);
    }
    for (let n = Math.floor(d / 2) - 4; n < d / 2 + 46; n++) {
      const z = d - n * 2,
        dx = bend(d, z),
        y = height(d, z);
      const at = (n * 2) / 12;
      for (const side of [-1, 1]) {
        if (n >= 175 && n <= 203) {
          place(
            rails,
            dx + side * 4.86,
            y,
            z,
            1,
            Math.atan((bend(d, z + 1) - bend(d, z - 1)) / 2),
          );
          continue;
        }
        if (n % 3 === 0) place(poles, dx + side * 4.86, y, z, 1);
        const id = 57 * n + side * 17;
        const village = at > 45 && at < 70;
        const woods = at > 18 && at < 44;
        const house = village && (n + side) % 5 === 0;
        if (!house && !woods && (n + side) % 3 !== 0) continue;
        const offset = house
          ? 8.8
          : (village ? 15 : 7.5) + (woods ? 4 : 8) * (1 + Math.sin(id));
        const x = dx + side * offset;
        const size = house
          ? 1 + 0.12 * Math.sin(id)
          : 1.24 + 0.61 * Math.cos(id) + (woods ? 0.42 : 0);
        const base = y + (offset - 5) * 0.12 - 0.32;
        place(
          house ? houses : trees,
          x,
          base,
          z,
          size,
          house ? -side * 0.57 : id,
        );
        if (house) {
          for (let i = 0; i < 4; i++) {
            const age = (t * 0.35 + i / 4 + n) % 1;
            place(
              smoke,
              x - 1.36 * size + age,
              base + size * 5 + age * 2.7,
              z - side * 0.87 * size,
              0.19 + age * 0.51,
            );
          }
        }
        dummy.position.set(x - 1.4 * size, y + 0.039, z);
        dummy.rotation.set(-0.065 + 0.043 * Math.cos((d - z) / 18), 0, 0);
        dummy.scale.set(size * (house ? 3.5 : 2.6), 1, size * (house ? 2 : 1));
        dummy.updateMatrix();
        shade.setMatrixAt(shade.count++, dummy.matrix);
      }
    }
    for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true;
  };
}
