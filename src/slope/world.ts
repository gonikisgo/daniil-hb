import * as T from "three";
import { bend, course, height } from "./course";
import { Part, prop, rider } from "./model";
import type { Run } from "./run";
import { sky } from "./sky";
import { skier, spectators } from "./spectators";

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

export type Kind = "beer" | "pickle" | "shot" | "rock" | "tree" | "skier";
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
  const crowd = spectators(scene);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const echo = new T.Group();
  scene.add(echo);
  const haze = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    color: 0x9acaee,
  });
  const copies: { part: T.Mesh; copy: T.Mesh }[] = [];
  player.root.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const copy = new T.Mesh(part.geometry, haze);
    copy.matrixAutoUpdate = false;
    echo.add(copy);
    copies.push({ part, copy });
  });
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
  const horizon = sky(scene, camera);
  const piste = course(scene);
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
  const models = {
    tree: prop("tree"),

    beer: prop("beer"),
    shot: prop("shot"),
    pickle: prop("pickle"),
    rock: prop("rock"),
  };
  const skiers = [0xff4536, 0xffbf22, 0x1de4b1, 0xff4384].map(skier);
  const dummy = new T.Object3D();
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
  const cargo = prop("beer");
  cargo.scale.setScalar(2.8);
  lift.add(cargo);
  scene.add(lift);
  const courier = prop("courier");
  scene.add(courier);
  const gates = [
    sign("ПИВНАЯ ПОЛЯНА", "#096d97"),
    sign("ДАНИЛЬСКОЕ 🍺", "#DB5121"),
    sign("ПОСЛЕДНЯЯ И ДОМОЙ", "#bb3425"),
    sign("БАР  •  24/7", "#54329b"),
  ];
  for (const gate of gates) scene.add(gate);
  const rampPart = new Part();
  rampPart.box(0xc8e2ff, 0, 0.54, 0, 8, 0.35, 6, 0, 0.24);
  rampPart.box(0x1b8ab1, 0, 1.39, -2.8, 8, 0.04, 0.26, 0, 0.24);
  const ramp = rampPart.mesh();
  scene.add(ramp);
  const objects = Array.from({ length: 18 }, () => {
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
  const track = new T.PlaneGeometry(1, 1, 1, 20);
  const groove = new T.Mesh(
    track,
    new T.MeshBasicMaterial({ color: 0xacc7e0, side: T.DoubleSide }),
  );
  groove.frustumCulled = false;
  scene.add(groove);
  const history: { d: number; x: number }[] = [];
  const trail = new T.InstancedMesh(
    new T.SphereGeometry(0.052, 4, 3),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    46,
  );
  scene.add(trail);
  trail.frustumCulled = false;
  const shield = new T.Mesh(
    new T.SphereGeometry(1.37, 24, 16),
    new T.MeshBasicMaterial({
      color: 0x50ffa3,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: T.BackSide,
    }),
  );
  scene.add(shield);
  const dayFog = fog.color.clone(),
    sunsetFog = new T.Color(0xffcfba);
  const sunsetLight = new T.Color(0xffa476);
  const release = new T.Euler(0.24, 0.75, 0.28),
    offsetRotation = new T.Quaternion();
  const focus = new T.Vector3(),
    offset = new T.Vector3(),
    inverse = new T.Quaternion();
  let lastZ = 0,
    follow = 0,
    zoom = 0,
    previousTime = 0;
  function render(run: Run, waiting: boolean, idle: number) {
    const { meters: d, x, turn, items, guard, boost } = run;
    const shake = run.impact * 0.14;
    const t = waiting ? -1 : run.time;
    const front = waiting ? 1 : 1 - T.MathUtils.smoothstep(t, 0, 3.8);
    const smallJump = T.MathUtils.clamp((t - 44) / 1.4, 0, 1);
    const hop = 4 * smallJump * (1 - smallJump);
    const smooth = T.MathUtils.smoothstep;
    const phase = T.MathUtils.clamp((t - 83) / 4, 0, 1);
    const jump =
      phase + (0.44 * Math.sin(2 * Math.PI * phase)) / (2 * Math.PI * 0.56);
    const landing = 4 * jump * (1 - jump);
    const air =
      hop * 1.1 +
      (t > 43.5 && t < 44 ? (t - 43.5) * 1.5 : 0) +
      (t >= 44 ? 0.75 * (1 - smallJump) : 0) +
      landing * 4.25 +
      run.air +
      (t > 82.4 && t < 83 ? (t - 82.4) * 2.5 : 0) +
      (t >= 83 ? 1.5 * (1 - jump) : 0);
    const orbit = smooth(t, 83, 85.3);
    const fall = smooth(t, 85.85, 87);
    const loose = Math.max(0, Math.min(1, (t - 84.8) / 2.2));
    player.root.position.set(x, air + fall * 0.45, 0);
    player.pose(run, waiting ? idle : t, front, landing + hop + run.air / 2.2);
    player.root.rotation.y += hop * 0.86 - orbit * 1.52;
    player.root.rotation.x = 0.24 * landing - fall * 1.47;
    player.root.rotation.z += 0.28 * landing - 0.76 * fall;
    if (run.jump > 0) {
      const angle = 2 * Math.PI * smooth(run.jump, 0.06, 0.94);
      if (run.move === "spin") player.root.rotation.y += run.side * angle;
      else {
        // Somersault around the waist instead of the board.
        player.root.rotation.x = angle;
        player.root.position.y += 0.85 * (1 - Math.cos(angle));
        player.root.position.z = -0.85 * Math.sin(angle);
      }
    }
    // Once released, the board keeps its own trajectory as the rider rolls.
    inverse.copy(player.root.quaternion).invert();
    player.board.position
      .set(-loose * 2.2, loose * (3.3 * loose - 1.4), loose * 3.35)
      .applyQuaternion(inverse);
    player.board.rotation.set(loose * 3.4, loose * 2.7, -loose * 4.6);
    if (loose > 0)
      player.board.quaternion
        .premultiply(offsetRotation.setFromEuler(release))
        .premultiply(inverse);
    const tipsy = reduced.matches
      ? 0
      : smooth(run.drinks, 2, 8) * (1 - smooth(t, 79, 82));
    haze.opacity = 0.26 * tipsy * smooth(Math.sin(t * 1.38), 0.53, 1);
    echo.visible = haze.opacity > 0.005;
    if (echo.visible) {
      player.root.updateMatrixWorld();
      echo.position.x = 0.21 * tipsy;
      for (const { part, copy } of copies) {
        copy.visible = part.visible;
        copy.matrix.copy(part.matrixWorld);
        copy.matrixWorldNeedsUpdate = true;
      }
    }
    shadow.position.x = x;
    shadow.rotation.x = -Math.PI / 2 - 0.065 + 0.043 * Math.cos(d / 18);
    if (waiting || air > 0.1 || d < lastZ) history.length = 0;
    else if (!history.length || d - history[0].d >= 0.12) {
      history.unshift({ d, x });
      if (history.length > 21) history.pop();
    }
    groove.visible = history.length > 1;
    if (groove.visible) {
      const attr = track.attributes.position;
      for (let i = 0; i < 21; i++) {
        const point = history[Math.min(i, history.length - 1)];
        const z = d - point.d,
          y = height(d, z) + 0.018,
          center = point.x + bend(d, z);
        const width = 0.12 * (1 - i / 20);
        attr.setXYZ(2 * i, center - width, y, z);
        attr.setXYZ(2 * i + 1, center + width, y, z);
      }
      attr.needsUpdate = true;
    }
    shadow.scale.set(1.16 + air * 0.12, 0.51, 1);
    shadow.material.opacity = 0.35 / (air + 1);
    const dz = Math.max(0, d - lastZ);
    lastZ = d;
    const dusk = T.MathUtils.smoothstep(t, 61, 80);
    horizon.update(dusk);
    fog.color.copy(dayFog).lerp(sunsetFog, dusk);
    light.color.set(0xffefd6).lerp(sunsetLight, dusk);
    piste(d, idle, dusk);
    crowd(d, t);
    shield.visible = guard > 0.8 || (guard > 0 && Math.sin(t * 22) > 0);
    shield.position.set(x, air + 1, 0);
    function onTrack(obj: T.Object3D, z: number, lane = 0) {
      obj.position.set(bend(d, z) + lane, height(d, z), z);
    }
    for (const [i, g] of gates.entries()) {
      const time = [9, 27, 65, 50][i];
      onTrack(g, (t - time) * 12);
      g.visible = !waiting && t > time - 6 && t < time + 0.16;
    }
    lift.visible = t > 34 && t < 43;
    onTrack(lift, (t - 42) * 12);
    gondola.position.x = (t - 39) * -3;
    cargo.position.set(gondola.position.x + 5.4, 5.1, 0);
    courier.visible = t > 31 && t < 39;
    onTrack(courier, (t - 35) * 8, (t - 34) * 3);
    ramp.visible = (t > 38 && t < 45) || (t > 77 && t < 83.16);
    ramp.scale.y = t < 50 ? 0.5 : 1;
    onTrack(ramp, (t - (t < 50 ? 44 : 83)) * 12 + 3);
    for (const [i, mesh] of objects.entries()) {
      const item = items[i];
      const spot = spots[i];
      spot.visible = !!item;
      mesh.visible = !!item;
      if (!item) continue;
      const model =
        item.kind === "skier"
          ? skiers[(item.look ?? 0) % skiers.length]
          : models[item.kind];
      mesh.geometry = model.geometry;
      mesh.material = model.material;
      const pickup = ["beer", "shot", "pickle"].includes(item.kind);
      onTrack(spot, item.z, item.x);
      spot.position.y += 0.04;
      spot.rotation.x =
        -Math.PI / 2 - 0.065 + 0.043 * Math.cos((d - item.z) / 18);
      spot.scale.setScalar(pickup ? 0.45 : 0.83);
      onTrack(mesh, item.z, item.x);
      if (pickup) mesh.position.y += 0.45 + 0.085 * Math.sin(idle * 4 + i);
      mesh.rotation.y = pickup ? Math.sin(idle * 2 + i) * 0.7 : 0;
      mesh.rotation.z = 0;
      if (item.down) {
        mesh.rotation.z = 1.45;
        mesh.position.y += 0.3;
      } else if (item.home !== undefined) {
        const carve = (item.sway ?? 0) * Math.cos(t * 2 + item.home);
        mesh.rotation.y = mesh.rotation.z = -0.5 * carve;
      }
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
    const dt = Math.max(0, t - previousTime);
    previousTime = t;
    follow = t <= 0 ? x : T.MathUtils.damp(follow, x, 8, dt);
    zoom = T.MathUtils.damp(zoom, boost > 0 ? 1 : 0, 5, dt);
    const radius =
      7.15 + zoom * 0.75 - front * 1.79 + Math.max(0, 0.54 - camera.aspect) * 4;
    camera.position.set(
      follow * 0.85 +
        front * Math.sin(idle * 0.72) * 0.75 +
        shake * Math.sin(idle * 71),
      4.12 - front * 2.76 + air * 0.7,
      radius,
    );
    camera.lookAt(
      x * 0.95 + bend(d, -14) * 0.23,
      1.88 + air * 0.75 - front * 0.44,
      -2.15 * (1 - front),
    );
    if (t > 83) {
      const angle = orbit * (reduced.matches ? 0.32 : 1.55);
      const distance = radius - 1.68 * orbit + fall * 0.75;
      camera.position.set(
        x + Math.sin(angle) * distance,
        air + 4.12 - 2.92 * orbit + fall * 0.75,
        Math.cos(angle) * distance,
      );
      offset
        .set(0, 1, 0)
        .applyQuaternion(player.root.quaternion)
        .add(player.root.position);
      focus.set(x, air + 1.88, -2.15).lerp(offset, smooth(t, 83, 84.36));
      camera.lookAt(focus);
    }
    camera.rotateZ(-turn * 0.048 + tipsy * 0.023 * Math.sin(t * 2.33));
    renderer.render(scene, camera);
  }
  function dispose() {
    observer.disconnect();
    horizon.dispose();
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
    for (const mesh of [...Object.values(models), ...skiers]) collect(mesh);
    for (const g of gs) g.dispose();
    for (const m of ms) {
      if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
      m.dispose();
    }
    renderer.dispose();
  }
  return { dispose, render };
}
