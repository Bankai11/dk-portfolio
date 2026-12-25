import * as THREE from "three";
import { KICK_CONTACT, addCelebrate, addHero, addKick, addRun, buildPlayer, restPose } from "./player";

/**
 * The 3D pitch. Everything is a pure function of scroll progress `t`
 * (0 = kick-off, SEGMENTS = ball in the net), so scrolling back rewinds it.
 * All geometry and textures are generated in code: there is nothing to download.
 */

export type SceneEvent = "kick" | "shot" | "bounce" | "land" | "net" | "goal";

export type SceneOptions = {
  /** How many scroll steps there are from kick-off to the goal. */
  segments: number;
  getProgress: () => number;
  /** Fired in time with the picture, so sounds can be hung on it. */
  onEvent?: (event: SceneEvent, strength: number) => void;
  reducedMotion: boolean;
  initials: string;
  shirtNumber: string;
  onReady?: () => void;
};

export type SceneHandle = { dispose: () => void };

const BALL_R = 0.11;
const GOAL_Z = -80;
const GOAL_W = 11;
const GOAL_H = 3.66;
const NET_DEPTH = 2.6;

// Where the ball rests at each stop. The first kick is the long one; the rest
// are spread evenly up to shooting range. Set once per scene by layoutStops().
let SEGMENTS = 10;
let STATION_X: number[] = [];
let STATION_Z: number[] = [];
function layoutStops(segments: number) {
  SEGMENTS = Math.max(3, Math.round(segments));
  const gap = 56 / (SEGMENTS - 2);
  STATION_X = [];
  STATION_Z = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const edge = i === 0 || i === SEGMENTS - 1;
    STATION_X.push(edge ? 0 : (i % 2 ? 1 : -1) * (0.7 + 0.7 * Math.abs(Math.sin(i * 1.9))));
    STATION_Z.push(i === 0 ? 0 : -12 - gap * (i - 1));
  }
}
const SHOT_TARGET = { x: 2.2, y: 1.5, z: GOAL_Z - 2.3 };

const COLORS = { jersey: 0x2c5bff, lime: 0xc8ff38 };

// How a segment's time (u = 0…1) is spent. The first one is longer before contact:
// he takes his foot off the ball, steps back and runs up.
const PREP = 0.42; // share of the first segment before the ball is away
const PREP_KICK_START = 0.45; // where in that preparation the strike itself begins
const KICK_SPAN = 0.22; // share of every other segment taken by the strike
const kickTiming = (i: number) => {
  const kickEnd = i === 0 ? PREP : KICK_SPAN;
  const contact = i === 0 ? PREP * (PREP_KICK_START + (1 - PREP_KICK_START) * KICK_CONTACT) : KICK_SPAN * KICK_CONTACT;
  return { kickEnd, contact };
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const rad = (deg: number) => (deg * Math.PI) / 180;

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- textures ---------- */

const PITCH_W = 64;
const PITCH_L = 110; // z from +24 (behind kick-off) to -86 (behind the goal)

function pitchTexture() {
  return canvasTexture(1024, 2048, (ctx) => {
    const sx = 1024 / PITCH_W;
    const sy = 2048 / PITCH_L;
    // mowing stripes
    for (let m = 0, band = 0; m < PITCH_L; m += 6.5, band++) {
      ctx.fillStyle = band % 2 ? "#1a6a2c" : "#22802f";
      ctx.fillRect(0, m * sy, 1024, 6.5 * sy + 1);
    }
    // grass grain
    for (let n = 0; n < 9000; n++) {
      ctx.fillStyle = n % 2 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(Math.random() * 1024, Math.random() * 2048, 2, 5);
    }
    // markings, drawn in metres. x: 0..64 (centre 32), y: 0 = far end.
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.86)";
    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.lineWidth = 0.16;
    const goalLine = 6; // z = -80
    const nearLine = 108; // z = +22
    const half = 57; // z = -29
    ctx.strokeRect(2, goalLine, 60, nearLine - goalLine);
    ctx.beginPath();
    ctx.moveTo(2, half);
    ctx.lineTo(62, half);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(32, half, 9.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(32, half, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeRect(32 - 20.15, goalLine, 40.3, 16.5);
    ctx.strokeRect(32 - 9.15, goalLine, 18.3, 5.5);
    ctx.beginPath();
    ctx.arc(32, goalLine + 11, 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, goalLine + 11, 9.15, 0.645, Math.PI - 0.645);
    ctx.stroke();
  });
}

function crowdTexture() {
  return canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = "#0a0f15";
    ctx.fillRect(0, 0, 512, 256);
    const palette = ["#2c3b52", "#40506b", "#6c7890", "#1f2a3a", "#8a93a6", "#c8ff38", "#2c5bff", "#d9d6cc"];
    for (let row = 0; row < 26; row++) {
      for (let col = 0; col < 86; col++) {
        const pick = Math.random();
        ctx.fillStyle = palette[pick > 0.96 ? 5 : pick > 0.9 ? 6 : Math.floor(Math.random() * 5)];
        ctx.globalAlpha = 0.35 + Math.random() * 0.5;
        ctx.fillRect(col * 6 + (row % 2) * 3, row * 10 + 2, 3.4, 4.4);
      }
    }
    ctx.globalAlpha = 1;
    const shade = ctx.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, "rgba(5,8,12,0.75)");
    shade.addColorStop(0.5, "rgba(5,8,12,0.1)");
    shade.addColorStop(1, "rgba(5,8,12,0.55)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 256);
  });
}

