import * as THREE from "three";

/**
 * Pure Three.js Khmer Grand Hall 3D scene builder & camera choreographer.
 * Built strictly from procedural Three.js geometry and canvas textures —
 * zero external 3D model files and max 3 scene lights for mid-range mobile performance.
 */

export const TOUR_STOPS = [
  {
    id: "program",
    key: "schedule",
    startSec: 6.0,
    endSec: 10.0,
    cameraPos: [-1.15, 2.05, -2.5],
    lookAt: [-4.15, 1.85, -5.2],
  },
  {
    id: "khqr",
    key: "gift",
    startSec: 10.0,
    endSec: 14.0,
    cameraPos: [1.15, 1.95, -5.1],
    lookAt: [4.0, 1.45, -7.8],
  },
  {
    id: "gallery",
    key: "gallery",
    startSec: 14.0,
    endSec: 18.0,
    cameraPos: [-1.15, 2.1, -8.5],
    lookAt: [-4.15, 1.9, -11.2],
  },
  {
    id: "wishes",
    key: "wishes",
    startSec: 18.0,
    endSec: 21.5,
    cameraPos: [1.15, 2.0, -10.8],
    lookAt: [4.0, 1.65, -13.6],
  },
  {
    id: "stage",
    key: "stage",
    startSec: 21.5,
    endSec: 24.8,
    cameraPos: [0, 2.55, -11.6],
    lookAt: [0, 2.75, -18.8],
  },
];

export const TOUR_TOTAL_SECONDS = 25.0;

export const ENTRANCE_CAMERA = {
  pos: [0, 2.35, 7.2],
  lookAt: [0, 2.4, -18.0],
};

export const CARPET_MID_CAMERA = {
  pos: [0, 2.15, 0.2],
  lookAt: [0, 2.35, -18.0],
};

export function detectWebGLSupport() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const ext = gl.getExtension?.("WEBGL_lose_context");
    ext?.loseContext?.();
    return true;
  } catch {
    return false;
  }
}

export function isLowEndDevice() {
  if (typeof window === "undefined") return true;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  const smallScreen = window.innerWidth < 520;
  const lowDpr = (window.devicePixelRatio || 1) < 1.5;
  return cores <= 4 || smallScreen || lowDpr;
}

