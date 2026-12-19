import * as T from "three";
import { arms, barbell, bottle, gymRoom, lifter } from "./model";

type Params = {
  progress: number;
  weight: number;
  idle: number;
  shake: number;
  beerUp: boolean;
  beerT: number;
  lift: number;
  won: boolean;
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
    ctx.shadowBlur = 26;
    ctx.fillStyle = glow;
  } else ctx.fillStyle = "#7a4a1f";
  const step = canvas.height / (lines.length + 0.6);
  lines.forEach((line, i) => {
    ctx.font = `900 ${line.length > 8 ? 52 : 64}px Arial`;
    ctx.fillText(line, canvas.width / 2, step * (i + 0.95), canvas.width - 40);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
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
  const light = new T.DirectionalLight(0xfff2df, 2.1);
  light.position.set(4, 7, 3);
  scene.add(light, new T.HemisphereLight(0xf0e8ff, 0x40352c, 1.25));
  scene.add(gymRoom());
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
  beer.position.set(1.2, 0, 0.5);
  scene.add(beer);
  const poster = new T.Mesh(
    new T.PlaneGeometry(1.35, 1.0),
    new T.MeshBasicMaterial({
      map: board(["ПРОТЕИН", "ОТ JIM", "muscles included"], "#efe3c8", null),
    }),
  );
  poster.position.set(-2.4, 2.45, -4.47);
  const neon = new T.Mesh(
    new T.PlaneGeometry(2.9, 0.72),
    new T.MeshBasicMaterial({
      map: board(["КАЧАЛКА"], null, "#ff5f9e"),
      transparent: true,
    }),
  );
  neon.position.set(-4.0, 3.3, -4.47);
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
    // lift 0: the bar rests on the rack hooks; lift 1: it is in the hands.
    // The press travel only applies once the bar is lifted, so a racked bar
    // sits exactly on the hooks instead of hovering above them.
    const barY = 1.48 - 0.24 * p.lift + p.progress * 0.4 * p.lift;
    // The bar rides above the chest, which sits at z -0.6, not over the origin.
    bar.group.position.set(0, barY, -0.6);
    if (lastWeight !== p.weight) {
      lastWeight = p.weight;
      bar.setWeight(p.weight);
    }
    const jitter =
      (p.progress < 0.3 && !p.won ? Math.sin(p.idle * 26) * 0.012 : 0) +
      p.shake * 0.05 * Math.sin(p.idle * 47);
    limbs.pose(p.progress, barY, jitter, p.lift);
    beer.visible = p.beerUp;
    if (p.beerUp) {
      beer.scale.setScalar(Math.min(1, p.beerT * 4));
      beer.rotation.y = p.idle * 1.4;
      beer.position.y = 0.02 * Math.sin(p.idle * 3);
    }
    camera.position.set(
      4.4 +
        Math.sin(p.idle * 0.4) * 0.05 +
        p.shake * 0.09 * Math.sin(p.idle * 61),
      2.3 + p.shake * 0.09 * Math.sin(p.idle * 53),
      3.0,
    );
    camera.lookAt(0, 1.0, -0.3);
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
