import * as T from "three";
import { pockets, type Table, width } from "./billiards";

function texture(shadow = false) {
  const canvas = document.createElement("canvas");
  const n = shadow ? 96 : 768;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  if (shadow) {
    const g = ctx.createRadialGradient(48, 48, 20, 48, 48, 48);
    g.addColorStop(0, "#000d");
    g.addColorStop(0.55, "#0008");
    g.addColorStop(1, "#0000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  } else {
    const data = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v =
        (Math.random() - 0.5) * 18 +
        Math.sin(((i % n) + Math.floor(i / n)) * 2) * 4;
      data.data.set([16 + v * 0.45, 102 + v, 81 + v, 255], i * 4);
    }
    ctx.putImageData(data, 0, 0);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function world(
  canvas: HTMLCanvasElement,
  t: Table,
  photos: string[],
  redraw: () => void,
) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const { h, r } = t;
  const cam = new T.OrthographicCamera(-170, 170, h / 2, -h / 2, 1, 1800);
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  const lamp = new T.PointLight(0xffedc6, 185000, 1200, 2);
  lamp.position.set(-65, 75, 275);
  scene.add(lamp, new T.HemisphereLight(0xfff8eb, 0x61746a, 1.12));
  const rim = new T.DirectionalLight(0xfff6df, 1.1);
  rim.position.set(1, -0.4, 1);
  scene.add(rim);
  const felt = texture(),
    shade = texture(true);
  const cloth = new T.Mesh(
    new T.BoxGeometry(width + 4, h + 8, 8),
    new T.MeshStandardMaterial({ map: felt, roughness: 1 }),
  );
  cloth.position.z = -4;
  scene.add(cloth);
  const cushion = new T.MeshPhongMaterial({ color: 0x075542, shininess: 8 });
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      const rail = new T.Mesh(new T.BoxGeometry(8, h / 2 - 38, 10), cushion);
      rail.position.set(side * 169, (h / 4) * sign, 4);
      scene.add(rail);
    }
    const rail = new T.Mesh(new T.BoxGeometry(300, 8, 10), cushion);
    rail.position.set(0, side * (h / 2 - 2), 4);
    scene.add(rail);
  }
  for (const p of pockets(h)) {
    const hole = new T.Mesh(
      new T.CircleGeometry(r * 0.94, 40),
      new T.MeshBasicMaterial({ color: 0x060504 }),
    );
    hole.position.set((p.x - 170) * 0.977, (h / 2 - p.y) * 0.986, 10);
    scene.add(hole);
    const ring = new T.Mesh(
      new T.TorusGeometry(r * 0.94, 1.8, 8, 40),
      new T.MeshStandardMaterial({
        color: 0xbb9052,
        metalness: 0.45,
        roughness: 0.28,
      }),
    );
    ring.position.copy(hole.position);
    scene.add(ring);
  }
  const geo = new T.SphereGeometry(r, 36, 24);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(
      i,
      0.5 + position.getX(i) / (2 * r),
      0.5 + position.getY(i) / (2 * r),
    );
  const loader = new T.TextureLoader();
  const balls = photos.map((src, i) => {
    const map = loader.load(src, redraw);
    map.colorSpace = T.SRGBColorSpace;
    const ball = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({
        map,
        shininess: 145,
        specular: 0x1c1915,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: [3, 6, 12, 15].includes(i) ? 1.15 : 0.1,
      }),
    );
    const shadow = new T.Mesh(
      new T.PlaneGeometry(3 * r, 3 * r),
      new T.MeshBasicMaterial({
        map: shade,
        transparent: true,
        depthWrite: false,
      }),
    );
    const trim = new T.Mesh(
      new T.TorusGeometry(r - 1.2, i === 15 ? 2.4 : 1.35, 8, 48),
      new T.MeshPhongMaterial({ color: i === 15 ? 0xb2101f : 0xf0dcad }),
    );
    scene.add(ball, shadow, trim);
    return { ball, shadow, trim };
  });
  const stick = new T.Group();
  for (const [start, end, a, b, color] of [
    [0, 5, 3, 3, 0x289cb1],
    [5, 15, 3, 3.3, 0xfff8db],
    [15, 85, 3.3, 6, 0xe6b46d],
    [85, 89, 6, 6, 0xeac077],
    [89, 97, 6, 6, 0x221513],
    [97, 100, 6, 6, 0xffd16e],
    [100, 310, 6, 9, 0x271410],
  ]) {
    const part = new T.Mesh(
      new T.CylinderGeometry(a, b, end - start, 16),
      new T.MeshPhongMaterial({ color, shininess: 64 }),
    );
    part.position.y = -(start + end) / 2;
    stick.add(part);
  }
  scene.add(stick);
  return {
    draw(
      table: Table,
      showCue: boolean,
      grid: boolean,
      pull: number,
      swing: number,
      top: number,
    ) {
      const tilt = 0.105 * (1 - top);
      cam.position.set(0, -800 * Math.sin(tilt), 800 * Math.cos(tilt));
      cam.lookAt(0, 0, 0);
      lamp.position.x = -65 + swing;
      balls.forEach(({ ball, shadow, trim }, i) => {
        const b = table.balls[i];
        ball.visible = shadow.visible = trim.visible = !grid && !b.sunk;
        ball.position.set(b.x - 170, h / 2 - b.y - r * tilt, r + 1);
        ball.rotation.z = b.spin;
        trim.position.copy(ball.position);
        trim.position.z += r * 0.28;
        shadow.position.set(b.x - 167, h / 2 - b.y - 5, 1);
      });
      stick.visible = showCue;
      const cue = table.balls[15],
        a = table.angle,
        d = r + 4 + pull * 44;
      stick.position.set(
        cue.x - 170 - Math.sin(a) * d,
        h / 2 - cue.y - Math.cos(a) * d - r * tilt,
        r + 3,
      );
      stick.rotation.z = -a;
      renderer.render(scene, cam);
    },
    dispose() {
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
