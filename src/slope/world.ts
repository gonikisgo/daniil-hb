import * as T from "three";
import { Part, prop, rider } from "./model";

function sign(text: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 6;
  ctx.strokeRect(9, 9, 750, 142);
  ctx.fillStyle = "white";
  ctx.font = "900 74px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 107, 705);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const arch = new T.Group();
  const poles = new Part();
  for (const x of [-5, 5]) poles.tube(0x224064, x, 2.2, 0, 0.098, 0.098, 4.4);
  const panel = new T.Mesh(
    new T.PlaneGeometry(10.8, 2.25),
    new T.MeshBasicMaterial({ map }),
  );
  panel.position.y = 4.47;
  arch.add(poles.mesh(), panel);
  return arch;
}

export type Kind = "beer" | "pickle" | "shot" | "rock" | "tree";
export function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.1, 245);
  const light = new T.DirectionalLight(0xffefd6, 2.13);
  light.position.set(-7, 13, 6);
  scene.add(light, new T.HemisphereLight(0xf0faff, 0xb9cbe7, 1.71));
  const player = rider();
  scene.add(player.root);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.fov = Math.max(54, Math.min(72, 29 / camera.aspect));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(w, h, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const fog = new T.Fog(0xdcefff, 21, 91);
  scene.fog = fog;
  const floor = new T.Mesh(
    new T.PlaneGeometry(130, 150),
    new T.MeshLambertMaterial({ color: 0xd3e6fb }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -54;
  scene.add(floor);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({
      color: 0x5168a3,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.023;
  scene.add(shadow);
  const p = new Part();
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4;
    const height = 18 + Math.sin(i * 37) * 10;
    const x = Math.cos(a) * 110,
      z = Math.sin(a) * 110;
    p.tube(0x8caada, x, height * 0.3, z, 0, 32, height * 1.4, 0, 0, 6);
    p.tube(0xe4f0ff, x, height * 0.75, z, 0, 12, height * 0.54, 0, 0, 6);
  }
  const mountains = p.mesh();
  mountains.material.fog = false;
  scene.add(mountains);
  const models = {
    tree: prop("tree"),
    hut: prop("hut"),
    beer: prop("beer"),
    shot: prop("shot"),
    pickle: prop("pickle"),
    rock: prop("rock"),
  };
  const forest = new T.InstancedMesh(
    models.tree.geometry,
    models.tree.material,
    78,
  );
  const huts = new T.InstancedMesh(
    models.hut.geometry,
    models.hut.material,
    12,
  );
  const dummy = new T.Object3D();
  for (let i = 0; i < 78; i++) {
    const side = i % 2 ? 1 : -1;
    dummy.position.set(
      side * (6 + Math.abs(Math.sin(i * 45)) * 11),
      0,
      8 - i * 1.35,
    );
    dummy.scale.setScalar(1 + Math.sin(31 * i) * 0.48);
    dummy.updateMatrix();
    forest.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 12; i++) {
    dummy.position.set(
      (i % 2 ? 1 : -1) * (8 + Math.sin(i) * 1.5),
      0,
      6 - i * 8,
    );
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    huts.setMatrixAt(i, dummy.matrix);
  }
  const track = new Part();
  for (let i = 0; i < 24; i++) {
    const side = i % 2 ? 1 : -1;
    track.tube(0x277ead, side * 4.8, 0.46, -i * 4.5, 0.04, 0.04, 0.93);
    track.box(
      i % 4 < 2 ? 0xf05728 : 0x196bb1,
      side * 5.09,
      0.92,
      -i * 4.5,
      0.64,
      0.405,
      0.045,
    );
  }
  for (let i = 0; i < 235; i++)
    track.box(
      i % 3 ? 0xf3faff : 0xb7d2ec,
      Math.sin(i * 142) * 7,
      0.009,
      -i * 0.45,
      0.028,
      0.008,
      0.24 + (i % 7) * 0.23,
      0,
    );
  for (let n = 0; n < 10; n++) {
    const side = n % 2 ? 1 : -1;
    track.ball(
      0xc9dff4,
      side * (15 + Math.sin(n) * 1.5),
      -0.7,
      -n * 11,
      9,
      2.4 + Math.sin(n * 3),
      13,
    );
  }
  const flags = track.mesh();
  const chunks = [0, 1].map(() => {
    const group = new T.Group(),
      trees = forest.clone(),
      houses = huts.clone();
    group.add(trees, houses, flags.clone());
    scene.add(group);
    return { group, trees, houses };
  });
  forest.dispose();
  huts.dispose();
  const lift = new T.Group();
  for (const side of [-1, 1]) {
    p.tube(0x465b72, side * 10, 3.8, 0, 0.14, 0.27, 7.6);
  }
  p.box(0x2a3d50, 0, 7.55, 0, 48, 0.072, 0.072);
  lift.add(p.mesh());
  p.box(0x213341, 0, 6.99, 0, 0.061, 1.14, 0.065);
  p.box(0xbd2826, 0, 5.75, 0, 2.38, 1.78, 1.5);
  p.box(0x2f5773, 0, 5.96, 0, 2.42, 0.97, 1.54);
  p.box(0x1d303a, 0, 5.96, 0.79, 0.087, 1, 0.082);
  p.box(0xe4f6ff, 0, 6.66, 0, 2.5, 0.18, 1.62);
  const gondola = p.mesh();
  lift.add(gondola);
  scene.add(lift);
  const courier = prop("courier");
  scene.add(courier);
  const gates = [
    sign("ДАНЯ   /   B15", "#096d97"),
    sign("ПИВНОЙ СЛАЛОМ", "#DB5121"),
    sign("БАР   •   100 М", "#bb3425"),
    sign("СТРАХОВКА   •   ДАНЕ ОТКАЗАНО", "#54329b"),
  ];
  for (const gate of gates) scene.add(gate);
  const rampPart = new Part();
  rampPart.box(0xc8e2ff, 0, 0.54, 0, 8, 0.35, 6, 0, 0.24);
  rampPart.box(0x1b8ab1, 0, 1.39, -2.8, 8, 0.04, 0.26, 0, 0.24);
  const ramp = rampPart.mesh();
  scene.add(ramp);
  const objects = Array.from({ length: 8 }, () => {
    const mesh = models.beer.clone();
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const spots = objects.map(() => {
    const spot = shadow.clone();
    spot.material = shadow.material.clone();
    spot.material.opacity = 0.26;
    scene.add(spot);
    return spot;
  });
  const snowGeo = new T.BufferGeometry();
  const flakes = new Float32Array(420 * 3);
  for (let i = 0; i < flakes.length; i++) flakes[i] = Math.random() * 20 - 10;
  const coordinates = new T.BufferAttribute(flakes, 3);
  snowGeo.setAttribute("position", coordinates);
  const snow = new T.Points(
    snowGeo,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.036,
      transparent: true,
      opacity: 0.85,
    }),
  );
  scene.add(snow);
  const trail = new T.InstancedMesh(
    new T.SphereGeometry(0.052, 4, 3),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    46,
  );
  scene.add(trail);
  trail.frustumCulled = false;
  let lastZ = 0;
  function render(
    t: number,
    d: number,
    x: number,
    turn: number,
    idle: number,
    items: { kind: Kind; z: number; x: number }[],
    shake: number,
  ) {
    const waiting = t < 0;
    const front = waiting ? 1 : 1 - T.MathUtils.smoothstep(t, 0, 3.8);
    const smallJump = T.MathUtils.clamp((t - 44) / 1.4, 0, 1);
    const hop = 4 * smallJump * (1 - smallJump);
    const jump = T.MathUtils.clamp((t - 83) / 4, 0, 1);
    const landing = 4 * jump * (1 - jump);
    const air =
      hop * 1.1 +
      (t > 43.5 && t < 44 ? (t - 43.5) * 1.5 : 0) +
      (t >= 44 ? 0.75 * (1 - smallJump) : 0) +
      landing * 3.1 +
      (t > 82.4 && t < 83 ? (t - 82.4) * 2.5 : 0) +
      (t >= 83 ? 1.5 * (1 - jump) : 0);
    const twist = T.MathUtils.smoothstep(jump, 0, 1);
    player.root.position.set(x, air, 0);
    player.pose(turn, idle, front, landing);
    player.root.rotation.y += twist * Math.PI * 2 + hop * 0.86;
    player.root.rotation.x = twist * Math.PI * 2;
    player.root.rotation.z += T.MathUtils.smoothstep(t, 86.05, 87) * 1.62;
    const loose = T.MathUtils.smoothstep(t, 85.3, 87);
    player.board.position.set(-loose * 1.7, -loose * 0.64, loose);
    player.board.rotation.z = loose * 2;
    shadow.position.x = x;
    shadow.scale.set(1.16 + air * 0.12, 0.51, 1);
    shadow.material.opacity = 0.35 / (air + 1);
    const dz = Math.max(0, d - lastZ);
    lastZ = d;
    for (const [index, c] of chunks.entries()) {
      c.group.position.z = ((d + index * 108 + 91) % 216) - 91;
      c.houses.visible = t > 51 && t < 73;
      c.trees.scale.x =
        1 +
        0.8 * T.MathUtils.smoothstep(t, 46, 53) -
        0.8 * T.MathUtils.smoothstep(t, 72, 78);
    }
    for (const [i, g] of gates.entries()) {
      const time = [9, 27, 76, 67][i];
      g.position.z = (t - time) * 12;
      g.visible = !waiting && Math.abs(t - time) < 6;
    }
    lift.visible = t > 34 && t < 43;
    lift.position.z = (t - 42) * 12;
    gondola.position.x = (t - 39) * -3;
    courier.visible = t > 31 && t < 39;
    courier.position.set((t - 35) * 2.7, 0, (t - 35) * 10);
    ramp.visible = (t > 38 && t < 45) || (t > 77 && t < 84);
    ramp.scale.y = t < 50 ? 0.5 : 1;
    ramp.position.z = (t - (t < 50 ? 44 : 83)) * 12 + 3;
    for (const [i, mesh] of objects.entries()) {
      const item = items[i];
      const spot = spots[i];
      spot.visible = !!item;
      mesh.visible = !!item;
      if (!item) continue;
      const model = models[item.kind];
      mesh.geometry = model.geometry;
      mesh.material = model.material;
      const pickup = item.kind !== "rock" && item.kind !== "tree";
      spot.position.set(item.x, 0.024, item.z);
      spot.scale.setScalar(pickup ? 0.45 : 0.83);
      mesh.position.set(
        item.x,
        pickup ? 0.45 + 0.085 * Math.sin(idle * 4 + i) : 0,
        item.z,
      );
      mesh.rotation.y = pickup ? Math.sin(idle * 2 + i) * 0.7 : 0;
    }
    for (let i = 0; i < flakes.length; i += 3) {
      flakes[i + 2] = ((flakes[i + 2] + dz * 0.55 + 10) % 20) - 10;
      flakes[i + 1] = ((flakes[i + 1] + 19.986) % 20) - 10;
    }
    coordinates.needsUpdate = true;
    trail.visible = !waiting && air < 0.1;
    for (let i = 0; i < 46; i++) {
      const age = (idle * 2 + i / 46) % 1;
      dummy.position.set(
        x + Math.sin(17 * i) * age * (0.65 + Math.abs(turn)) - turn * age,
        0.1 + age * (1 - age) * (1 + Math.abs(turn) * 2.6),
        age * 2.3,
      );
      dummy.scale.setScalar((1 - age) * 1.3);
      dummy.updateMatrix();
      trail.setMatrixAt(i, dummy.matrix);
    }
    trail.instanceMatrix.needsUpdate = true;
    const radius = 7.15 - front * 1.79 + Math.max(0, 0.54 - camera.aspect) * 4;
    camera.position.set(
      x * 0.89 +
        front * Math.sin(idle * 0.72) * 0.75 +
        shake * Math.sin(idle * 71),
      4.12 - front * 2.76 + air * 0.7,
      radius,
    );
    camera.lookAt(
      x * 0.95,
      1.88 + air * 0.75 - front * 0.44,
      -2.15 * (1 - front),
    );
    camera.rotation.z = -turn * 0.048;
    renderer.render(scene, camera);
  }
  function dispose() {
    observer.disconnect();
    const gs = new Set<T.BufferGeometry>(),
      ms = new Set<T.Material>();
    function collect(o: T.Object3D) {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh || o instanceof T.Points) {
        gs.add(o.geometry);
        ms.add(o.material);
      }
    }
    scene.traverse(collect);
    for (const mesh of Object.values(models)) collect(mesh);
    for (const g of gs) g.dispose();
    for (const m of ms) {
      if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
      m.dispose();
    }
    renderer.dispose();
  }
  return { dispose, render };
}
