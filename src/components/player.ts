import * as THREE from "three";

/**
 * The footballer: a stylised figure built from shaped primitives (no model file),
 * plus the pose library that animates him. He faces -Z, so his right side is +X.
 */

export const KIT = {
  skin: 0x7d4e30,
  skinShade: 0x64391f,
  lips: 0x4a2418,
  hair: 0x0b0b0d,
  fade: 0x1c1b1f,
  jersey: "#2c5bff",
  jerseyDark: "#1c3fc6",
  trim: "#c8ff38",
  shorts: 0xf3f2ec,
  socks: 0xf3f2ec,
  boots: 0xc8ff38,
  sole: 0x14161a,
};

/* ---------- pose ---------- */

const CHANNELS = [
  "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR",
  "shLx", "shLz", "shRx", "shRz", "elL", "elR", "elLz", "elRz",
  "spineX", "spineY", "headX", "headY", "pelvisY", "bodyY", "bodyZ", "roll",
] as const;
type Channel = (typeof CHANNELS)[number];
export type Pose = Record<Channel, number>;

// Sign conventions: hip/shoulder x > 0 swings the limb forward; knee < 0 bends it;
// ankle < 0 points the toe; shoulder z abducts (right arm +, left arm -);
// spineX < 0 leans forward; roll > 0 leans to his left; bodyZ < 0 moves him forward.
const REST: Pose = {
  hipL: 0, hipR: 0, kneeL: -0.05, kneeR: -0.05, ankleL: 0, ankleR: 0,
  shLx: 0.04, shLz: -0.1, shRx: 0.04, shRz: 0.1, elL: 0.2, elR: 0.2, elLz: 0, elRz: 0,
  spineX: 0, spineY: 0, headX: 0, headY: 0, pelvisY: 0, bodyY: 0, bodyZ: 0, roll: 0,
};

export const restPose = (into: Pose = { ...REST }) => Object.assign(into, REST);

/** Right-footed strike, as offsets from rest. `t` runs 0 → 1 across the kick. */
const KICK_KEYS: { t: number; p: Partial<Pose> }[] = [
  { t: 0, p: {} },
  // step in: plant leg reaches forward, kicking leg trails
  { t: 0.18, p: { hipL: 0.45, kneeL: -0.35, hipR: -0.35, kneeR: -0.5, spineX: -0.1, shLx: -0.3, shRx: 0.4, bodyY: -0.02 } },
  // backswing: heel to backside, chest over the ball, left arm thrown wide
  {
    t: 0.42,
    p: {
      hipL: 0.12, kneeL: -0.38, hipR: -1.05, kneeR: -1.75, ankleR: -0.5,
      spineX: -0.22, spineY: 0.42, pelvisY: 0.25, headX: -0.3,
      shLx: 0.35, shLz: -1.15, elL: 0.3, shRx: -0.95, shRz: 0.25, elR: 0.5,
      bodyY: -0.07, roll: 0.1,
    },
  },
  // downswing: thigh drives forward while the knee stays cocked
  {
    t: 0.56,
    p: {
      hipL: 0.05, kneeL: -0.42, hipR: -0.15, kneeR: -1.55, ankleR: -0.55,
      spineX: -0.16, spineY: 0.2, pelvisY: 0.05, headX: -0.35,
      shLx: 0.1, shLz: -1.2, shRx: -0.5, bodyY: -0.08, roll: 0.14,
    },
  },
  // contact: the lower leg whips through, laces on the ball
  {
    t: 0.64,
    p: {
      hipL: -0.08, kneeL: -0.3, hipR: 0.62, kneeR: -0.22, ankleR: -0.6,
      spineX: -0.02, spineY: -0.12, pelvisY: -0.2, headX: -0.3,
      shLx: -0.3, shLz: -1.0, shRx: 0.25, bodyY: -0.05, roll: 0.16,
    },
  },
  // follow-through: leg high, up on the toes, shoulders unwound
  {
    t: 0.78,
    p: {
      hipL: -0.3, kneeL: -0.12, ankleL: -0.35, hipR: 1.5, kneeR: -0.12, ankleR: -0.45,
      spineX: 0.2, spineY: -0.5, pelvisY: -0.4,
      shLx: -0.7, shLz: -0.6, shRx: 0.9, shRz: 0.5, elR: 0.6,
      bodyY: 0.07, bodyZ: -0.12, roll: 0.08,
    },
  },
  { t: 1, p: {} },
];
/** The moment on the kick timeline when boot meets ball. */
export const KICK_CONTACT = 0.64;