export function createMarbleTexture(bgHex = "#FBF6EC", goldHex = "#D4AF37") {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  // Soft marble tile undertone
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  grad.addColorStop(0.5, "rgba(232, 222, 206, 0.3)");
  grad.addColorStop(1, "rgba(255, 252, 245, 0.5)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Procedural delicate marble veins (deterministic math, no randomness flicker)
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const startY = (i / 14) * size;
    ctx.moveTo(0, startY);
    for (let x = 0; x <= size; x += 24) {
      const wave =
        Math.sin(x * 0.018 + i * 1.7) * 18 +
        Math.cos(x * 0.043 - i * 0.9) * 8;
      ctx.lineTo(x, startY + wave);
    }
    ctx.strokeStyle = i % 3 === 0 ? "rgba(212, 175, 55, 0.14)" : "rgba(154, 140, 124, 0.16)";
    ctx.lineWidth = i % 3 === 0 ? 1.4 : 1.0;
    ctx.stroke();
  }

  // Subtle tile grid grout lines
  ctx.strokeStyle = "rgba(180, 165, 145, 0.28)";
  ctx.lineWidth = 2;
  const step = size / 4;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Tiny gold corner diamond inlays
  ctx.fillStyle = goldHex;
  ctx.globalAlpha = 0.22;
  for (let gx = step; gx < size; gx += step) {
    for (let gy = step; gy < size; gy += step) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 10);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDrapedWallGeometry(width, height, widthSegs = 48, heightSegs = 8, foldAmp = 0.18, foldFreq = 2.6) {
  const geo = new THREE.PlaneGeometry(width, height, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const drapeDepth =
      Math.sin(x * foldFreq) * foldAmp +
      Math.sin(x * foldFreq * 2.1 + 0.7) * (foldAmp * 0.32);
    const sag = 1 - Math.abs(y / (height * 0.5)) * 0.25;
    pos.setZ(i, drapeDepth * sag);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildChandelier(goldMat, crystalMat, bulbMat) {
  const group = new THREE.Group();

  // Suspension rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), goldMat);
  rod.position.y = 0.7;
  group.add(rod);

  // Three gold tiers
  const tiers = [
    { radius: 1.15, y: 0.0, bulbs: 8 },
    { radius: 0.75, y: -0.36, bulbs: 6 },
    { radius: 0.36, y: -0.66, bulbs: 4 },
  ];

  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const dropGeo = new THREE.OctahedronGeometry(0.075, 0);

  tiers.forEach((tier) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(tier.radius, 0.038, 8, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tier.y;
    group.add(ring);

    for (let i = 0; i < tier.bulbs; i++) {
      const angle = (i / tier.bulbs) * Math.PI * 2;
      const bx = Math.cos(angle) * tier.radius;
      const bz = Math.sin(angle) * tier.radius;

      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(bx, tier.y + 0.09, bz);
      group.add(bulb);

      const drop = new THREE.Mesh(dropGeo, crystalMat);
      drop.position.set(bx, tier.y - 0.12, bz);
      drop.scale.set(0.7, 1.45, 0.7);
      group.add(drop);
    }
  });

  // Central pendant finial
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crystalMat);
  finial.position.y = -0.92;
  finial.scale.set(0.8, 1.5, 0.8);
  group.add(finial);

  return group;
}

function buildEaselStand(goldMat, darkWoodMat, canvasMat, burgundyMat) {
  const group = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.035, 0.042, 2.35, 8);

  const legLeft = new THREE.Mesh(legGeo, darkWoodMat);
  legLeft.position.set(-0.55, 1.12, 0.08);
  legLeft.rotation.z = -0.14;
  legLeft.rotation.x = -0.12;
  group.add(legLeft);

  const legRight = new THREE.Mesh(legGeo, darkWoodMat);
  legRight.position.set(0.55, 1.12, 0.08);
  legRight.rotation.z = 0.14;
  legRight.rotation.x = -0.12;
  group.add(legRight);

  const legBack = new THREE.Mesh(legGeo, darkWoodMat);
  legBack.position.set(0, 1.08, -0.52);
  legBack.rotation.x = 0.34;
  group.add(legBack);

  // Horizontal ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.14), goldMat);
  ledge.position.set(0, 1.05, 0.18);
  group.add(ledge);

  // Ornate gold outer frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.82, 0.08), goldMat);
  frame.position.set(0, 1.94, 0.08);
  frame.rotation.x = -0.12;
  group.add(frame);

  // Inner cream display board
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.64, 0.095), canvasMat);
  board.position.set(0, 1.94, 0.09);
  board.rotation.x = -0.12;
  group.add(board);

  // Subtle decorative header bar on board (no text baked in)
  const headerAccent = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.105), burgundyMat);
  headerAccent.position.set(0, 2.48, 0.04);
  headerAccent.rotation.x = -0.12;
  group.add(headerAccent);

  return group;
}

function buildDrapedTable(burgundyMat, goldMat, creamMat, isMonitor = false) {
  const group = new THREE.Group();

  // Pleated burgundy skirt (faceted cylinder)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.02, 20), burgundyMat);
  skirt.position.y = 0.51;
  group.add(skirt);

  // Gold waist trim ring
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.035, 8, 24), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.02;
  group.add(trim);

  // Cream satin tabletop
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 24), creamMat);
  top.position.y = 1.04;
  group.add(top);

  if (isMonitor) {
    // Wishes monitor stand & glowing framed screen
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 10), goldMat);
    standPole.position.y = 1.28;
    group.add(standPole);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.94, 0.08), goldMat);
    bezel.position.set(0, 1.78, 0);
    group.add(bezel);

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      emissive: 0xd4af37,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.1,
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.8, 0.095), screenMat);
    screen.position.set(0, 1.78, 0);
    group.add(screen);
  } else {
    // KHQR gift plaque stand + ceremonial gold gift box
    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.06), goldMat);
    plaqueFrame.position.set(-0.22, 1.54, 0);
    plaqueFrame.rotation.x = -0.14;
    group.add(plaqueFrame);

    const plaqueFace = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.075), creamMat);
    plaqueFace.position.set(-0.22, 1.54, 0.005);
    plaqueFace.rotation.x = -0.14;
    group.add(plaqueFace);

    const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), burgundyMat);
    giftBox.position.set(0.42, 1.28, 0.12);
    group.add(giftBox);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.08, 0.44), goldMat);
    ribbon.position.set(0.42, 1.32, 0.12);
    group.add(ribbon);
  }

  return group;
}

