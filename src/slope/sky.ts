import * as T from "three";

function panorama(dusk: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1536;
  const c = canvas.getContext("2d");
  if (!c) throw Error("Canvas unavailable");
  const sky = c.createLinearGradient(0, 0, 0, 590);
  sky.addColorStop(0, dusk ? "#554e99" : "#2174be");
  sky.addColorStop(0.58, dusk ? "#f19891" : "#78c9fa");
  sky.addColorStop(1, dusk ? "#ffdb98" : "#e6f9ff");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1024, 1536);
  const y = dusk ? 440 : 285;
  const glow = c.createRadialGradient(700, y, 50, 700, y, 290);
  glow.addColorStop(0, "#fffeceef");
  glow.addColorStop(1, "#fff8c200");
  c.fillStyle = glow;
  c.fillRect(0, 0, 1024, 650);
  c.fillStyle = "#fffef0";
  c.beginPath();
  c.arc(700, y, 53, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 32; i++) {
    c.fillStyle = "#fffaf236";
    c.beginPath();
    c.ellipse(
      180 + Math.sin(i * 37) * 168 + (i % 2) * 680,
      350 + Math.cos(i * 13) * 24 + (i % 2) * 47,
      35 + i * 2,
      4 + (i % 10),
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  const face = (color: string, ...points: number[]) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.fill();
  };
  for (let layer = 0; layer < 3; layer++) {
    const shade = (
      dusk
        ? ["#c78493", "#90688a", "#665d89"]
        : ["#a4c8eb", "#759ece", "#628abd"]
    )[layer];
    const sun = (
      dusk
        ? ["#ffd398", "#ffb483", "#e08f84"]
        : ["#eefaff", "#f9fdff", "#c0daf2"]
    )[layer];
    for (let i = -1; i < 8; i++) {
      const x = i * 165 + layer * 54,
        peak = 473 + layer * 82 + Math.sin(i * 18 + layer * 4) * 74;
      const base = peak + 270;
      face(
        shade,
        x - 300,
        base,
        x - 113,
        peak + 99,
        x - 84,
        peak + 91,
        x,
        peak,
        x + 85,
        peak + 77,
        x + 111,
        peak + 82,
        x + 304,
        base,
      );
      face(
        sun,
        x,
        peak,
        x + 85,
        peak + 77,
        x + 111,
        peak + 82,
        x + 304,
        base,
        x + 118,
        peak + 165,
        x + 95,
        peak + 152,
        x + 117,
        peak + 201,
        x + 12,
        peak + 84,
        x + 37,
        peak + 134,
        x - 26,
        peak + 69,
      );
      face(
        sun,
        x,
        peak,
        x - 84,
        peak + 91,
        x - 113,
        peak + 99,
        x - 185,
        peak + 179,
        x - 75,
        peak + 107,
        x - 82,
        peak + 124,
        x - 42,
        peak + 68,
      );
      face(shade, x, peak, x + 74, peak + 105, x + 33, peak + 66);
    }
  }
  const mist = c.createLinearGradient(0, 470, 0, 780);
  mist.addColorStop(0, "#ffffff00");
  mist.addColorStop(1, dusk ? "#ffcfba" : "#dcefff");
  c.fillStyle = mist;
  c.fillRect(0, 470, 1024, 1066);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function sky(scene: T.Scene, camera: T.PerspectiveCamera) {
  const day = panorama(false);
  scene.background = day;
  scene.add(camera);
  const sunset = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: panorama(true),
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  sunset.renderOrder = -10;
  sunset.position.z = -180;
  camera.add(sunset);
  return {
    update(amount: number) {
      sunset.visible = amount > 0;
      sunset.material.opacity = amount;
      const h = 360 * Math.tan((camera.fov * Math.PI) / 360);
      sunset.scale.set(h * camera.aspect, h, 1);
    },
    dispose: () => day.dispose(),
  };
}
