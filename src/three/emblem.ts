import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute,
  Group, LineBasicMaterial, LineLoop, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, PointLight, RepeatWrapping, Scene, Shape,
  SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { ARM_LEFT, ARM_RIGHT, ringPoints, STAR, STAR_CENTER, THORN } from "./mark";
import type { Step } from "./mark";

/**
 * Lambang Joverse dalam bentuk 3D: bintang, dua lengan J, dan cincin dari logam batu abu-abu.
 * Latar kanvas transparan supaya menyatu dengan halaman.
 */
export interface Emblem {
  resize(size: number, pixelRatio: number): void;
  setPointer(x: number, y: number): void;
  setRunning(running: boolean): void;
  dispose(): void;
}
export interface EmblemOptions {
  onReady?: () => void;
  onTooSlow?: () => void;
}

/* ---------- Bentuk ---------- */

/** Piksel gambar logo ke satuan adegan, titik tengah lambang di 0,0. */
const SCALE = 1 / 305;
const px = (x: number) => (x - 845) * SCALE;
const py = (y: number) => (690 - y) * SCALE;

function outline(steps: Step[]): Shape {
  const s = new Shape();
  for (const step of steps) {
    if (step[0] === "M") s.moveTo(px(step[1]), py(step[2]));
    else if (step[0] === "L") s.lineTo(px(step[1]), py(step[2]));
    else if (step[0] === "Q") s.quadraticCurveTo(px(step[1]), py(step[2]), px(step[3]), py(step[4]));
  }
  return s;
}

function solid(shape: Shape, depth: number, bevel: number): BufferGeometry {
  return new ExtrudeGeometry(shape, {
    depth, curveSegments: 20, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1,
  }).translate(0, 0, -depth / 2);
}

