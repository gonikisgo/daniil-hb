import * as T from "three";

function aircraft() {
  const body = new T.Group();
  const paint = (color: number, shine = 45) =>
    new T.MeshPhongMaterial({ color, shininess: shine, specular: 0x666666 });
  const white = paint(0xfffaf0),
    red = paint(0xd8091d),
    dark = paint(0x151d27),
    alloy = paint(0x8795a7),
    glass = paint(0x182637, 130);
  const add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    body.add(o);
    return o;
  };
  function oval(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    return add(new T.SphereGeometry(1, 32, 20).scale(a, b, c), m, x, y, z);
  }
  function rod(m: T.Material, a: number[], b: number[], r: number) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const d = end.clone().sub(start);
    const o = add(new T.CylinderGeometry(r, r, d.length(), 10), m);
    o.position.copy(start.lerp(end, 0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  // Cross sections along the fuselage: station, centre height and two radii.
  const profile = [
    [-3.14, 0.21, 0.03, 0.05],
    [-2.85, 0.21, 0.107, 0.099],
    [-2.15, 0.187, 0.134, 0.117],
    [-1.42, 0.12, 0.17, 0.16],
    [-0.79, 0.075, 0.225, 0.245],
    [-0.28, 0.032, 0.324, 0.37],
    [0.28, 0, 0.4, 0.452],
    [0.92, -0.01, 0.381, 0.46],
    [1.39, 0.012, 0.342, 0.392],
    [1.9, 0.05, 0.27, 0.308],
    [2.12, 0.08, 0.157, 0.165],
  ];
  const surface = (station: number[], theta: number, offset = 0) => {
    const [x, y, a, b] = station;
    return [
      x,
      y + (a + offset) * Math.sin(theta),
      (b + offset) * Math.cos(theta),
    ];
  };
  function sheet(rows: number[][][], m: T.Material) {
    const g = new T.BufferGeometry(),
      indices: number[] = [];
    const count = rows[0].length;
    for (let j = 1; j < rows.length; j++)
      for (let i = 1; i < count; i++) {
        const n = j * count + i;
        indices.push(n - count - 1, n - count, n, n, n - 1, n - count - 1);
      }
    g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    m.side = T.DoubleSide;
    return add(g, m);
  }
  const points = (n: number, fn: (v: number) => number[]) =>
    Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  sheet(
    profile.map((s) => points(48, (u) => surface(s, u * Math.PI * 2))),
    white,
  );
  const fin = new T.Shape();
  fin.moveTo(-2.87, 0.19);
  fin.lineTo(-3.31, 1.14);
  fin.lineTo(-2.93, 1.18);
  fin.lineTo(-2.21, 0.29);
  fin.lineTo(-2.16, 0.19);
  fin.closePath();
  add(
    new T.ExtrudeGeometry(fin, {
      depth: 0.07,
      bevelSegments: 3,
      bevelThickness: 0.028,
      bevelSize: 0.02,
    }),
    red,
    0,
    0,
    -0.035,
  );
  oval(white, -3.04, 1.167, 0, 0.37, 0.036, 1.24);
  for (const side of [-1, 1]) {
    for (const edge of [0, 0.24]) {
      const sections = profile.slice(edge ? 4 : 3);
      sheet(
        sections.map((s, i) =>
          points(2, (v) => {
            const u = i / (sections.length - 1);
            const theta =
              0.19 -
              0.52 * Math.sin(Math.PI * u) +
              edge +
              v * Math.sin(Math.PI * u) ** 0.6 * (edge ? 0.16 : 0.092);
            return surface(s, side === 1 ? theta : Math.PI - theta, 0.007);
          }),
        ),
        red,
      );
    }
    const arc = points(18, (u) => [
      -2.757 + 0.189 * Math.cos(u * 5.45),
      0.646 + 0.22 * Math.sin(u * 5.45),
      side * 0.068,
    ]);
    for (let i = 1; i < arc.length; i++) rod(white, arc[i - 1], arc[i], 0.012);
    // Tapered wing with a rounded leading edge, red bands and tip lights.
    const section = (z: number) =>
      points(32, (u) => {
        const angle = u * 2 * Math.PI;
        const c =
          (1.34 - 0.127 * z) * Math.sqrt(Math.min(1, (4.49 - z) / 0.26));
        return [
          0.37 - 0.091 * z + Math.cos(angle) * c * 0.5,
          -0.202 +
            0.05 * z +
            c * 0.065 * Math.sin(angle) * (1 + 0.38 * Math.cos(angle)),
          side * z,
        ];
      });
    const spans = [0, 1, 2.38, 2.7, 3.04, 3.44, 3.84, 4.24, 4.36, 4.44, 4.483];
    for (let j = 1; j < spans.length; j++) {
      const tint = [3, 5, 7].includes(j);
      const rows = [section(spans[j - 1]), section(spans[j])];
      for (const row of rows) for (const p of row) p[2] += side * 0.22 * p[0];
      sheet(rows, tint ? red : white);
    }
    oval(
      side === 1 ? red : paint(0x1ac982),
      -0.064,
      0.022,
      side * 4.46,
      0.085,
      0.033,
      0.059,
    );
    rod(alloy, [0.025, -0.25, side * 0.3], [-0.05, -0.91, side * 0.96], 0.029);
    oval(dark, -0.02, -0.938, side * 0.96, 0.154, 0.157, 0.076);
    oval(white, -0.066, -0.85, side * 0.96, 0.302, 0.117, 0.11);
  }
  rod(alloy, [1.72, -0.16, 0], [1.79, -0.86, 0], 0.025);
  oval(dark, 1.78, -0.946, 0, 0.129, 0.135, 0.064);
  oval(white, 1.74, -0.867, 0, 0.269, 0.104, 0.082);
  oval(red, 0.08, 0.29, 0, 0.656, 0.283, 0.389);
  oval(dark, 0.58, 0.25, 0, 0.84, 0.224, 0.427);
  oval(dark, 0.306, 0.51, 0.036, 0.142, 0.25, 0.32);
  oval(dark, 1.02, 0.405, 0, 0.17, 0.126, 0.31);
  for (const s of [-1, 1]) {
    oval(white, 0.51, 0.513, 0.163 * s, 0.162, 0.137, 0.145);
    oval(paint(0xd79c7c), 0.546, 0.656, 0.163 * s, 0.089, 0.092, 0.087);
    oval(dark, 0.518, 0.693, 0.163 * s, 0.099, 0.075, 0.091);
    oval(dark, 0.609, 0.67, 0.163 * s, 0.032, 0.022, 0.09);
    oval(dark, 0.522, 0.656, 0.244 * s, 0.047, 0.061, 0.027);
    rod(white, [0.547, 0.553, 0.25 * s], [0.74, 0.47, 0.25 * s], 0.05);
  }
  glass.transparent = true;
  glass.opacity = 0.48;
  glass.depthWrite = false;
  oval(glass, 0.606, 0.342, 0, 0.79, 0.457, 0.421);
  for (const x of [0.28, 1.12]) {
    const k = Math.sqrt(1 - ((x - 0.606) / 0.79) ** 2);
    const arc = points(24, (u) => [
      x,
      0.342 + 0.465 * k * Math.sin(u * Math.PI),
      0.433 * k * Math.cos(u * Math.PI),
    ]);
    for (let i = 1; i < arc.length; i++) rod(dark, arc[i - 1], arc[i], 0.014);
  }
  oval(dark, 2.126, 0.08, 0, 0.047, 0.155, 0.155);
  oval(white, 2.236, 0.08, 0, 0.229, 0.147, 0.147);
  const rotor = new T.Group();
  rotor.position.set(2.16, 0.08, 0);
  body.add(rotor);
  const blur = new T.MeshBasicMaterial({
    color: 0x192737,
    opacity: 0.27,
    transparent: true,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(
      new T.SphereGeometry(1, 16, 8)
        .scale(0.027, 0.515, 0.057)
        .translate(0, 0.51, 0),
      blur,
    );
    blade.rotation.x = (i * Math.PI * 2) / 3;
    rotor.add(blade);
  }
  const disc = new T.Mesh(
    new T.CircleGeometry(1.02, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.075,
      color: 0x607790,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.rotation.y = Math.PI / 2;
  rotor.add(disc);
  return { body, rotor };
}

const HAZE = 0xe4f0fa;
// Scene clock in seconds. The world swaps inside the clouds at `cut`.
export const CUT = 11;
export const TOUCHDOWN = CUT + 3.6;
export const PARKED = TOUCHDOWN + 3.4;
const RISE = PARKED - 0.7;
export const LANDED = RISE + 4.6;

// The voucher card lies flat at the origin, its top edge pointing to -z.
const CARD_W = 48;
const CARD_H = 70;
const PARK = new T.Vector3(-0.4, 1.09, 0.35);
const ROLL = 24;
const SPEED = (2 * ROLL) / (PARKED - TOUCHDOWN);

function canvasTexture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const ctx = el.getContext("2d");
  if (ctx) paint(ctx);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function landingField(voucherUrl: string, anisotropy: number) {
  const field = new T.Group();
  const flat = (w: number, h: number, m: T.Material, y: number) => {
    const o = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), m);
    o.position.y = y;
    field.add(o);
    return o;
  };
  const snow = canvasTexture(256, (ctx) => {
    ctx.fillStyle = "#e3edf6";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = i % 2 ? "#d3e1ee55" : "#f6faff66";
      ctx.beginPath();
      const x = 30 + ((i * 83) % 196);
      const y = 30 + ((i * 47) % 196);
      ctx.ellipse(x, y, 6 + (i % 5) * 4, 3 + (i % 4) * 2, i, 0, 7);
      ctx.fill();
    }
  });
  snow.wrapS = snow.wrapT = T.RepeatWrapping;
  snow.repeat.set(50, 50);
  snow.anisotropy = anisotropy;
  flat(1400, 1400, new T.MeshBasicMaterial({ map: snow }), -0.12);
  const soft = canvasTexture(256, (ctx) => {
    // Only the shadow of an off-canvas square lands here; Safari lacks filter.
    ctx.shadowColor = "#2b4766";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 300;
    ctx.fillRect(24 - 300, 24, 208, 208);
  });
  const under = new T.MeshBasicMaterial({ map: soft, transparent: true });
  flat(CARD_W * 1.2, CARD_H * 1.14, under, -0.06);
  const map = new T.TextureLoader().load(voucherUrl);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const card = new T.MeshBasicMaterial({ map, transparent: true });
  flat(CARD_W, CARD_H, card, 0).renderOrder = 1;
  const shade = flat(
    160,
    260,
    new T.ShadowMaterial({ color: 0x14304f, opacity: 0.34 }),
    0.04,
  );
  shade.receiveShadow = true;
  shade.renderOrder = 2;
  // Trees keep clear of the card and of the approach path.
  const spots: number[][] = [];
  for (let i = 0; spots.length < 260; i++) {
    const x = (((i * 0.618034) % 1) - 0.5) * 230;
    const z = 125 - ((i * 0.754878) % 1) * 330;
    const overCard = Math.abs(x) < 31 && Math.abs(z) < 43;
    if (!overCard && !(z > 0 && Math.abs(x) < 17)) spots.push([x, z]);
  }
  const trees = new T.InstancedMesh(
    new T.ConeGeometry(1.5, 5, 7).translate(0, 2.5, 0),
    new T.MeshLambertMaterial({ color: 0x47705f }),
    spots.length,
  );
  const caps = new T.InstancedMesh(
    new T.ConeGeometry(0.95, 2.9, 7).translate(0, 3.75, 0),
    new T.MeshLambertMaterial({ color: 0xf4f9ff }),
    spots.length,
  );
  const spot = new T.Object3D();
  spots.forEach(([x, z], i) => {
    spot.position.set(x, -0.1, z);
    spot.scale.setScalar(0.65 + ((i * 7) % 10) / 14);
    spot.updateMatrix();
    trees.setMatrixAt(i, spot.matrix);
    caps.setMatrixAt(i, spot.matrix);
  });
  field.add(trees, caps);
  const dome = new T.SphereGeometry(420, 32, 24);
  const low = new T.Color(HAZE);
  const high = new T.Color(0x3d94d6);
  const heights = dome.getAttribute("position");
  const tints: number[] = [];
  for (let i = 0; i < heights.count; i++) {
    const up = T.MathUtils.smoothstep(heights.getY(i) / 420, 0.02, 0.5);
    tints.push(...low.clone().lerp(high, up).toArray());
  }
  dome.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  field.add(
    new T.Mesh(
      dome,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.BackSide,
        fog: false,
        depthWrite: false,
      }),
    ),
  );
  return {
    field,
    /** The card stays under the snow until the camera climbs, 0 to 1. */
    uncover(amount: number) {
      card.opacity = amount;
      under.opacity = amount * 0.42;
    },
  };
}