function buildOrchidArrangements(scene, creamMat, goldMat) {
  // Pedestal positions along the red carpet aisle & stage flanks
  const pedestals = [
    [-2.5, -1.5],
    [2.5, -1.5],
    [-2.5, -6.5],
    [2.5, -6.5],
    [-2.5, -12.0],
    [2.5, -12.0],
    [-4.2, -16.2],
    [4.2, -16.2],
  ];

  const pedGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.92, 12);
  const urnGeo = new THREE.CylinderGeometry(0.32, 0.18, 0.34, 12);

  pedestals.forEach(([x, z]) => {
    const ped = new THREE.Mesh(pedGeo, creamMat);
    ped.position.set(x, 0.46, z);
    scene.add(ped);

    const urn = new THREE.Mesh(urnGeo, goldMat);
    urn.position.set(x, 1.06, z);
    scene.add(urn);
  });

  // Instanced simple orchid blossoms & golden centers
  const flowersPerPedestal = 10;
  const totalBlossoms = pedestals.length * flowersPerPedestal;

  const petalGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xfff4f2,
    roughness: 0.48,
    metalness: 0.04,
  });
  const petalInstanced = new THREE.InstancedMesh(petalGeo, petalMat, totalBlossoms);

  const coreGeo = new THREE.SphereGeometry(0.042, 6, 6);
  const coreInstanced = new THREE.InstancedMesh(coreGeo, goldMat, totalBlossoms);

  const dummy = new THREE.Object3D();
  let idx = 0;

  pedestals.forEach(([px, pz], pIndex) => {
    for (let f = 0; f < flowersPerPedestal; f++) {
      const angle = (f / flowersPerPedestal) * Math.PI * 2 + pIndex * 0.4;
      const tier = f % 3;
      const radius = 0.12 + tier * 0.11;
      const height = 1.24 + (2 - tier) * 0.17 + Math.sin(f * 1.9) * 0.05;

      const fx = px + Math.cos(angle) * radius;
      const fz = pz + Math.sin(angle) * radius;

      dummy.position.set(fx, height, fz);
      dummy.rotation.set(0.3 * tier, angle, 0.2);
      dummy.scale.set(1.25, 0.72, 1.05);
      dummy.updateMatrix();
      petalInstanced.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(fx, height + 0.03, fz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      coreInstanced.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  });

  petalInstanced.instanceMatrix.needsUpdate = true;
  coreInstanced.instanceMatrix.needsUpdate = true;

  scene.add(petalInstanced);
  scene.add(coreInstanced);
}

/**
 * Builds the entire Khmer Grand Hall 3D scene and returns scene, camera,
 * renderer, chandelier refs (for gentle ambient sway), and dispose().
 */
export function createKhmerGrandHallScene(canvas, palette = {}) {
  const primaryHex = palette.primary || "#7A1E2B";
  const secondaryHex = palette.secondary || "#D4AF37";
  const bgHex = palette.background || "#FBF6EC";

  const lowEnd = isLowEndDevice();
  const isSmallPhone = typeof window !== "undefined" && window.innerWidth <= 480;
  const maxDpr = isSmallPhone ? 1.5 : 2;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowEnd,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = false; // Zero shadow map overhead on mobile devices

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(primaryHex).multiplyScalar(0.35);
  scene.fog = new THREE.FogExp2(new THREE.Color(primaryHex).multiplyScalar(0.32), 0.022);

  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 65);
  camera.position.set(...ENTRANCE_CAMERA.pos);
  camera.lookAt(...ENTRANCE_CAMERA.lookAt);

  // Strictly MAX 3 lights total in the entire scene for mobile GPU performance:
  // 1) Warm HemisphereLight fill
  const hemiLight = new THREE.HemisphereLight(0xfff5e4, 0x4a1620, 1.35);
  scene.add(hemiLight);

  // 2) Front-mid Chandelier PointLight
  const lightFront = new THREE.PointLight(0xffe1a8, 18, 22, 1.45);
  lightFront.position.set(0, 5.4, -3.5);
  scene.add(lightFront);

  // 3) Stage-side Chandelier PointLight
  const lightStage = new THREE.PointLight(0xffdca0, 22, 24, 1.35);
  lightStage.position.set(0, 5.4, -14.2);
  scene.add(lightStage);

  // Shared materials
  const burgundyColor = new THREE.Color(primaryHex);
  const goldColor = new THREE.Color(secondaryHex);
  const creamColor = new THREE.Color(bgHex);

  const wallDrapeMat = new THREE.MeshStandardMaterial({
    color: burgundyColor,
    roughness: 0.78,
    metalness: 0.08,
  });

  const deepBurgundyMat = new THREE.MeshStandardMaterial({
    color: burgundyColor.clone().multiplyScalar(0.75),
    roughness: 0.82,
    metalness: 0.06,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: goldColor,
    roughness: 0.3,
    metalness: 0.82,
    emissive: goldColor.clone().multiplyScalar(0.12),
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xfbf7f0,
    roughness: 0.65,
    metalness: 0.04,
  });

  const creamMat = new THREE.MeshStandardMaterial({
    color: creamColor,
    roughness: 0.45,
    metalness: 0.06,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f16,
    roughness: 0.62,
    metalness: 0.14,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd98a,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.25,
  });

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf });

  // Hall dimensions: width 12m (x: -6..6), height 7m (y: 0..7), length 30m (z: 10..-20)
  const hallW = 12;
  const hallH = 7;
  const hallL = 30;
  const hallCenterZ = -5;

  // 1. White marble floor with procedural canvas texture
  const marbleTex = createMarbleTexture(bgHex, secondaryHex);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: marbleTex,
    roughness: 0.28,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, hallCenterZ);
  scene.add(floor);

  // 2. Red carpet runner with metallic gold border stripes
  const carpetLen = 25;
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, carpetLen), wallDrapeMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, -3.2);
  scene.add(carpet);

  const stripeGeo = new THREE.PlaneGeometry(0.11, carpetLen);
  const stripeLeft = new THREE.Mesh(stripeGeo, goldMat);
  stripeLeft.rotation.x = -Math.PI / 2;
  stripeLeft.position.set(-1.14, 0.02, -3.2);
  scene.add(stripeLeft);

  const stripeRight = new THREE.Mesh(stripeGeo, goldMat);
  stripeRight.rotation.x = -Math.PI / 2;
  stripeRight.position.set(1.14, 0.02, -3.2);
  scene.add(stripeRight);

  // 3. Burgundy draped walls (left & right) with sine-wave folds
  const sideWallGeo = createDrapedWallGeometry(hallL, hallH, lowEnd ? 32 : 52, 6, 0.2, 2.4);

  const leftWall = new THREE.Mesh(sideWallGeo, wallDrapeMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-hallW / 2, hallH / 2, hallCenterZ);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, wallDrapeMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(hallW / 2, hallH / 2, hallCenterZ);
  scene.add(rightWall);

  // Back wall behind stage
  const backWallGeo = createDrapedWallGeometry(hallW, hallH, 28, 6, 0.16, 2.6);
  const backWall = new THREE.Mesh(backWallGeo, deepBurgundyMat);
  backWall.position.set(0, hallH / 2, -20);
  scene.add(backWall);

  // 4. Gold trim strips (cornice, wainscot, baseboard & pilasters)
  const trimYLevels = [0.18, 1.35, 6.62];
  const longTrimGeo = new THREE.BoxGeometry(0.14, 0.14, hallL);
  trimYLevels.forEach((y) => {
    const lTrim = new THREE.Mesh(longTrimGeo, goldMat);
    lTrim.position.set(-hallW / 2 + 0.14, y, hallCenterZ);
    scene.add(lTrim);

    const rTrim = new THREE.Mesh(longTrimGeo, goldMat);
    rTrim.position.set(hallW / 2 - 0.14, y, hallCenterZ);
    scene.add(rTrim);
  });

  const pilasterGeo = new THREE.BoxGeometry(0.24, hallH - 0.2, 0.28);
  for (let z = 6; z >= -18; z -= 6) {
    const lPil = new THREE.Mesh(pilasterGeo, goldMat);
    lPil.position.set(-hallW / 2 + 0.18, hallH / 2, z);
    scene.add(lPil);

    const rPil = new THREE.Mesh(pilasterGeo, goldMat);
    rPil.position.set(hallW / 2 - 0.18, hallH / 2, z);
    scene.add(rPil);
  }

  // 5. White coffered ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, hallH, hallCenterZ);
  scene.add(ceiling);

  const crossBeamGeo = new THREE.BoxGeometry(hallW, 0.26, 0.36);
  for (let z = 8; z >= -18; z -= 4.2) {
    const beam = new THREE.Mesh(crossBeamGeo, ceilingMat);
    beam.position.set(0, hallH - 0.13, z);
    scene.add(beam);

    const beamGold = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.4, 0.05, 0.4), goldMat);
    beamGold.position.set(0, hallH - 0.26, z);
    scene.add(beamGold);
  }

  const longBeamGeo = new THREE.BoxGeometry(0.32, 0.26, hallL);
  [-3.2, 3.2].forEach((bx) => {
    const lBeam = new THREE.Mesh(longBeamGeo, ceilingMat);
    lBeam.position.set(bx, hallH - 0.13, hallCenterZ);
    scene.add(lBeam);
  });

  // 6. Chandeliers along the central nave
  const chandeliers = [];
  [-1.5, -8.5, -15.2].forEach((cz) => {
    const ch = buildChandelier(goldMat, crystalMat, bulbMat);
    ch.position.set(0, hallH - 1.35, cz);
    scene.add(ch);
    chandeliers.push(ch);
  });

  // 7. Raised stage & royal stage backdrop panel
  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 4.6), creamMat);
  stageBase.position.set(0, 0.17, -17.6);
  scene.add(stageBase);

  const stageBaseGold = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.07, 4.7), goldMat);
  stageBaseGold.position.set(0, 0.34, -17.6);
  scene.add(stageBaseGold);

  const stageUpper = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 3.8), wallDrapeMat);
  stageUpper.position.set(0, 0.5, -18.0);
  scene.add(stageUpper);

  const stageUpperGold = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.06, 3.9), goldMat);
  stageUpperGold.position.set(0, 0.66, -18.0);
  scene.add(stageUpperGold);

  // Stage backdrop arch & gold pillars
  const backdropPanel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.7, 0.22), deepBurgundyMat);
  backdropPanel.position.set(0, 3.0, -19.4);
  scene.add(backdropPanel);

  const backdropBorder = new THREE.Mesh(new THREE.BoxGeometry(6.92, 5.0, 0.14), goldMat);
  backdropBorder.position.set(0, 3.0, -19.48);
  scene.add(backdropBorder);

  // Ornamental gold diamond crest above backdrop
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.16), goldMat);
  crest.position.set(0, 5.65, -19.25);
  crest.rotation.z = Math.PI / 4;
  scene.add(crest);

  const crestInner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.2), deepBurgundyMat);
  crestInner.position.set(0, 5.65, -19.22);
  crestInner.rotation.z = Math.PI / 4;
  scene.add(crestInner);

  // Stage flanking columns
  const colGeo = new THREE.CylinderGeometry(0.22, 0.26, 5.4, 14);
  [-3.85, 3.85].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, creamMat);
    col.position.set(cx, 3.3, -18.9);
    scene.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), goldMat);
    cap.position.set(cx, 6.0, -18.9);
    scene.add(cap);
  });

  // 8. Instanced orchid arrangements along the aisle & stage
  buildOrchidArrangements(scene, creamMat, goldMat);

  // 9. Four interactive tour stations:
  // Station 1: Program Easel (left front)
  const programEasel = buildEaselStand(goldMat, darkWoodMat, creamMat, wallDrapeMat);
  programEasel.position.set(-4.15, 0, -5.2);
  programEasel.rotation.y = 0.56;
  scene.add(programEasel);

  // Station 2: KHQR Gift Table (right front)
  const giftTable = buildDrapedTable(wallDrapeMat, goldMat, creamMat, false);
  giftTable.position.set(4.0, 0, -7.8);
  giftTable.rotation.y = -0.52;
  scene.add(giftTable);

  // Station 3: Gallery Easel (left rear)
  const galleryEasel = buildEaselStand(goldMat, darkWoodMat, creamMat, wallDrapeMat);
  galleryEasel.position.set(-4.15, 0, -11.2);
  galleryEasel.rotation.y = 0.56;
  scene.add(galleryEasel);

  // Station 4: Wishes Monitor Table (right rear)
  const wishesTable = buildDrapedTable(wallDrapeMat, goldMat, creamMat, true);
  wishesTable.position.set(4.0, 0, -13.6);
  wishesTable.rotation.y = -0.52;
  scene.add(wishesTable);

  const dispose = () => {
    scene.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    if (marbleTex) marbleTex.dispose();
    renderer.dispose();
  };

  return {
    scene,
    camera,
    renderer,
    chandeliers,
    lowEnd,
    lightCount: 3,
    dispose,
  };
}

