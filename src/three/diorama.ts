import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import type { FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MapCategory } from "../../shared/content";
import letters from "./sora-joverse.json";
import { GRID, RADIUS, THEMES } from "./themes";
import type { Prop, PropKind } from "./themes";

const DARK = new THREE.Color("#25252b");
const LIGHT = new THREE.Color("#e4e4e7");
const BUILD_TIME = 1.7;
const CAPACITY = 72;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function softDot(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Berkas cahaya memudar ke ujung atas. */
function fadeUp(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const y = geometry.getAttribute("position");
  const colors = new Float32Array(y.count * 3);
  for (let i = 0; i < y.count; i++) colors.fill(1 - y.getY(i), i * 3, i * 3 + 3);
  return geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

/** Bentuk setiap benda, dengan alas di y = 0 dan ukuran dasar satu blok. */
function propGeometries(): Record<PropKind, THREE.BufferGeometry> {
  const cone = (r: number, h: number, y: number) => new THREE.ConeGeometry(r, h, 7).translate(0, y + h / 2, 0);
  const stick = (r: number, h: number, y: number, tilt = 0, turn = 0) =>
    new THREE.CylinderGeometry(r * 0.45, r, h, 5).translate(0, h / 2, 0).rotateZ(tilt).rotateY(turn).translate(0, y, 0);
  const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.04).translate(0, 0.5, 0);
  return {
    pine: mergeGeometries([stick(0.16, 0.7, 0), cone(0.95, 1.3, 0.45), cone(0.72, 1.1, 1.2), cone(0.46, 1, 1.9)]),
    dead: mergeGeometries([stick(0.2, 2.6, 0, 0.06), stick(0.1, 1.3, 1.2, 0.9, 0.4), stick(0.09, 1.1, 1.6, -0.8, 1.7), stick(0.07, 0.9, 2, 0.7, 3.2)]),
    box,
    roof: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
    light: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    beacon: mergeGeometries([
      new THREE.CylinderGeometry(0.1, 0.1, 2.1, 6).translate(0, 1.05, 0),
      new THREE.OctahedronGeometry(0.44).translate(0, 2.5, 0),
    ].map((g) => (g.index ? g.toNonIndexed() : g))),
    beam: fadeUp(new THREE.CylinderGeometry(0.5, 0.06, 1, 24, 1, true).translate(0, 0.5, 0)),
  };
}

export interface Diorama {
  show: (category: MapCategory) => void;
  resize: () => void;
  /** 0 saat hero penuh di layar, 1 saat sudah tergulir habis. */
  setScroll: (progress: number) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

export interface DioramaOptions {
  category: MapCategory;
  /** Pusat maket di layar, 0..1. */
  center: () => { x: number; y: number; zoom: number };
  maxPixelRatio: number;
  onReady?: () => void;
  /** Dipanggil bila perangkat tidak sanggup, supaya halaman kembali ke gambar statis. */
  onTooSlow?: () => void;
  /** Langsung tampilkan bentuk jadi, untuk membuat gambar statis. */
  still?: boolean;
}

export function createDiorama(canvas: HTMLCanvasElement, options: DioramaOptions): Diorama {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 320);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.13;

  const moon = new THREE.DirectionalLight("#fff6ea", 6.2);
  moon.position.set(-25, 17, 3);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1536, 1536);
  Object.assign(moon.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 70 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.04;
  const rim = new THREE.DirectionalLight("#8fd6f5", 1.1);
  rim.position.set(16, 8, -24);
  scene.add(moon, rim);

  const model = new THREE.Group();
  scene.add(model);

  // Tanah: tutup bersudut halus yang menangkap cahaya, di atas batang kolom.
  const cells: { x: number; z: number; edge: number }[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const x = i - GRID / 2 + 0.5;
      const z = j - GRID / 2 + 0.5;
      const d = Math.hypot(x, z);
      if (d < RADIUS) cells.push({ x, z, edge: d / RADIUS });
    }
  }
  const metal = new THREE.MeshStandardMaterial({ metalness: 0.62, roughness: 0.42 });
  const caps = new THREE.InstancedMesh(new RoundedBoxGeometry(0.95, 0.5, 0.95, 2, 0.07).translate(0, -0.25, 0), metal, cells.length);
  const shafts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), metal, cells.length);
  caps.castShadow = caps.receiveShadow = shafts.castShadow = shafts.receiveShadow = true;
  caps.frustumCulled = shafts.frustumCulled = false;
  model.add(caps, shafts);

  // Alas maket dari logam bubut, dengan nama studio di tepinya.
  const steel = new THREE.MeshStandardMaterial({ color: "#1c1c21", metalness: 0.9, roughness: 0.36, envMap: env.texture, envMapIntensity: 0.35 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: "#f4f4f5", metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env.texture, envMapIntensity: 1.5 });
  const profile = [[0, -2.2], [16.4, -2.2], [17.6, -1.7], [17.9, -1.1], [17.9, -0.35], [17.5, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(profile, 128), steel);
  plinth.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(17.72, 0.13, 12, 160).rotateX(Math.PI / 2), chrome);
  ring.position.y = -0.12;
  model.add(plinth, ring);

  const sign = new THREE.Group();
  const font = new Font(letters as unknown as FontData);
  [..."JOVERSE"].forEach((char, i) => {
    const geometry = new TextGeometry(char, { font, size: 3.5, depth: 1, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 4 });
    geometry.computeBoundingBox();
    geometry.translate(-(geometry.boundingBox!.max.x + geometry.boundingBox!.min.x) / 2, -geometry.boundingBox!.min.y, 0);
    const letter = new THREE.Mesh(geometry, chrome);
    const angle = (i - 3) * 0.178;
    letter.position.set(Math.sin(angle) * 19.6, -3.9, Math.cos(angle) * 19.6);
    letter.rotation.set(-0.32, angle, 0, "YXZ");
    letter.castShadow = true;
    sign.add(letter);
  });
  if (!options.still) model.add(sign);

  const waterMaterial = new THREE.MeshPhysicalMaterial({ color: "#0c1a22", metalness: 0.35, roughness: 0.06, transparent: true, opacity: 0.9, envMap: env.texture, envMapIntensity: 0.6 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(RADIUS - 1.2, 64).rotateX(-Math.PI / 2), waterMaterial);
  water.receiveShadow = true;
  model.add(water);

  // Benda di atas tanah. Setiap jenis hanya satu draw call.
  const geometries = propGeometries();
  const glowTexture = softDot();
  const lit = new THREE.MeshBasicMaterial({ toneMapped: false });
  const materials: Record<PropKind, THREE.Material> = {
    pine: new THREE.MeshStandardMaterial({ color: "#6f6f7a", metalness: 0.45, roughness: 0.5, flatShading: true }),
    dead: new THREE.MeshStandardMaterial({ color: "#9a9aa5", metalness: 0.6, roughness: 0.4 }),
    box: new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.34 }),
    roof: new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.3, flatShading: true }),
    light: lit,
    beacon: lit,
    beam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  };
  const kinds = Object.keys(geometries) as PropKind[];
  const meshes = Object.fromEntries(
    kinds.map((kind) => {
      const mesh = new THREE.InstancedMesh(geometries[kind], materials[kind], CAPACITY);
      const solid = !["light", "beacon", "beam"].includes(kind);
      mesh.castShadow = mesh.receiveShadow = solid;
      mesh.frustumCulled = false;
      mesh.count = 0;
      // Siapkan warna instance sejak awal supaya shader tidak dikompilasi ulang.
      mesh.setColorAt(0, LIGHT);
      model.add(mesh);
      return [kind, mesh];
    })
  ) as unknown as Record<PropKind, THREE.InstancedMesh>;

  const glowGeometry = new THREE.BufferGeometry();
  glowGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(CAPACITY * 3), 3));
  glowGeometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(CAPACITY * 3), 3));
  const glows = new THREE.Points(
    glowGeometry,
    new THREE.PointsMaterial({ size: 7, map: glowTexture, vertexColors: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  glows.frustumCulled = false;
  model.add(glows);

  // Debu di udara; yang besar dan dekat kamera berperan sebagai bokeh.
  const dust = new THREE.Group();
  for (const [count, size, opacity, spread, near] of [[150, 0.22, 0.6, 46, 0], [16, 2.4, 0.07, 34, 22]]) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = Math.random() * 24 - 3;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.7 + near;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dust.add(new THREE.Points(geometry, new THREE.PointsMaterial({ size, map: glowTexture, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  if (!options.still) scene.add(dust);

  // Status bangun: setiap kolom bergerak dari bentuk lama ke bentuk baru.
  const from = new Float32Array(cells.length);
  const now = new Float32Array(cells.length);
  const to = new Float32Array(cells.length);
  const fromShade = new Float32Array(cells.length);
  const nowShade = new Float32Array(cells.length);
  const toShade = new Float32Array(cells.length);
  let waterFrom = 0;
  let waterTo = 0;
  let props: Prop[] = [];
  let nextProps: Prop[] = [];
  let ground: number[] = [];
  let clock = 0;
  let buildStart = 0;
  let building = false;
  const moonTo = new THREE.Color("#ffffff");

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const point = new THREE.Vector3();

  const placeProps = (list: Prop[], amount: (prop: Prop, i: number) => number) => {
    const used = Object.fromEntries(kinds.map((k) => [k, 0])) as Record<PropKind, number>;
    const glowAt = glowGeometry.getAttribute("position") as THREE.BufferAttribute;
    const glowColor = glowGeometry.getAttribute("color") as THREE.BufferAttribute;
    let glowCount = 0;
    list.forEach((prop, i) => {
      const s = amount(prop, i);
      const mesh = meshes[prop.kind];
      const index = used[prop.kind];
      if (index >= CAPACITY) return;
      used[prop.kind]++;
      const [sx, sy, sz] = prop.size ?? [1, 1, 1];
      dummy.position.set(prop.at[0], ground[i] + prop.at[1], prop.at[2]);
      dummy.rotation.set(0, prop.turn ?? 0, prop.tilt ? -prop.tilt : 0);
      dummy.scale.set(Math.max(0.0001, sx * s), Math.max(0.0001, sy * s), Math.max(0.0001, sz * s));
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color.set(prop.color ?? "#ffffff"));
      if ((prop.kind === "beacon" || (prop.kind === "light" && sz <= 0.6)) && glowCount < CAPACITY) {
        point.set(prop.at[0], ground[i] + prop.at[1] + (prop.kind === "beacon" ? 2.5 : sy / 2), prop.at[2] + (prop.kind === "light" ? 0.3 : 0));
        glowAt.setXYZ(glowCount, point.x, point.y, point.z);
        color.multiplyScalar(prop.kind === "beacon" ? s : s * 0.55);
        glowColor.setXYZ(glowCount++, color.r, color.g, color.b);
      }
    });
    for (const kind of kinds) {
      const mesh = meshes[kind];
      mesh.count = used[kind];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    glowGeometry.setDrawRange(0, glowCount);
    glowAt.needsUpdate = glowColor.needsUpdate = true;
  };

  const placeGround = () => {
    cells.forEach((cell, i) => {
      const h = now[i];
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(cell.x, h, cell.z);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 0;
      dummy.scale.y = Math.max(0.001, h - 0.3);
      dummy.updateMatrix();
      shafts.setMatrixAt(i, dummy.matrix);
      color.lerpColors(DARK, LIGHT, nowShade[i]);
      caps.setColorAt(i, color);
      shafts.setColorAt(i, color.multiplyScalar(0.7));
    });
    for (const mesh of [caps, shafts]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  };

  const groundAt = (list: Prop[], heights: Float32Array) =>
    list.map((p) => {
      // Papan dan dermaga memakai tinggi absolut agar tidak ikut turun ke dasar danau.
      let best = 0;
      let distance = Infinity;
      cells.forEach((c, i) => {
        const d = (c.x - p.at[0]) ** 2 + (c.z - p.at[2]) ** 2;
        if (d < distance) {
          distance = d;
          best = heights[i];
        }
      });
      return best < 0.6 ? 0 : best;
    });

  const startBuild = (category: MapCategory) => {
    const theme = THEMES[category];
    from.set(now);
    fromShade.set(nowShade);
    cells.forEach((c, i) => {
      // Dibulatkan ke setengah blok supaya terbaca sebagai susunan blok, bukan bukit halus.
      to[i] = Math.max(0.5, Math.round(theme.height(c.x, c.z) * 2) / 2);
      toShade[i] = theme.shade(c.x, c.z, to[i]);
    });
    waterFrom = water.position.y;
    waterTo = theme.water ?? 0.2;
    nextProps = theme.props;
    moonTo.set(theme.light);
    buildStart = clock;
    building = true;
  };

  /** Satu langkah pembangunan. t dalam detik sejak mulai. */
  const stepBuild = (t: number) => {
    cells.forEach((cell, i) => {
      const local = clamp01((t - 0.15 - cell.edge * 0.65) / 0.85);
      now[i] = from[i] + (to[i] - from[i]) * easeOutBack(local);
      nowShade[i] = fromShade[i] + (toShade[i] - fromShade[i]) * local;
    });
    placeGround();
    const w = easeInOut(clamp01(t / 1.2));
    water.position.y = waterFrom + (waterTo - waterFrom) * w;
    water.visible = water.position.y > 0.5;
    moon.color.lerp(moonTo, 0.1);

    if (t < 0.3) {
      placeProps(props, () => 1 - clamp01(t / 0.3));
    } else {
      if (props !== nextProps) {
        props = nextProps;
        ground = groundAt(props, to);
      }
      placeProps(props, (_, i) => {
        const local = clamp01((t - 0.75 - (i / props.length) * 0.75) / 0.5);
        return local === 0 ? 0 : easeOutBack(local);
      });
    }
    renderer.shadowMap.needsUpdate = true;
    if (t > BUILD_TIME + 0.4) building = false;
  };

  // Kamera
  let yaw = -0.42;
  let yawSpeed = 0;
  let scroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let easedX = 0;
  let easedY = 0;
  let easedScroll = 0;

  const aim = () => {
    const { zoom } = options.center();
    const distance = (76 / zoom) * (1 - easedScroll * 0.28);
    const angle = yaw + easedX * 0.14 + easedScroll * 0.7;
    const lift = 0.44 - easedY * 0.05 + easedScroll * 0.22;
    camera.position.set(Math.sin(angle) * Math.cos(lift) * distance, Math.sin(lift) * distance + 2, Math.cos(angle) * Math.cos(lift) * distance);
    camera.lookAt(0, options.still ? 4.6 : 2.4, 0);
    // Tulisan nama selalu berada di sisi yang menghadap pengunjung.
    sign.rotation.y = yaw;
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const { x, y } = options.center();
    camera.setViewOffset(width, height, (0.5 - x) * width, (0.5 - y) * height, width, height);
    camera.updateProjectionMatrix();
  };

  let pixelRatio = Math.min(devicePixelRatio, options.maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  resize();

  // Putar maket dengan menggeser mendatar. Gulir ke bawah tetap milik halaman.
  let dragging: number | null = null;
  const onDown = (e: PointerEvent) => {
    dragging = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    pointerX = (e.clientX / innerWidth) * 2 - 1;
    pointerY = (e.clientY / innerHeight) * 2 - 1;
    if (dragging === null) return;
    yawSpeed = -(e.clientX - dragging) * 0.005;
    yaw += yawSpeed;
    dragging = e.clientX;
  };
  const onUp = () => (dragging = null);
  canvas.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove, { passive: true });
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);

  let frame = 0;
  let last = 0;
  let running = false;
  let ready = false;
  let slowSince = 0;
  let slowFrames = 0;
  let checks = 0;

  const render = (dt: number) => {
    clock += dt;
    if (building) stepBuild(clock - buildStart);
    const k = 1 - Math.exp(-dt * 4);
    easedX += (pointerX - easedX) * k;
    easedY += (pointerY - easedY) * k;
    easedScroll += (scroll - easedScroll) * k * 1.6;
    if (dragging === null) {
      yawSpeed *= Math.exp(-dt * 3);
      yaw += yawSpeed + dt * 0.045;
    }
    model.position.y = Math.sin(clock * 0.7) * 0.35;
    dust.rotation.y = clock * 0.012;
    dust.position.y = Math.sin(clock * 0.25) * 1.2;
    aim();
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    const elapsed = last ? (time - last) / 1000 : 0.016;
    last = time;
    render(Math.min(elapsed, 0.05));
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
    // Turunkan ketajaman bertahap bila perangkat kewalahan, lalu menyerah ke gambar statis.
    slowSince += elapsed;
    slowFrames++;
    if (slowSince > 1.5) {
      const fps = slowFrames / slowSince;
      slowSince = slowFrames = 0;
      if (++checks > 1 && fps < 32) {
        if (pixelRatio > 0.8) {
          pixelRatio = Math.max(0.75, pixelRatio * 0.72);
          renderer.setPixelRatio(pixelRatio);
          resize();
        } else if (fps < 18) {
          setRunning(false);
          options.onTooSlow?.();
        }
      }
    }
  };

  const setRunning = (next: boolean) => {
    if (next === running) return;
    running = next;
    last = 0;
    if (next) frame = requestAnimationFrame(tick);
    else cancelAnimationFrame(frame);
  };

  cells.forEach((_, i) => (now[i] = 0.5));
  startBuild(options.category);
  if (options.still) {
    stepBuild(0.31);
    stepBuild(9);
    moon.color.copy(moonTo);
    aim();
    renderer.render(scene, camera);
  }

  return {
    show: (category) => {
      startBuild(category);
      if (options.still) {
        stepBuild(0.31);
        stepBuild(9);
        moon.color.copy(moonTo);
        aim();
        renderer.render(scene, camera);
      }
    },
    resize,
    setScroll: (progress) => (scroll = progress),
    setRunning,
    dispose: () => {
      setRunning(false);
      canvas.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      glowTexture.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