export function flightWorld(canvas: HTMLCanvasElement, voucherUrl: string) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene();
  const fog = new T.Fog(HAZE, 40, 150);
  const camera = new T.PerspectiveCamera(42, 1, 0.5, 900);
  const { body, rotor } = aircraft();
  body.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = !o.material.transparent;
  });
  scene.add(body, new T.HemisphereLight(0xfffaff, 0x88afdf, 1.68));
  const sun = new T.DirectionalLight(0xffebce, 2.42);
  sun.position.set(4, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    top: 7,
    bottom: -7,
    near: 1,
    far: 60,
  });
  scene.add(sun, sun.target);
  const sky = new T.DirectionalLight(0xbde6ff, 1.67);
  sky.position.set(-2, 3, -4);
  scene.add(sky);
  const { field, uncover } = landingField(
    voucherUrl,
    renderer.capabilities.getMaxAnisotropy(),
  );
  field.visible = false;
  // A white sheet in front of the lens hides the swap inside the clouds.
  const veil = new T.Mesh(
    new T.PlaneGeometry(9, 9),
    new T.MeshBasicMaterial({
      color: 0xf3f9ff,
      transparent: true,
      depthTest: false,
      fog: false,
    }),
  );
  veil.position.z = -1;
  veil.renderOrder = 99;
  camera.add(veil);
  scene.add(field, camera);
  const focus = new T.Vector3();
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const { smoothstep, smootherstep, lerp } = T.MathUtils;

  function cruising(t: number, unit: number) {
    const enter = smoothstep(t, 0, 0.74);
    const turn = smoothstep(t, 0.44, 3.38);
    const cruise = Math.max(0, t - 3.38);
    const dive = smoothstep(t, CUT - 2.6, CUT);
    camera.position.set(0, 0, (13.2 - 6 * enter + 2.35 * turn) / unit);
    camera.rotation.set(0, 0, 0);
    body.scale.setScalar(0.35 + enter * 0.65);
    body.rotation.order = "ZYX";
    body.rotation.y = -1.52 + turn * (0.91 + 0.1 * Math.sin(cruise * 0.32));
    body.rotation.x = 0.02 + turn * (0.435 + 0.125 * Math.sin(cruise * 0.61));
    body.rotation.z =
      0.12 + turn * (0.072 + 0.035 * Math.sin(cruise * 0.77)) - 0.42 * dive;
    body.position.set(
      0.43 * turn + 0.21 * Math.sin(cruise * 0.54),
      0.12 * Math.sin(cruise * 0.8) + 0.21 * turn - 1.1 * dive,
      0,
    );
  }

  function landing(t: number, unit: number) {
    const air = Math.min(1, (t - CUT) / (TOUCHDOWN - CUT));
    const roll = T.MathUtils.clamp(t - TOUCHDOWN, 0, PARKED - TOUCHDOWN);
    const left = PARKED - TOUCHDOWN - roll;
    const rest = (SPEED * left * left) / (2 * (PARKED - TOUCHDOWN));
    const aloft = 1 - air;
    body.scale.setScalar(1);
    body.position.set(
      PARK.x + Math.sin(aloft * 5) * aloft * 1.6,
      PARK.y + 13 * aloft * aloft,
      PARK.z + rest + SPEED * Math.max(0, TOUCHDOWN - t),
    );
    // Nose down on the glide, flare before contact, then settle on three wheels.
    const flare =
      smoothstep(air, 0.45, 0.95) * (1 - smoothstep(roll, 0.15, 1.2));
    body.rotation.order = "YZX";
    body.rotation.set(
      Math.sin(aloft * 6) * 0.16 * aloft,
      Math.PI / 2,
      -0.13 * (1 - smoothstep(air, 0.2, 0.8)) + 0.11 * flare,
    );
    const rise = smootherstep(t, RISE, LANDED);
    uncover(smoothstep(rise, 0.12, 0.6));
    const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const fit = Math.max(
      (CARD_W * 1.07) / (2 * half * camera.aspect),
      (CARD_H * 1.07) / (2 * half),
    );
    const near = 10.5 / unit;
    const distance = near * (fit / near) ** rise;
    const around = lerp(0.95, 0.5, smoothstep(t, CUT, PARKED)) * (1 - rise);
    const above = lerp(0.16, Math.PI / 2 - 0.0005, rise);
    focus.copy(body.position).lerp(new T.Vector3(), rise);
    camera.position
      .set(
        Math.sin(around) * Math.cos(above),
        Math.sin(above),
        Math.cos(around) * Math.cos(above),
      )
      .multiplyScalar(distance)
      .add(focus);
    camera.lookAt(focus);
    fog.near = distance + 25;
    fog.far = distance + 150;
  }

  return {
    draw(time: number) {
      const unit = Math.min(0.91, camera.aspect);
      const grounded = time >= CUT;
      field.visible = grounded;
      scene.fog = grounded ? fog : null;
      if (grounded) landing(time, unit);
      else cruising(time, unit);
      sun.target.position.copy(body.position);
      sun.position.set(4, 6, 3).multiplyScalar(3.5).add(body.position);
      veil.material.opacity =
        smoothstep(time, CUT - 1.3, CUT - 0.15) *
        (1 - smoothstep(time, CUT + 0.1, CUT + 1.2));
      veil.visible = veil.material.opacity > 0;
      // The propeller winds down over 2.4 s once the aircraft has stopped.
      const spool = T.MathUtils.clamp(time - PARKED, 0, 2.4);
      rotor.rotation.x =
        58 * (Math.min(time, PARKED) + spool - (spool * spool) / 4.8);
      renderer.render(scene, camera);
    },
    /** How far the aircraft has sunk into the clouds, 0 to 1. */
    dive: (time: number) => smoothstep(time, CUT - 2.6, CUT),
    dispose() {
      observer.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      sun.dispose();
      renderer.dispose();
    },
  };
}