function boardTexture(text: string) {
  return canvasTexture(2048, 64, (ctx) => {
    ctx.fillStyle = "#0b1218";
    ctx.fillRect(0, 0, 2048, 64);
    ctx.fillStyle = "#c8ff38";
    ctx.fillRect(0, 0, 2048, 4);
    ctx.font = "700 34px Arial, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e9ecdf";
    let x = 20;
    while (x < 2048) {
      ctx.fillText(text, x, 36);
      x += ctx.measureText(text).width + 70;
    }
  });
}

function glowTexture(inner: string, outer: string) {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

function netTexture() {
  return canvasTexture(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, 64, 64);
  });
}

function skyTexture() {
  return canvasTexture(4, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#03050a");
    g.addColorStop(0.45, "#081220");
    g.addColorStop(0.62, "#10243a");
    g.addColorStop(1, "#0a1a16");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  });
}

/* ---------- ball ---------- */

function buildBall(detail: number) {
  const geo = new THREE.IcosahedronGeometry(BALL_R, detail);
  const pos = geo.getAttribute("position");
  const phi = (1 + Math.sqrt(5)) / 2;
  const patches: THREE.Vector3[] = [];
  for (const a of [-1, 1]) {
    for (const b of [-phi, phi]) {
      patches.push(new THREE.Vector3(0, a, b).normalize());
      patches.push(new THREE.Vector3(a, b, 0).normalize());
      patches.push(new THREE.Vector3(b, 0, a).normalize());
    }
  }
  const colors = new Float32Array(pos.count * 3);
  const centroid = new THREE.Vector3();
  const limit = Math.cos(0.37);
  for (let f = 0; f < pos.count; f += 3) {
    centroid.set(0, 0, 0);
    for (let v = 0; v < 3; v++) {
      centroid.x += pos.getX(f + v);
      centroid.y += pos.getY(f + v);
      centroid.z += pos.getZ(f + v);
    }
    centroid.normalize();
    const dark = patches.some((p) => p.dot(centroid) > limit);
    const c = dark ? 0.03 : 0.95;
    for (let v = 0; v < 3; v++) colors.set([c, c, c], (f + v) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
}

/* ---------- world ---------- */

function buildWorld(scene: THREE.Scene, maxAniso: number) {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const pitchMap = track(pitchTexture());
  pitchMap.anisotropy = maxAniso;
  const pitch = new THREE.Mesh(
    track(new THREE.PlaneGeometry(PITCH_W, PITCH_L)),
    track(new THREE.MeshStandardMaterial({ map: pitchMap, roughness: 1 })),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.z = 24 - PITCH_L / 2;
  scene.add(pitch);

  const apron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(500, 500)),
    track(new THREE.MeshStandardMaterial({ color: 0x0d2a18, roughness: 1 })),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, -0.03, -30);
  scene.add(apron);

  // stands
  const crowd = track(crowdTexture());
  crowd.wrapS = crowd.wrapT = THREE.RepeatWrapping;
  crowd.repeat.set(9, 2);
  const crowdMat = track(new THREE.MeshBasicMaterial({ map: crowd, color: 0xb8c4d8 }));
  const standGeo = track(new THREE.PlaneGeometry(150, 22));
  for (const side of [-1, 1]) {
    const stand = new THREE.Mesh(standGeo, crowdMat);
    stand.position.set(side * 47, 8.5, -30);
    stand.rotation.y = -side * (Math.PI / 2);
    stand.rotateX(-0.5);
    scene.add(stand);
  }
  const endStand = new THREE.Mesh(standGeo, crowdMat);
  endStand.position.set(0, 8.5, -103);
  endStand.rotateX(-0.5);
  scene.add(endStand);

  // advertising boards
  const boardMap = track(boardTexture("DK 11   ·   AI ENGINEER   ·   BACKEND SYSTEMS   ·   LLM APPLICATIONS   ·"));
  boardMap.wrapS = THREE.RepeatWrapping;
  boardMap.repeat.set(2, 1);
  boardMap.anisotropy = maxAniso;
  const boardMat = track(new THREE.MeshBasicMaterial({ map: boardMap }));
  const sideBoard = track(new THREE.PlaneGeometry(108, 1.1));
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(sideBoard, boardMat);
    board.position.set(side * 33.5, 0.55, -30);
    board.rotation.y = -side * (Math.PI / 2);
    scene.add(board);
  }
  const endBoard = new THREE.Mesh(track(new THREE.PlaneGeometry(67, 1.1)), boardMat);
  endBoard.position.set(0, 0.55, -87.5);
  scene.add(endBoard);

  // floodlights
  const glow = track(glowTexture("rgba(235,244,255,0.95)", "rgba(235,244,255,0)"));
  const glowMat = track(
    new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }),
  );
  const poleMat = track(new THREE.MeshBasicMaterial({ color: 0x1b2430 }));
  const lampMat = track(new THREE.MeshBasicMaterial({ color: 0xf4f8ff, fog: false }));
  const poleGeo = track(new THREE.CylinderGeometry(0.35, 0.5, 30, 8));
  const lampGeo = track(new THREE.BoxGeometry(7, 3.2, 0.6));
  for (const [x, z] of [[-43, -4], [43, -4], [-43, -74], [43, -74]]) {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 15, z);
    scene.add(pole);
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(x, 30.5, z);
    lamp.lookAt(0, 0, -38);
    scene.add(lamp);
    const sprite = new THREE.Sprite(glowMat);
    sprite.position.set(x * 0.985, 30.5, z);
    sprite.scale.setScalar(26);
    scene.add(sprite);
  }

  // goal
  const goal = new THREE.Group();
  goal.position.set(0, 0, GOAL_Z);
  const postMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8a8a8a, roughness: 0.4 }));
  const postGeo = track(new THREE.CylinderGeometry(0.09, 0.09, GOAL_H, 12));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set((side * GOAL_W) / 2, GOAL_H / 2, 0);
    goal.add(post);
  }
  const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, GOAL_W + 0.18, 12)), postMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = GOAL_H;
  goal.add(bar);

  const makeNet = (w: number, h: number, segW = 1, segH = 1) => {
    const map = track(netTexture());
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(w / 0.32, h / 0.32);
    map.anisotropy = maxAniso;
    return new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, h, segW, segH)),
      track(new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })),
    );
  };
  const netBack = makeNet(GOAL_W, GOAL_H, 26, 10);
  netBack.position.set(0, GOAL_H / 2, -NET_DEPTH);
  goal.add(netBack);
  const netTop = makeNet(GOAL_W, NET_DEPTH);
  netTop.rotation.x = Math.PI / 2;
  netTop.position.set(0, GOAL_H, -NET_DEPTH / 2);
  goal.add(netTop);
  for (const side of [-1, 1]) {
    const netSide = makeNet(NET_DEPTH, GOAL_H);
    netSide.rotation.y = Math.PI / 2;
    netSide.position.set((side * GOAL_W) / 2, GOAL_H / 2, -NET_DEPTH / 2);
    goal.add(netSide);
  }
  scene.add(goal);

  // landing rings, one per stop
  const ringGeo = track(new THREE.RingGeometry(0.5, 0.62, 48));
  const rings: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let i = 1; i < SEGMENTS; i++) {
    const ring = new THREE.Mesh(
      ringGeo,
      track(new THREE.MeshBasicMaterial({ color: COLORS.lime, transparent: true, opacity: 0.3, depthWrite: false })),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(STATION_X[i], 0.02, STATION_Z[i]);
    scene.add(ring);
    rings.push(ring);
  }

  // soft contact shadows
  const shadowMap = track(glowTexture("rgba(0,0,0,0.6)", "rgba(0,0,0,0)"));
  const shadowGeo = track(new THREE.PlaneGeometry(1, 1));
  const makeShadow = () => {
    const mesh = new THREE.Mesh(
      shadowGeo,
      track(new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.015;
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  };

  return { netBack, rings, ballShadow: makeShadow(), playerShadow: makeShadow(), disposables };
}

/* ---------- camera rigs ---------- */

type Rig = { off: [number, number, number]; yaw: number; pitch: number; sx: number; sy: number; fov: number };

// yaw: degrees to the left of straight down the pitch. pitch: degrees downward.
// sx / sy: slide the whole picture sideways / vertically (fraction of the viewport)
// so the action sits clear of the text panels.
const RIGS: Record<"hero" | "travel" | "goal", { wide: Rig; tall: Rig }> = {
  hero: {
    wide: { off: [1.2, 1.35, 4.5], yaw: 26, pitch: 3, sx: 0, sy: 0, fov: 42 },
    tall: { off: [0.75, 1.5, 4.7], yaw: 3, pitch: 8, sx: 0, sy: -0.21, fov: 60 },
  },
  travel: {
    wide: { off: [2.2, 2.6, 7.5], yaw: 7.6, pitch: 15.6, sx: 0, sy: 0, fov: 42 },
    tall: { off: [0.6, 2.2, 9], yaw: 2, pitch: 8, sx: 0, sy: 0.18, fov: 60 },
  },
  goal: {
    wide: { off: [2.5, 2.0, 6.8], yaw: 9, pitch: 9, sx: 0, sy: 0, fov: 42 },
    tall: { off: [0.7, 2.0, 8.2], yaw: 2, pitch: 5, sx: 0, sy: 0.18, fov: 60 },
  },
};

const mixRig = (a: Rig, b: Rig, k: number): Rig => ({
  off: [lerp(a.off[0], b.off[0], k), lerp(a.off[1], b.off[1], k), lerp(a.off[2], b.off[2], k)],
  yaw: lerp(a.yaw, b.yaw, k),
  pitch: lerp(a.pitch, b.pitch, k),
  sx: lerp(a.sx, b.sx, k),
  sy: lerp(a.sy, b.sy, k),
  fov: lerp(a.fov, b.fov, k),
});

/* ---------- the scene ---------- */

export function createPitchScene(canvas: HTMLCanvasElement, options: SceneOptions): SceneHandle {
  layoutStops(options.segments);
  const nav = navigator as Navigator & { deviceMemory?: number };
  const modest = (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !modest || (window.devicePixelRatio || 1) < 2,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const sky = skyTexture();
  scene.background = sky;
  scene.fog = new THREE.FogExp2(0x0a1622, 0.0058);

  scene.add(new THREE.HemisphereLight(0xf0f2ea, 0x24482a, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(12, 30, 14);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fb0ff, 1.1);
  rim.position.set(-14, 12, -22);
  scene.add(rim);

  const world = buildWorld(scene, renderer.capabilities.getMaxAnisotropy());
  // The holder squashes along the world axes; the ball inside it spins.
  const ball = buildBall(modest ? 5 : 8);
  const ballHolder = new THREE.Group();
  ballHolder.add(ball);
  scene.add(ballHolder);
  const player = buildPlayer(options.initials, options.shirtNumber);
  scene.add(player.root);
  const pose = restPose();

  // a flash where boot meets ball
  const flashMap = glowTexture("rgba(255,255,255,1)", "rgba(200,255,56,0)");
  const flash = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: flashMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }),
  );
  flash.visible = false;
  scene.add(flash);

  // net bulge bookkeeping
  const netPos = world.netBack.geometry.getAttribute("position") as THREE.BufferAttribute;
  let lastBulge = -1;

  // confetti
  const CONFETTI = 170;
  const confettiGeo = new THREE.BufferGeometry();
  const confettiPos = new Float32Array(CONFETTI * 3);
  const confettiCol = new Float32Array(CONFETTI * 3);
  const confettiVel = new Float32Array(CONFETTI * 3);
  const palette = [new THREE.Color(COLORS.lime), new THREE.Color(0xffffff), new THREE.Color(COLORS.jersey)];
  for (let n = 0; n < CONFETTI; n++) {
    const c = palette[n % palette.length];
    confettiCol.set([c.r, c.g, c.b], n * 3);
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 5;
    confettiVel.set([Math.cos(angle) * speed, 5 + Math.random() * 7, Math.sin(angle) * speed * 0.6 + 2.5], n * 3);
  }
  confettiGeo.setAttribute("position", new THREE.BufferAttribute(confettiPos, 3));
  confettiGeo.setAttribute("color", new THREE.BufferAttribute(confettiCol, 3));
  const confettiMat = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, depthWrite: false });
  const confetti = new THREE.Points(confettiGeo, confettiMat);
  confetti.frustumCulled = false;
  confetti.visible = false;
  scene.add(confetti);
  let confettiAge = -1;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  let width = 1;
  let height = 1;

  // Resolution follows the device: `quality` drops when frames run slow and creeps back when there is room.
  let quality = modest ? 0.8 : 1;
  let appliedRatio = 0;
  let sizeDirty = true;
  const resize = () => {
    if (!sizeDirty) return;
    sizeDirty = false;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const ratio = Math.max(0.6, Math.min(window.devicePixelRatio || 1, w < 720 ? 1.75 : 2) * quality);
    if (w === width && h === height && ratio === appliedRatio) return;
    width = w;
    height = h;
    appliedRatio = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  };
  const markDirty = () => {
    sizeDirty = true;
  };
  window.addEventListener("resize", markDirty);
  window.addEventListener("orientationchange", markDirty);
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(markDirty);
  observer?.observe(canvas);

  const standOf = (j: number): [number, number] =>
    j < SEGMENTS ? [STATION_X[j] - 0.12, STATION_Z[j] + 0.42] : [STATION_X[SEGMENTS - 1] + 0.7, STATION_Z[SEGMENTS - 1] - 4.5];
  // Kick-off: he stands turned to the side with his right boot resting on the ball.
  const HERO_YAW = -0.6;
  const HERO_STAND: [number, number] = [
    STATION_X[0] - (0.095 * Math.cos(HERO_YAW) - 0.42 * Math.sin(HERO_YAW)),
    STATION_Z[0] + (0.095 * Math.sin(HERO_YAW) + 0.42 * Math.cos(HERO_YAW)),
  ];
  // …then steps back to here before running up.
  const RUNUP: [number, number] = [STATION_X[0] - 0.75, STATION_Z[0] + 2.1];

  const bounce = (s: number, h: number) => {
    const arc = (a: number, b: number, peak: number) => {
      const k = (s - a) / (b - a);
      return peak * 4 * k * (1 - k);
    };
    if (s < 0.62) return arc(0, 0.62, h);
    if (s < 0.86) return arc(0.62, 0.86, h * 0.22);
    return arc(0.86, 1, h * 0.05);
  };

  const camPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const update = (t: number, time: number, dt: number) => {
    const i = Math.min(Math.floor(t), SEGMENTS - 1);
    const u = t - i;
    const first = i === 0;
    const last = i === SEGMENTS - 1;
    const { kickEnd, contact } = kickTiming(i);
    const live = options.reducedMotion ? 0 : 1;

    /* ball */
    let bx = STATION_X[i];
    let bz = STATION_Z[i];
    let by = 0;
    let bulge = 0;
    if (!last) {
      const tau = clamp01((u - contact) / (0.84 - contact));
      const s = 1 - (1 - tau) * (1 - tau);
      bx = lerp(STATION_X[i], STATION_X[i + 1], s);
      bz = lerp(STATION_Z[i], STATION_Z[i + 1], s);
      by = bounce(s, first ? 3 : 0.9);
    } else {
      const tau = clamp01((u - contact) / (0.5 - contact));
      const s = 1 - Math.pow(1 - tau, 1.4);
      bulge = Math.sin(Math.PI * clamp01((u - 0.5) / 0.24));
      const drop = clamp01((u - 0.5) / 0.3);
      bx = lerp(STATION_X[i], SHOT_TARGET.x, s);
      bz = lerp(STATION_Z[i], SHOT_TARGET.z, s) - bulge * 0.55 + drop * 0.5;
      by = (lerp(0, SHOT_TARGET.y, s) + 0.9 * 4 * s * (1 - s)) * (1 - drop * drop);
    }
    // the ball flattens for an instant as it is struck, and a flash marks the contact
    const sinceHit = u - contact;
    const hit = sinceHit >= 0 && sinceHit < 0.07 ? 1 - sinceHit / 0.07 : 0;
    const squash = hit * hit * (first || last ? 0.3 : 0.2);
    ballHolder.position.set(bx, BALL_R + by, bz);
    ballHolder.scale.set(1 + squash * 0.5, 1 + squash * 0.5, 1 - squash);
    ball.rotation.set(bz / (BALL_R * 3), 0, -bx / (BALL_R * 3));
    flash.visible = hit > 0 && !options.reducedMotion;
    if (flash.visible) {
      flash.position.set(STATION_X[i], BALL_R + 0.02, STATION_Z[i]);
      flash.scale.setScalar(0.35 + (1 - hit) * (first || last ? 1.5 : 1));
      flash.material.opacity = hit * 0.85;
    }
    const shadowScale = 0.42 + by * 0.16;
    world.ballShadow.position.set(bx, 0.016, bz);
    world.ballShadow.scale.set(shadowScale, shadowScale, 1);
    world.ballShadow.material.opacity = 0.9 / (1 + by * 0.9);

    if (bulge !== lastBulge) {
      lastBulge = bulge;
      const cx = SHOT_TARGET.x;
      const cy = SHOT_TARGET.y - GOAL_H / 2;
      for (let v = 0; v < netPos.count; v++) {
        const dx = netPos.getX(v) - cx;
        const dy = netPos.getY(v) - cy;
        netPos.setZ(v, -bulge * 0.95 * Math.exp(-(dx * dx + dy * dy) / 2.2));
      }
      netPos.needsUpdate = true;
    }

    /* player: where he is */
    const from = standOf(i);
    const to = standOf(i + 1);
    let px = from[0];
    let pz = from[1];
    let yaw = 0;
    let kick = -1;
    let runAmt = 0;
    let phase = 0;
    let heroIdle = 0;
    if (u < kickEnd) {
      kick = u / kickEnd;
      if (first) {
        // foot off the ball → two steps back → run-up → strike
        const prep = kick;
        const back = smoothstep(0.02, 0.3, prep);
        const charge = smoothstep(0.3, 0.64, prep);
        px = lerp(lerp(HERO_STAND[0], RUNUP[0], back), from[0], charge);
        pz = lerp(lerp(HERO_STAND[1], RUNUP[1], back), from[1], charge);
        yaw = lerp(HERO_YAW, 0, smoothstep(0, 0.26, prep)) + Math.atan2(-(from[0] - RUNUP[0]), -(from[1] - RUNUP[1])) * Math.sin(Math.PI * charge);
        runAmt = Math.sin(Math.PI * back) * 0.4 + Math.sin(Math.PI * charge) * 0.9;
        phase = -back * Math.PI * 3 + charge * Math.PI * 3;
        heroIdle = 1 - smoothstep(0, 0.12, prep);
        kick = (prep - PREP_KICK_START) / (1 - PREP_KICK_START);
      }
    } else {
      const q = (u - kickEnd) / (1 - kickEnd);
      const m = smoothstep(0, 1, q);
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      px = from[0] + dx * m;
      pz = from[1] + dz * m;
      runAmt = Math.min(1, Math.sin(Math.PI * q) * 2.4);
      phase = ((Math.hypot(dx, dz) * m) / 2.3) * Math.PI * 2;
      yaw = Math.atan2(-dx, -dz) * runAmt;
    }
    const celebrate = last ? smoothstep(0.55, 0.85, u) : 0;
    yaw += celebrate * -2.5;

    /* player: his pose */
    restPose(pose);
    const breath = Math.sin(time * 1.6) * live;
    pose.spineX += breath * 0.014;
    pose.bodyY += breath * 0.005;
    pose.shLz -= breath * 0.012;
    pose.shRz += breath * 0.012;
    if (heroIdle > 0) addHero(pose, heroIdle);
    if (runAmt > 0) addRun(pose, phase, Math.min(1, runAmt));
    if (kick > 0) addKick(pose, kick, first || last ? 1 : 0.78);
    if (celebrate > 0) addCelebrate(pose, celebrate, Math.abs(Math.sin(time * 5.2)) * live);

    player.root.position.set(px, 0, pz);
    player.root.rotation.y = yaw;
    player.apply(pose);
    world.playerShadow.position.set(px + Math.sin(yaw) * pose.bodyZ, 0.014, pz + Math.cos(yaw) * pose.bodyZ);
    const shadowSize = 1.15 - pose.bodyY * 1.2;
    world.playerShadow.scale.set(shadowSize, shadowSize, 1);

    /* rings glow when the ball is on them */
    for (let r = 0; r < world.rings.length; r++) {
      const near = 1 - clamp01(Math.abs(t - (r + 1)) * 2);
      world.rings[r].material.opacity = 0.16 + near * 0.6;
      const pulse = 1 + near * 0.08 * Math.sin(time * 4) * live;
      world.rings[r].scale.set(pulse, pulse, 1);
    }

    /* confetti */
    if (t > SEGMENTS - 0.5 && !options.reducedMotion) {
      if (confettiAge < 0) confettiAge = 0;
      confettiAge += dt;
      confetti.visible = confettiAge < 4.5;
      if (confetti.visible) {
        const a = confettiAge;
        for (let n = 0; n < CONFETTI; n++) {
          const o = n * 3;
          const drag = 1 - Math.exp(-a * 1.4);
          confettiPos[o] = SHOT_TARGET.x * 0.4 + (confettiVel[o] * drag) / 1.4;
          confettiPos[o + 1] = Math.max(0.03, 2.4 + (confettiVel[o + 1] * drag) / 1.4 - 1.6 * a * a * 0.5 - a * 0.8);
          confettiPos[o + 2] = GOAL_Z + 1 + (confettiVel[o + 2] * drag) / 1.4;
        }
        confettiGeo.getAttribute("position").needsUpdate = true;
        confettiMat.opacity = clamp01(4.5 - a);
      }
    } else {
      confettiAge = -1;
      confetti.visible = false;
    }

    /* camera */
    const aspect = width / height;
    const wide = smoothstep(0.75, 1.25, aspect);
    const wHero = 1 - smoothstep(0.05, 0.6, t);
    const wGoal = smoothstep(SEGMENTS - 0.65, SEGMENTS - 0.1, t);
    const wTravel = Math.max(0, 1 - wHero - wGoal);

    // travel anchor: between player and ball, but never dragged far from the player
    let ax = bx - px;
    let az = bz - pz;
    const gap = Math.hypot(ax, az);
    const reach = Math.min(gap, 5) / (gap || 1);
    ax = px + ax * reach * 0.5;
    az = pz + az * reach * 0.5;
    const ay = by * 0.35 * (1 - wGoal);

    let cx = 0, cy = 0, cz = 0, cyaw = 0, cpitch = 0, csx = 0, csy = 0, cfov = 0;
    const add = (name: keyof typeof RIGS, weight: number, x: number, y: number, z: number) => {
      if (weight <= 0) return;
      const rig = mixRig(RIGS[name].tall, RIGS[name].wide, wide);
      cx += (x + rig.off[0]) * weight;
      cy += (y + rig.off[1]) * weight;
      cz += (z + rig.off[2]) * weight;
      cyaw += rig.yaw * weight;
      cpitch += rig.pitch * weight;
      csx += rig.sx * weight;
      csy += rig.sy * weight;
      cfov += rig.fov * weight;
    };
    add("hero", wHero, HERO_STAND[0], 0, HERO_STAND[1]);
    add("travel", wTravel, ax, ay, az);
    add("goal", wGoal, px, 0, pz);

    camPos.set(cx, cy, cz);
    const yawR = rad(cyaw);
    const pitchR = rad(cpitch);
    camDir.set(-Math.sin(yawR) * Math.cos(pitchR), -Math.sin(pitchR), -Math.cos(yawR) * Math.cos(pitchR));
    camLook.copy(camPos).addScaledVector(camDir, 10);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    camera.fov = cfov;
    camera.aspect = aspect;
    camera.setViewOffset(width, height, csx * width, csy * height, width, height);
  };

  // Report the moments worth a sound as progress moves forward past them.
  const emitEvents = (from: number, to: number) => {
    const emit = options.onEvent;
    if (!emit || to <= from || to - from > 1) return;
    for (let i = Math.floor(from); i <= Math.min(Math.floor(to), SEGMENTS - 1); i++) {
      const first = i === 0;
      const { contact } = kickTiming(i);
      const flight = 0.84 - contact;
      const marks: [number, SceneEvent, number][] =
        i === SEGMENTS - 1
          ? [[contact, "shot", 1], [0.5, "net", 1], [0.56, "goal", 1]]
          : [
              [contact, "kick", first ? 1 : 0.55],
              [contact + 0.3836 * flight, "bounce", first ? 1 : 0.5],
              [contact + 0.6258 * flight, "bounce", first ? 0.5 : 0.25],
              [0.84, "land", 1],
            ];
      for (const [u, name, strength] of marks) {
        if (i + u > from && i + u <= to) emit(name, strength);
      }
    }
  };

  let raf = 0;
  let running = true;
  let smoothT = options.getProgress();
  let lastTime = performance.now();
  let ready = false;

  let lastRaf = lastTime;
  let pace = 16; // smoothed milliseconds between frames
  let slow = 0;
  let quick = 0;
  let raises = 0;
  let tick = 0;
  let contextLost = false;

  const frame = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (contextLost) return;

    // Watch the frame pace and trade resolution for smoothness.
    const gap = now - lastRaf;
    lastRaf = now;
    if (ready && gap < 120) {
      pace += (gap - pace) * 0.1;
      slow = pace > 24 ? slow + 1 : 0;
      quick = pace < 13 ? quick + 1 : 0;
      if (slow > 24 && quality > 0.5) {
        quality = Math.max(0.5, quality * 0.82);
        slow = 0;
        pace = 16;
        sizeDirty = true;
      } else if (quick > 240 && quality < 1 && raises < 2) {
        quality = Math.min(1, quality * 1.12);
        quick = 0;
        raises++;
        sizeDirty = true;
      }
    }

    const target = Math.min(SEGMENTS, Math.max(0, options.getProgress()));
    // Nothing is moving but his breathing: every other frame is plenty.
    const idle = ready && target === smoothT && confettiAge < 0 && !sizeDirty;
    if (idle && ++tick % 2) return;

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    resize();
    const before = smoothT;
    smoothT += (target - smoothT) * (1 - Math.exp(-dt * (options.reducedMotion ? 16 : 7)));
    if (Math.abs(target - smoothT) < 0.0004) smoothT = target;
    emitEvents(before, smoothT);
    update(smoothT, now / 1000, dt);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
  };

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      lastTime = lastRaf = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  // Phones drop the graphics context when memory is tight; pick up again when it returns.
  const onContextLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
    sizeDirty = true;
    lastTime = lastRaf = performance.now();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      window.removeEventListener("resize", markDirty);
      window.removeEventListener("orientationchange", markDirty);
      observer?.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
          const map = (m as THREE.MeshBasicMaterial).map;
          if (map) map.dispose();
          m.dispose();
        }
      });
      for (const item of world.disposables) item.dispose();
      sky.dispose();
      renderer.dispose();
    },
  };
}
