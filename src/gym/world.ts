import * as T from "three";
import { cameraman } from "./cameraman";
import { arms, barbell, bottle, gymRoom, lifter } from "./model";

type Params = {
  progress: number;
  weight: number;
  idle: number;
  shake: number;
  beerUp: boolean;
  ending: number;
  rest: number;
  lift: number;
};

function board(lines: string[], bg: string | null, glow: string | null) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = lines.length > 2 ? 384 : 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#b49a6a";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  }
  ctx.textAlign = "center";
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 22;
    ctx.fillStyle = glow;
  } else ctx.fillStyle = "#7a4a1f";
  const step = canvas.height / (lines.length + 0.6);
  lines.forEach((line, i) => {
    ctx.font = `900 ${line.length > 8 ? 52 : 64}px Arial`;
    ctx.fillText(line, canvas.width / 2, step * (i + 0.95), canvas.width - 40);
  });
  if (glow) {
    ctx.fillStyle = "#ffdfb4";
    ctx.font = "900 78px Arial";
    ctx.fillText(lines[0], 256, 76, 460);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function surface(floor: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const data = ctx.createImageData(1024, 1024);
  for (let i = 0; i < 1024 * 1024; i++) {
    const x = i % 1024,
      y = Math.floor(i / 1024);
    const mortar = floor
      ? x % 64 < 2 || y % 64 < 2
      : y % 32 < 2 || (x + (Math.floor(y / 32) % 2) * 32) % 64 < 2;
    const v =
      (floor ? 44 : y > 690 ? 60 : 108) +
      (Math.random() - 0.5) * 34 +
      8 * Math.sin(x * 0.17 + y * 0.076) +
      6 * Math.sin(x * 0.037 + y * 0.021) -
      (mortar ? 26 : 0);
    data.data.set([v - 7, v + 1, v + 2, 255], i * 4);
  }
  ctx.putImageData(data, 0, 0);
  if (!floor) {
    ctx.fillStyle = "#ba7326";
    ctx.fillRect(0, 687, 1024, 9);
    for (let i = 0; i < 1300; i++) {
      ctx.fillStyle = "#06070519";
      ctx.fillRect(
        Math.random() * 1024,
        Math.random() * 1024,
        Math.random() * 5,
        Math.random() * 74,
      );
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(12, floor ? 12 : 6),
    new T.MeshStandardMaterial({ map, roughness: 0.92 }),
  );
}
function shadow(w: number, d: number, x: number, z: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const gradient = ctx.createRadialGradient(48, 48, 8, 48, 48, 48);
  gradient.addColorStop(0, "#000e");
  gradient.addColorStop(0.58, "#0008");
  gradient.addColorStop(1, "#0000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, 0.012, z);
  return plane;
}
export function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 60);
  camera.position.set(4.4, 2.3, 3.0);
  scene.background = new T.Color(0x101419);
  scene.fog = new T.FogExp2(0x0b141a, 0.056);
  const light = new T.PointLight(0xffe5bf, 27, 6);
  light.position.set(1.05, 3.55, 0.45);
  const rim = new T.PointLight(0x65e9ff, 24, 5);
  rim.position.set(-1.5, 2.55, -1.7);
  const neonLight = new T.PointLight(0xff491a, 8, 3.2);
  neonLight.position.set(-2.2, 2.25, -3.85);
  scene.add(
    light,
    rim,
    neonLight,
    new T.HemisphereLight(0xe4efff, 0x806950, 0.84),
  );
  const floor = surface(true),
    wall = surface(false),
    left = wall.clone();
  floor.rotation.x = -Math.PI / 2;
  wall.position.set(0, 3, -4.5);
  left.rotation.y = Math.PI / 2;
  left.position.set(-3.52, 3, 0);
  scene.add(
    floor,
    wall,
    left,
    shadow(2.6, 4.2, 0, -0.17),
    shadow(1.8, 1.3, -1.3, 1),
    shadow(1.8, 1.5, -2.6, -0.12),
  );
  for (const s of [-1, 1]) scene.add(shadow(0.52, 0.84, 0.46 * s, 0.8));
  for (const y of [2.91, 3.02]) {
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.06, 0.046, 2.65),
      new T.MeshBasicMaterial({ color: 0xbffffc }),
    );
    lamp.position.set(-3.18, y, -1.86);
    scene.add(lamp);
  }
  scene.add(gymRoom());
  const friend = cameraman();
  friend.root.position.set(-1.41, 0, -0.33);
  friend.root.rotation.y = 1.39;
  scene.add(friend.root, shadow(1.05, 0.96, -1.41, -0.33));
  const faceLight = new T.PointLight(0xffdfbd, 2.1, 2.5);
  faceLight.position.set(-0.45, 1.94, 0.04);
  scene.add(faceLight);

  const { bench, torso } = lifter();
  scene.add(bench, torso);
  const bar = barbell();
  scene.add(bar.group);
  const limbs = arms();
  for (const mesh of limbs.meshes) scene.add(mesh);
  const beer = bottle();
  const hit = new T.Mesh(
    new T.SphereGeometry(0.42, 8, 6),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  hit.position.y = 0.32;
  beer.add(hit);
  beer.position.set(1.27, 0, 0.03);
  const glow = new T.PointLight(0xffcf69, 1.3, 1.25);
  glow.position.set(0.32, 0.54, 0.27);
  beer.add(glow);
  scene.add(beer);
  const poster = new T.Mesh(
    new T.PlaneGeometry(1.35, 1.0),
    new T.MeshBasicMaterial({
      map: board(["КЛИЕНТ МЕСЯЦА", "ДАНИИЛ", "БЫЛ ОДИН РАЗ"], "#efe3c8", null),
    }),
  );
  poster.position.set(-0.35, 1.82, -4.47);
  poster.rotation.z = -0.07;
  const neon = new T.Mesh(
    new T.PlaneGeometry(2.9, 0.72),
    new T.MeshBasicMaterial({
      map: board(["J I M"], null, "#ff552b"),
      transparent: true,
    }),
  );
  neon.position.set(-2.13, 2.18, -4.45);
  scene.add(poster, neon);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 56 : 50;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(w, h, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const ray = new T.Raycaster();
  let lastWeight = -1;
  function render(p: Params) {
    const tremor =
      p.ending > 0 && p.ending < 1.6 ? Math.sin(43 * p.idle) * 0.029 : 0;
    const rackIn = T.MathUtils.smoothstep(2 - p.rest, 0.32, 0.94);
    const lower = T.MathUtils.smoothstep(0.66 - p.rest, 0, 0.66);
    const onRack = p.rest > 0 ? rackIn * (1 - lower) : 0;
    const press = p.rest > 0 ? 1 - 0.9 * lower : p.progress;
    friend.pose(p.idle, p.ending, press);
    const held = p.lift * (1 - onRack);
    const barY = 1.48 + (1.126 + press * 0.52 - 1.48) * held + tremor;
    const barZ = -0.82 + held * 0.22;
    bar.group.position.set(0, barY, barZ);
    bar.group.rotation.z = tremor;
    light.intensity =
      27 + (p.ending >= 1.93 ? 5 : 0) + Math.sin(p.idle * 6) * 0.45;
    rim.intensity = p.weight === 4 ? 8 : 24;
    neon.material.opacity = 0.97 - (Math.sin(p.idle * 2.7) > 0.98 ? 0.58 : 0);
    const loaded = p.rest > 0 && p.rest < 0.98 ? p.weight + 1 : p.weight;
    if (lastWeight !== loaded) {
      lastWeight = loaded;
      bar.setWeight(loaded);
    }
    const jitter =
      (p.progress < 0.3 && !p.ending ? Math.sin(p.idle * 26) * 0.012 : 0) +
      p.shake * 0.05 * Math.sin(p.idle * 47);
    limbs.pose(press, barY, jitter, p.lift, barZ);
    beer.visible = p.beerUp;
    if (p.beerUp) {
      beer.scale.setScalar(1.06 + 0.055 * Math.sin(p.idle * 5));
      beer.rotation.y = p.idle * 1.4;
      beer.position.y = 0.12 + 0.062 * Math.sin(p.idle * 4);
    }
    const zoom = Math.min(1, p.ending / 1.5);
    const pan = Math.sin(p.idle * 0.48) * 0.09;
    const dist = Math.max(1, 0.5 / camera.aspect);
    camera.position.set(
      (3.85 - zoom * 0.95 + pan) * dist +
        p.shake * 0.06 * Math.sin(p.idle * 52),
      2.38 + zoom * 0.68 + p.shake * 0.1 * Math.sin(p.idle * 46),
      (2.68 - zoom * 1.65 - pan) * dist,
    );
    camera.lookAt(0, 0.98 + zoom * 0.09, -0.24 - zoom * 0.27);
    renderer.render(scene, camera);
  }
  function pickBeer(nx: number, ny: number) {
    if (!beer.visible) return false;
    ray.setFromCamera(new T.Vector2(nx * 2 - 1, -(ny * 2 - 1)), camera);
    return ray.intersectObject(beer, true).length > 0;
  }
  function dispose() {
    observer.disconnect();
    const gs = new Set<T.BufferGeometry>(),
      ms = new Set<T.Material>();
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        gs.add(o.geometry);
        ms.add(o.material);
      }
    });
    for (const g of gs) g.dispose();
    for (const m of ms) {
      if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
      m.dispose();
    }
    renderer.dispose();
  }
  return { dispose, render, pickBeer };
}