export function easeInOutCubic(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Computes interpolated camera position, lookAt target, and active station index
 * for a given elapsed tour time in seconds (0..25s).
 */
export function evaluateTourPose(elapsedSec) {
  const t = Math.max(0, Math.min(TOUR_TOTAL_SECONDS, elapsedSec));

  // 0.0 - 1.4s: Entrance hold while curtains part
  if (t < 1.4) {
    return {
      phase: "curtain",
      stationIndex: -1,
      stationArrived: false,
      pos: [...ENTRANCE_CAMERA.pos],
      lookAt: [...ENTRANCE_CAMERA.lookAt],
    };
  }

  // 1.4 - 6.0s: Glide down the red carpet
  if (t < 6.0) {
    const p = easeInOutCubic((t - 1.4) / (6.0 - 1.4));
    return {
      phase: "glide",
      stationIndex: -1,
      stationArrived: false,
      pos: [
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[0], CARPET_MID_CAMERA.pos[0], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[1], CARPET_MID_CAMERA.pos[1], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.pos[2], CARPET_MID_CAMERA.pos[2], p),
      ],
      lookAt: [
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[0], CARPET_MID_CAMERA.lookAt[0], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[1], CARPET_MID_CAMERA.lookAt[1], p),
        THREE.MathUtils.lerp(ENTRANCE_CAMERA.lookAt[2], CARPET_MID_CAMERA.lookAt[2], p),
      ],
    };
  }

  // 6.0 - 25.0s: 4 Stations + Stage push-in
  for (let i = 0; i < TOUR_STOPS.length; i++) {
    const stop = TOUR_STOPS[i];
    const isLast = i === TOUR_STOPS.length - 1;
    if (t <= stop.endSec || isLast) {
      const prevPos = i === 0 ? CARPET_MID_CAMERA.pos : TOUR_STOPS[i - 1].cameraPos;
      const prevLook = i === 0 ? CARPET_MID_CAMERA.lookAt : TOUR_STOPS[i - 1].lookAt;
      const moveDuration = Math.min(1.35, (stop.endSec - stop.startSec) * 0.42);
      const localElapsed = Math.max(0, t - stop.startSec);
      const moveP = easeInOutCubic(localElapsed / moveDuration);

      // Gentle breathing drift after arriving at station
      const settleBreath = localElapsed > moveDuration ? Math.sin((localElapsed - moveDuration) * 1.4) * 0.05 : 0;

      return {
        phase: "tour",
        stationIndex: i,
        stationArrived: moveP >= 0.72,
        pos: [
          THREE.MathUtils.lerp(prevPos[0], stop.cameraPos[0], moveP) + settleBreath,
          THREE.MathUtils.lerp(prevPos[1], stop.cameraPos[1], moveP),
          THREE.MathUtils.lerp(prevPos[2], stop.cameraPos[2], moveP),
        ],
        lookAt: [
          THREE.MathUtils.lerp(prevLook[0], stop.lookAt[0], moveP),
          THREE.MathUtils.lerp(prevLook[1], stop.lookAt[1], moveP),
          THREE.MathUtils.lerp(prevLook[2], stop.lookAt[2], moveP),
        ],
      };
    }
  }

  const last = TOUR_STOPS[TOUR_STOPS.length - 1];
  return {
    phase: "tour",
    stationIndex: TOUR_STOPS.length - 1,
    stationArrived: true,
    pos: [...last.cameraPos],
    lookAt: [...last.lookAt],
  };
}