// Smooth (Catmull-Rom style) tangents per channel, so the swing has no corners.
const KICK_TRACKS = CHANNELS.map((channel) => {
  const values = KICK_KEYS.map((key) => key.p[channel] ?? 0);
  const tangents = values.map((_, i) =>
    i === 0 || i === values.length - 1 ? 0 : (values[i + 1] - values[i - 1]) / (KICK_KEYS[i + 1].t - KICK_KEYS[i - 1].t),
  );
  return { channel, values, tangents, used: values.some((v) => v !== 0) };
}).filter((track) => track.used);

export function addKick(pose: Pose, t: number, power: number) {
  if (t <= 0 || t >= 1) return;
  let i = 0;
  while (KICK_KEYS[i + 1].t < t) i++;
  const span = KICK_KEYS[i + 1].t - KICK_KEYS[i].t;
  const s = (t - KICK_KEYS[i].t) / span;
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  for (const { channel, values, tangents } of KICK_TRACKS) {
    pose[channel] +=
      power * (h00 * values[i] + h10 * span * tangents[i] + h01 * values[i + 1] + h11 * span * tangents[i + 1]);
  }
}

export function addRun(pose: Pose, phase: number, amount: number) {
  const sin = Math.sin(phase);
  const cos = Math.cos(phase);
  pose.hipL += (0.15 + 0.85 * sin) * amount;
  pose.hipR += (0.15 - 0.85 * sin) * amount;
  pose.kneeL -= (0.35 + 1.25 * Math.max(0, cos)) * amount; // heel flicks up as the leg recovers
  pose.kneeR -= (0.35 + 1.25 * Math.max(0, -cos)) * amount;
  pose.ankleL -= 0.5 * Math.max(0, -sin) * amount; // toe-off
  pose.ankleR -= 0.5 * Math.max(0, sin) * amount;
  pose.shLx -= 0.8 * sin * amount;
  pose.shRx += 0.8 * sin * amount;
  pose.shLz -= 0.06 * amount;
  pose.shRz += 0.06 * amount;
  pose.elL += 1.2 * amount;
  pose.elR += 1.2 * amount;
  pose.spineX -= 0.24 * amount;
  pose.spineY += 0.18 * sin * amount; // shoulders counter the hips
  pose.pelvisY -= 0.12 * sin * amount;
  pose.headX += 0.12 * amount;
  pose.bodyY += (Math.abs(cos) * 0.055 - 0.02) * amount;
}

/** Kick-off stance: right foot resting on the ball, hands on hips, looking over his shoulder. */
export function addHero(pose: Pose, weight: number) {
  pose.hipR += 1.06 * weight;
  pose.kneeR -= 1.05 * weight;
  pose.ankleR += 0.04 * weight;
  pose.roll += 0.05 * weight;
  pose.shRz += 0.62 * weight;
  pose.shLz -= 0.62 * weight;
  pose.shRx -= 0.14 * weight;
  pose.shLx -= 0.14 * weight;
  pose.elRz -= 1.65 * weight;
  pose.elLz += 1.65 * weight;
  pose.elR += 0.05 * weight;
  pose.elL += 0.05 * weight;
  pose.headY -= 0.7 * weight;
  pose.spineX += 0.03 * weight;
}