/** Bintang bersegi: tiap sisi naik ke satu puncak di tengah, jadi cahayanya terbelah terang dan gelap. */
function star(height: number, back: number): BufferGeometry {
  const at: number[] = [], uv: number[] = [];
  const g = new BufferGeometry();
  const top: [number, number, number] = [px(STAR_CENTER[0]), py(STAR_CENTER[1]), height];
  const put = (...points: [number, number, number][]) => points.forEach((p) => (at.push(...p), uv.push(p[0], p[1])));
  STAR.forEach((from, i) => {
    const to = STAR[(i + 1) % STAR.length];
    const a: [number, number, number] = [px(from[0]), py(from[1]), 0], b: [number, number, number] = [px(to[0]), py(to[1]), 0];
    const a2: [number, number, number] = [a[0], a[1], back], b2: [number, number, number] = [b[0], b[1], back];
    const start = at.length / 3;
    put(top, b, a);
    g.addGroup(start, 3, 0);
    g.addGroup(start + 3, 9, 1);
    put(a, b, b2);
    put(a, b2, a2);
    put([top[0], top[1], back], a2, b2);
  });
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Garis terang di tepi muka, seperti kilau tepi di logo. */
function rimLine(points: Vector2[], z: number, material: LineBasicMaterial): LineLoop {
  return new LineLoop(new BufferGeometry().setFromPoints(points.map((p) => new Vector3(p.x, p.y, z))), material);
}

/* ---------- Permukaan ---------- */

/** Tekstur batu retak yang bisa diulang. Angkanya tetap, jadi hasilnya selalu sama dengan gambar diam. */
function stone(): CanvasTexture {
  const size = 256, cells = 4;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  const random = (x: number, y: number, n: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  const noise = (x: number, y: number, n: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
    const r = (dx: number, dy: number) => random(wrap(ix + dx, n), wrap(iy + dy, n), n);
    return MathUtils.lerp(MathUtils.lerp(r(0, 0), r(1, 0), u), MathUtils.lerp(r(0, 1), r(1, 1), u), w);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const grain = noise(u * 10, v * 10, 10) * 0.5 + noise(u * 28, v * 28, 28) * 0.3 + noise(u * 70, v * 70, 70) * 0.2;
      // Retakan: batas antara dua sel terdekat, sedikit digoyang supaya tidak lurus.
      const cx = u * cells + (noise(u * 14, v * 14, 14) - 0.5) * 0.45, cy = v * cells + (noise(u * 14 + 5, v * 14, 14) - 0.5) * 0.45;
      let near = 9, next = 9;
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const gx = Math.floor(cx) + i, gy = Math.floor(cy) + j;
          const d = Math.hypot(gx + random(wrap(gx, cells), wrap(gy, cells), 1) - cx, gy + random(wrap(gx, cells), wrap(gy, cells), 2) - cy);
          if (d < near) [near, next] = [d, near];
          else if (d < next) next = d;
        }
      }
      // Hanya sebagian batas sel yang benar-benar retak.
      const depth = MathUtils.smoothstep(noise(u * 6 + 3, v * 6, 6), 0.5, 0.75);
      const crack = 1 - (1 - MathUtils.smoothstep(next - near, 0, 0.035)) * depth;
      const value = (0.6 + grain * 0.4) * (0.4 + crack * 0.6) * 255;
      image.data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(0.55, 0.55);
  texture.anisotropy = 4;
  return texture;
}

/* ---------- Pantulan ---------- */

/** Ruang studio kecil: panel putih di ruang gelap yang terpantul di permukaan logam. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const wall = new Mesh(box, new MeshBasicMaterial({ color: "#0b0b0d", side: BackSide }));
  wall.scale.setScalar(20);
  room.add(wall);
  const panel = (power: number, at: [number, number, number], size: [number, number, number]) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color("#ffffff").multiplyScalar(power) }));
    m.position.set(...at);
    m.scale.set(...size);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, [3, 8, 4], [6, 2.4, 0.1]);
  panel(1.5, [1, 3, 9], [12, 5, 0.1]);
  panel(5, [8, 2, 4], [2, 7, 0.1]);
  panel(1.6, [-8, 1, 3], [2, 6, 0.1]);
  panel(5, [-6, 3, -6], [4, 7, 0.1]);
  panel(5, [7, -2, -6], [4, 6, 0.1]);
  panel(1.2, [0, -8, 3], [9, 2, 0.1]);
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((o) => o instanceof Mesh && (o.material as MeshBasicMaterial).dispose());
  box.dispose();
  return target;
}

/* ---------- Adegan ---------- */

export function createEmblem(canvas: HTMLCanvasElement, options: EmblemOptions = {}): Emblem {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const environment = studio(renderer);
  scene.environment = environment.texture;
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 0.5, 10.7);
  camera.lookAt(0, 0, 0);

  const key = new DirectionalLight("#ffffff", 2.6);
  key.position.set(4, 6, 6);
  const rim = new DirectionalLight("#ffffff", 4);
  rim.position.set(-5, 3, -5);
  // Cahaya dekat di kiri dan kanan bintang, supaya lengan terang di atas lalu menggelap ke bawah.
  const glow = [-1.5, 1.7].map((x) => {
    const lamp = new PointLight("#ffffff", 9, 6, 1.8);
    lamp.position.set(x, 1.7, 1.5);
    return lamp;
  });
  scene.add(key, rim, ...glow);

  const rock = stone();
  const face = new MeshStandardMaterial({ color: "#d9dbe0", metalness: 0.72, roughness: 0.36, map: rock, bumpMap: rock, bumpScale: 0.9 });
  const side = new MeshStandardMaterial({ color: "#2c2d31", metalness: 0.95, roughness: 0.28 });
  const dark = new MeshStandardMaterial({ color: "#85878f", metalness: 0.78, roughness: 0.4, map: rock, bumpMap: rock, bumpScale: 0.9 });
  const shine = new MeshStandardMaterial({ color: "#f4f5f8", metalness: 0.82, roughness: 0.28, map: rock, bumpMap: rock, bumpScale: 0.5 });
  const line = new LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 });
  const light = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 });

  const root = new Group();
  scene.add(root);

  const piece = (shape: Shape, depth: number, bevel: number, front: MeshStandardMaterial) => {
    const g = new Group();
    g.add(new Mesh(solid(shape, depth, bevel), [front, side]), rimLine(shape.getPoints(20), depth / 2 + 0.004, line));
    return g;
  };
  const hoop = piece(new Shape(ringPoints().map(([x, y]) => new Vector2(px(x), py(y)))), 0.3, 0.05, dark);
  hoop.position.z = -0.3;
  const thorn = piece(outline(THORN), 0.24, 0.03, face);
  const core = new Group();
  core.add(new Mesh(star(0.42, -0.3), [shine, side]), rimLine(STAR.map(([x, y]) => new Vector2(px(x), py(y))), 0.004, line));
  root.add(hoop, piece(outline(ARM_LEFT), 0.42, 0.055, face), piece(outline(ARM_RIGHT), 0.42, 0.055, face), thorn, core);

  /* Busur cahaya di belakang puncak bintang */
  const halo = new Group();
  const span = MathUtils.degToRad(150);
  for (const [radius, width] of [[2.43, 0.012], [2.62, 0.005]]) {
    const arc = new Mesh(new TorusGeometry(radius, width, 8, 120, span), light);
    arc.rotation.z = (Math.PI - span) / 2;
    halo.add(arc);
  }
  halo.position.set(0, py(835), -0.7);
  root.add(halo);

  /* ---------- Gerak ---------- */

  const pointer = new Vector2(), eased = new Vector2();
  let frame = 0, last = 0, time = 0, slow = 0, seen = 0, ready = false;

  function pose() {
    const float = Math.sin(time * 1.1);
    root.rotation.y = -0.3 + Math.sin(time * 0.45) * 0.22 + eased.x * 0.4;
    root.rotation.x = 0.06 - eased.y * 0.16;
    root.position.y = float * 0.05;
    core.position.z = 0.34 + (float + 1) * 0.05;
    thorn.position.set(Math.sin(time * 0.9) * 0.03, 0, 0.1);
    halo.rotation.z = Math.sin(time * 0.35) * 0.16;
  }

  function draw(now: number) {
    const raw = last ? now - last : 0;
    const dt = Math.min(0.05, raw / 1000);
    last = now;
    // Gambar pertama persis sama dengan gambar diam, jadi pergantiannya tidak terlihat.
    time += dt;
    eased.lerp(pointer, Math.min(1, dt * 4));
    pose();
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
    // Perangkat yang terus di bawah 24 fps kembali memakai gambar diam.
    if (raw > 0 && raw < 400 && ++seen > 30) {
      slow = MathUtils.clamp(slow + (raw > 42 ? 1 : -1), 0, 99);
      if (slow > 70) options.onTooSlow?.();
    }
  }
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    draw(now);
  };

  return {
    resize(size, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(size, size, false);
      pose();
      renderer.render(scene, camera);
    },
    setPointer(x, y) {
      pointer.set(x, y);
    },
    setRunning(running) {
      if (running === Boolean(frame)) return;
      if (running) {
        last = 0;
        frame = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((o) => (o instanceof Mesh || o instanceof LineLoop) && o.geometry.dispose());
      for (const m of [face, side, dark, shine, line, light]) m.dispose();
      rock.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