export function addCelebrate(pose: Pose, weight: number, hop: number) {
  pose.shLz += (-2.65 - pose.shLz) * weight;
  pose.shRz += (2.65 - pose.shRz) * weight;
  pose.elL += (0.25 - pose.elL) * weight;
  pose.elR += (0.25 - pose.elR) * weight;
  pose.spineX += 0.1 * weight;
  pose.headX += 0.18 * weight;
  pose.bodyY += 0.17 * hop * weight;
  pose.kneeL -= 0.35 * (1 - hop) * weight;
  pose.kneeR -= 0.35 * (1 - hop) * weight;
  pose.ankleL -= 0.4 * hop * weight;
  pose.ankleR -= 0.4 * hop * weight;
}

/* ---------- kit ---------- */

function jerseyTexture(initials: string, number: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  // The torso is wrapped so that x = 512 is the middle of his back and x = 0 / 1024 his chest.
  ctx.fillStyle = KIT.jersey;
  ctx.fillRect(0, 0, 1024, 512);
  for (const side of [256, 768]) {
    const shade = ctx.createLinearGradient(side - 62, 0, side + 62, 0);
    shade.addColorStop(0, KIT.jersey);
    shade.addColorStop(0.5, KIT.jerseyDark);
    shade.addColorStop(1, KIT.jersey);
    ctx.fillStyle = shade;
    ctx.fillRect(side - 62, 0, 124, 512);
    ctx.fillStyle = KIT.trim;
    ctx.fillRect(side - 66, 40, 5, 472);
    ctx.fillRect(side + 61, 40, 5, 472);
  }
  ctx.fillStyle = KIT.jerseyDark; // shoulder yoke
  ctx.fillRect(0, 0, 1024, 40);
  ctx.fillStyle = KIT.trim; // hem
  ctx.fillRect(0, 498, 1024, 14);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(10,20,70,0.55)";
  // back
  ctx.font = "800 54px Arial, sans-serif";
  ctx.fillText(initials.split("").join(" "), 512, 122);
  ctx.font = "900 200px Arial, sans-serif";
  ctx.lineWidth = 10;
  ctx.strokeText(number, 512, 286);
  ctx.fillText(number, 512, 286);
  // chest: number on his right, crest on his left
  ctx.font = "800 62px Arial, sans-serif";
  ctx.fillText(number, 948, 150);
  ctx.fillStyle = KIT.trim;
  ctx.beginPath();
  ctx.arc(76, 148, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#131a05";
  ctx.font = "900 26px Arial, sans-serif";
  ctx.fillText(initials, 76, 150);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- the figure ---------- */

export type Player = { root: THREE.Group; apply: (pose: Pose) => void };

export function buildPlayer(initials: string, number: string): Player {
  const mat = (color: number | string, roughness = 0.72) => new THREE.MeshStandardMaterial({ color, roughness });
  const skin = mat(KIT.skin, 0.6);
  const skinShade = mat(KIT.skinShade, 0.65);
  const jersey = mat(KIT.jersey, 0.8);
  const trim = mat(KIT.trim, 0.6);
  const shorts = mat(KIT.shorts, 0.85);
  const socks = mat(KIT.socks, 0.85);
  const boots = mat(KIT.boots, 0.35);
  const sole = mat(KIT.sole, 0.7);
  const hair = mat(KIT.hair, 0.95);
  const fade = mat(KIT.fade, 0.95);
  const dark = mat(0x0a0a0a, 0.3);

  const add = <T extends THREE.Object3D>(parent: THREE.Object3D, child: T, x = 0, y = 0, z = 0) => {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, material);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const lathe = (profile: [number, number][], segments = 20, phiStart = 0) =>
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments, phiStart);
  const sphere = (r: number, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
  const tube = (top: number, bottom: number, height: number, segments = 14) =>
    new THREE.CylinderGeometry(top, bottom, height, segments);

  const root = new THREE.Group();
  const body = add(root, new THREE.Group());
  const hips = add(body, new THREE.Group(), 0, 0.935, 0);
  add(hips, mesh(sphere(0.19, 20, 14), shorts, 1, 0.74, 0.74), 0, 0.02, 0);

  /* legs */
  const thighGeo = tube(0.088, 0.062, 0.42);
  const shortsLegGeo = tube(0.106, 0.116, 0.25, 16);
  const hemGeo = new THREE.TorusGeometry(0.115, 0.009, 6, 20);
  const kneeGeo = sphere(0.064);
  const calfGeo = lathe([[0.03, 0.01], [0.058, 0], [0.069, -0.1], [0.061, -0.22], [0.046, -0.35], [0.044, -0.41]], 14);
  const bandGeo = tube(0.064, 0.068, 0.05);
  const toeGeo = sphere(0.055, 14, 10);
  const heelGeo = sphere(0.046, 12, 8);
  const soleGeo = new THREE.BoxGeometry(0.066, 0.016, 0.19);
  const makeLeg = (side: number) => {
    const upper = add(hips, new THREE.Group(), side * 0.095, -0.02, 0);
    add(upper, mesh(thighGeo, skin), 0, -0.21, 0);
    add(upper, mesh(shortsLegGeo, shorts), 0, -0.1, 0);
    add(upper, mesh(hemGeo, jersey), 0, -0.225, 0).rotation.x = Math.PI / 2;
    const lower = add(upper, new THREE.Group(), 0, -0.43, 0);
    add(lower, mesh(kneeGeo, skin));
    add(lower, mesh(calfGeo, socks, 1, 1, 1.08), 0, 0, 0.004);
    add(lower, mesh(bandGeo, jersey), 0, -0.04, 0);
    const foot = add(lower, new THREE.Group(), 0, -0.41, 0);
    add(foot, mesh(toeGeo, boots, 0.86, 0.82, 2.25), 0, -0.022, -0.052);
    add(foot, mesh(heelGeo, boots, 1, 1.05, 1), 0, -0.016, 0.03);
    add(foot, mesh(soleGeo, sole), 0, -0.058, -0.045);
    return { upper, lower, foot };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  /* torso */
  const spine = add(hips, new THREE.Group(), 0, 0.08, 0);
  const torsoGeo = lathe(
    [[0.15, 0], [0.158, 0.06], [0.15, 0.16], [0.17, 0.3], [0.196, 0.42], [0.188, 0.5], [0.12, 0.555], [0.062, 0.575]],
    28,
    Math.PI,
  );
  add(
    spine,
    mesh(torsoGeo, new THREE.MeshStandardMaterial({ map: jerseyTexture(initials, number), roughness: 0.8 }), 1, 1, 0.64),
  );
  add(spine, mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 20), trim, 1, 0.9, 1), 0, 0.578, 0).rotation.x = Math.PI / 2;
  add(spine, mesh(tube(0.05, 0.056, 0.1, 12), skin), 0, 0.62, 0);

  /* head */
  const head = add(spine, new THREE.Group(), 0, 0.752, 0);
  add(head, mesh(sphere(0.118, 24, 18), skin, 0.9, 1.1, 0.98));
  add(head, mesh(sphere(0.085, 18, 14), skin, 0.92, 0.8, 0.95), 0, -0.062, -0.022);
  for (const side of [-1, 1]) {
    add(head, mesh(sphere(0.026, 10, 8), skin, 0.6, 1, 0.8), side * 0.106, -0.006, 0.006); // ear
    add(head, mesh(sphere(0.019, 12, 10), mat(0xf2efe6, 0.4), 1, 0.85, 0.5), side * 0.043, 0.012, -0.099);
    add(head, mesh(sphere(0.0105, 10, 8), dark), side * 0.043, 0.012, -0.109);
    const brow = add(head, mesh(new THREE.BoxGeometry(0.034, 0.007, 0.01), hair), side * 0.043, 0.042, -0.106);
    brow.rotation.z = -side * 0.14;
  }
  add(head, mesh(sphere(0.017, 10, 8), skinShade, 0.95, 1.25, 1.1), 0, -0.014, -0.116); // nose
  add(head, mesh(new THREE.BoxGeometry(0.044, 0.009, 0.012), mat(KIT.lips, 0.5)), 0, -0.06, -0.098);
  // hair: tight fade on the sides, fuller on top
  const sides = add(head, mesh(new THREE.SphereGeometry(0.122, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), fade, 0.92, 1.1, 1), 0, 0.042, 0.006);
  sides.rotation.x = 0.62;
  const top = add(head, mesh(new THREE.SphereGeometry(0.127, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0.9, 1.2, 1), 0, 0.012, 0.004);
  top.rotation.x = 0.2;
  // volume: a full head of hair, swept up at the front
  const clumpGeo = sphere(0.052, 12, 10);
  const clumps: [number, number, number, number][] = [
    [0, 0.128, -0.05, 1.1], [-0.048, 0.118, -0.036, 1], [0.048, 0.118, -0.036, 1],
    [0, 0.14, 0, 1.15], [-0.058, 0.118, 0.012, 1], [0.058, 0.118, 0.012, 1],
    [0, 0.124, 0.05, 1.1], [-0.05, 0.1, 0.06, 1], [0.05, 0.1, 0.06, 1], [0, 0.085, 0.092, 1],
  ];
  for (const [x, y, z, s] of clumps) add(head, mesh(clumpGeo, hair, s, s * 0.9, s), x, y, z);

  /* arms */
  const capGeo = sphere(0.076, 14, 10);
  const sleeveGeo = tube(0.07, 0.061, 0.15);
  const cuffGeo = new THREE.TorusGeometry(0.06, 0.008, 6, 18);
  const upperArmGeo = tube(0.05, 0.042, 0.17, 12);
  const elbowGeo = sphere(0.043, 12, 8);
  const forearmGeo = tube(0.042, 0.032, 0.24, 12);
  const handGeo = sphere(0.042, 12, 10);
  const makeArm = (side: number) => {
    const upper = add(spine, new THREE.Group(), side * 0.215, 0.5, 0);
    add(upper, mesh(capGeo, jersey), 0, -0.012, 0);
    add(upper, mesh(sleeveGeo, jersey), 0, -0.09, 0);
    add(upper, mesh(cuffGeo, trim), 0, -0.165, 0).rotation.x = Math.PI / 2;
    add(upper, mesh(upperArmGeo, skin), 0, -0.215, 0);
    const lower = add(upper, new THREE.Group(), 0, -0.295, 0);
    add(lower, mesh(elbowGeo, skin));
    add(lower, mesh(forearmGeo, skin), 0, -0.12, 0);
    add(lower, mesh(handGeo, skin, 0.78, 1.15, 1), 0, -0.275, 0);
    add(lower, mesh(sphere(0.017, 8, 6), skin), -side * 0.026, -0.262, -0.018); // thumb
    return { upper, lower };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  return {
    root,
    apply(p) {
      body.position.set(0, p.bodyY, p.bodyZ);
      body.rotation.z = p.roll;
      hips.rotation.y = p.pelvisY;
      legL.upper.rotation.x = p.hipL;
      legR.upper.rotation.x = p.hipR;
      legL.lower.rotation.x = p.kneeL;
      legR.lower.rotation.x = p.kneeR;
      legL.foot.rotation.x = p.ankleL;
      legR.foot.rotation.x = p.ankleR;
      spine.rotation.set(p.spineX, p.spineY - p.pelvisY, 0);
      head.rotation.set(p.headX, p.headY, 0);
      armL.upper.rotation.set(p.shLx, 0, p.shLz);
      armR.upper.rotation.set(p.shRx, 0, p.shRz);
      armL.lower.rotation.set(p.elL, 0, p.elLz);
      armR.lower.rotation.set(p.elR, 0, p.elRz);
    },
  };
}
