import * as THREE from 'three';
import { FINGER_INFO, PHYSICAL_KEYBOARD_ROWS, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';
import { FingerLengths } from './fingerIK';

export interface FingerJointRig {
  fingerId: FingerId;
  hand: 'left' | 'right';
  isThumb: boolean;
  mcpPivot: THREE.Group;
  pipPivot: THREE.Group;
  dipPivot: THREE.Group;
  homeLocalPos: THREE.Vector3;
  lengths: FingerLengths;
  indicatorMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshPhysicalMaterial;
}

export interface HandRig {
  side: 'left' | 'right';
  mirrorSign: number;
  root: THREE.Group;
  wristPivot: THREE.Group;
  homeWorldPos: THREE.Vector3;
  fingers: Partial<Record<FingerId, FingerJointRig>>;
}

export interface Key3DNode {
  spec: PhysicalKeySpec;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
  basePos: THREE.Vector3;
  worldTopPos: THREE.Vector3;
}

export interface KeyboardDeckRig {
  root: THREE.Group;
  keysByCode: Map<string, Key3DNode>;
}

export const LEFT_HAND_HOME_WORLD = new THREE.Vector3(-1.94, 0.78, 1.48);
export const RIGHT_HAND_HOME_WORLD = new THREE.Vector3(1.18, 0.78, 1.48);

const FINGER_PROPORTIONS: Record<
  'THUMB' | 'INDEX' | 'MIDDLE' | 'RING' | 'PINKY',
  FingerLengths & { radius: number; xOffset: number; zOffset: number }
> = {
  THUMB: { len1: 0.46, len2: 0.36, len3: 0.28, radius: 0.138, xOffset: 0.68, zOffset: 0.08 },
  INDEX: { len1: 0.60, len2: 0.42, len3: 0.31, radius: 0.118, xOffset: 0.58, zOffset: -0.53 },
  MIDDLE: { len1: 0.65, len2: 0.46, len3: 0.33, radius: 0.122, xOffset: 0.19, zOffset: -0.58 },
  RING: { len1: 0.60, len2: 0.42, len3: 0.31, radius: 0.115, xOffset: -0.21, zOffset: -0.54 },
  PINKY: { len1: 0.48, len2: 0.35, len3: 0.27, radius: 0.102, xOffset: -0.60, zOffset: -0.44 },
};

function createSkinBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 128;
    const y = (i * 137) % 128;
    ctx.fillStyle = i % 2 === 0 ? '#8a8a8a' : '#767676';
    ctx.fillRect(x, y, 2, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createShirtPinstripeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#cbd5e1';
  for (let x = 0; x < 64; x += 6) {
    ctx.fillRect(x, 0, 1, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(4, 2);
  return tex;
}

function createKeyLegendDecalTexture(
  label: string,
  isFrostedBottom: boolean
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 128, 128);
  const display =
    label === 'Backspace'
      ? '⌫'
      : label === 'Space'
      ? ''
      : label === 'Shift'
      ? '⇧'
      : label === 'Enter'
      ? '↵'
      : label.toUpperCase();

  if (display) {
    ctx.fillStyle = isFrostedBottom ? 'rgba(226, 232, 240, 0.85)' : 'rgba(226, 232, 240, 0.88)';
    ctx.font =
      display.length > 2
        ? '600 28px Inter, system-ui, sans-serif'
        : '700 50px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(display, 64, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Smooth parametric organic palm loft from wrist (z = +0.62) to knuckle bridge (z = -0.58).
 */
function createSculptedPalmGeometry(mirrorSign: number): THREE.BufferGeometry {
  const zSlices = 20;
  const radialSegs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSlices; zi++) {
    const t = zi / zSlices;
    const z = THREE.MathUtils.lerp(0.64, -0.56, t);

    const widthCurve =
      0.46 +
      0.32 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.68) +
      (t > 0.75 ? -0.04 * Math.pow((t - 0.75) / 0.25, 2) : 0);

    const heightCurve = THREE.MathUtils.lerp(0.24, 0.168, Math.pow(t, 1.05));
    const thumbBulge = Math.exp(-Math.pow((t - 0.34) / 0.25, 2)) * 0.14;

    for (let ri = 0; ri <= radialSegs; ri++) {
      const u = ri / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let rx = widthCurve;
      if (cosT * mirrorSign > 0) {
        rx += thumbBulge * Math.pow(cosT * mirrorSign, 1.2);
      }

      let x = cosT * rx;
      let y = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.78) * heightCurve;

      if (sinT > 0.1 && t > 0.2) {
        const knuckleCrest = Math.sin(((t - 0.2) / 0.8) * Math.PI) * 0.024;
        const tendonWave = Math.cos(cosT * Math.PI * 3.5) * 0.01 * t;
        y += knuckleCrest + tendonWave;
      }

      if (sinT < -0.25 && t > 0.2 && t < 0.85) {
        y += 0.022 * Math.sin(((t - 0.2) / 0.65) * Math.PI) * Math.abs(sinT);
      }

      const zCurve = t > 0.55 ? -0.045 * cosT * mirrorSign * ((t - 0.55) / 0.45) : 0;

      // Keep knuckle end plump and rounded so finger bases embed seamlessly
      if (zi === 0) {
        x *= 0.84;
        y *= 0.78;
      } else if (zi === zSlices) {
        x *= 0.92;
        y *= 0.88;
      }

      positions.push(x, y, z + zCurve);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let zi = 0; zi < zSlices; zi++) {
    for (let ri = 0; ri < radialSegs; ri++) {
      const a = zi * stride + ri;
      const b = a + stride;
      const c = a + stride + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  const startCenterIdx = positions.length / 3;
  positions.push(0, 0, 0.66);
  uvs.push(0.5, 0);
  for (let ri = 0; ri < radialSegs; ri++) {
    indices.push(startCenterIdx, ri, ri + 1);
  }

  const endCenterIdx = positions.length / 3;
  positions.push(0, -0.015, -0.65);
  uvs.push(0.5, 1);
  const lastRow = zSlices * stride;
  for (let ri = 0; ri < radialSegs; ri++) {
    indices.push(endCenterIdx, lastRow + ri + 1, lastRow + ri);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous rounded capsule-like phalanx from (0,0,0) to (0,0,-length) with soft joint domes
 * so bent fingers never reveal hard cut edges.
 */
function createSeamlessPhalanxGeometry(
  length: number,
  rBottom: number,
  rTop: number
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  // Rounded start dome around origin
  const capSteps = 5;
  for (let i = 0; i < capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.002, Math.sin(a) * rBottom), Math.cos(a) * rBottom * 0.65));
  }
  // Smooth tapered shaft with subtle palmar pad contour
  const midSteps = 10;
  for (let i = 0; i <= midSteps; i++) {
    const t = i / midSteps;
    const y = -t * length;
    const pad = Math.sin(t * Math.PI) * 0.008;
    const r = THREE.MathUtils.lerp(rBottom, rTop, t) + pad;
    pts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }
  // Rounded distal dome
  for (let i = 1; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        Math.max(0.002, Math.cos(a) * rTop),
        -length - Math.sin(a) * rTop * 0.68
      )
    );
  }

  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateX(Math.PI / 2); // +Y -> +Z, -Y -> -Z
  return geo;
}

function createRoundedFingernailGeometry(width: number, length: number): THREE.ExtrudeGeometry {
  const w = width * 0.42;
  const l = length * 0.46;
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.85, -l * 0.42);
  shape.quadraticCurveTo(0, -l * 0.58, w * 0.85, -l * 0.42);
  shape.quadraticCurveTo(w, 0, w * 0.85, l * 0.45);
  shape.quadraticCurveTo(0, l * 0.62, -w * 0.85, l * 0.45);
  shape.quadraticCurveTo(-w, 0, -w * 0.85, -l * 0.42);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.005,
    bevelThickness: 0.005,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

function createRoundedKeycapGeometry(w: number, d: number, h: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1.24, h, 4, 1);
  geo.rotateY(Math.PI / 4);
  geo.scale((w * 0.5) / Math.SQRT2, 1, (d * 0.5) / Math.SQRT2);
  geo.computeVertexNormals();
  return geo;
}

export function buildArticulatedHand(
  side: 'left' | 'right',
  homeWorldPos: THREE.Vector3
): HandRig {
  const mirrorSign = side === 'left' ? 1 : -1;
  const root = new THREE.Group();
  root.position.copy(homeWorldPos);

  const wristPivot = new THREE.Group();
  root.add(wristPivot);

  const skinBump = createSkinBumpTexture();
  const shirtTex = createShirtPinstripeTexture();

  // Warm sculpted peach-tan skin matching Screenshot 3
  const baseSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xcf8b64,
    roughness: 0.58,
    metalness: 0.0,
    sheen: 0.28,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xf6c3a4),
    clearcoat: 0.04,
    clearcoatRoughness: 0.72,
    ...(skinBump ? { bumpMap: skinBump, bumpScale: 0.004 } : {}),
  });

  // Subtle satin-gloss nail material matching Screenshot 3 (natural warm pink-beige, never harsh white)
  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2af95,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
  });

  const blazerMat = new THREE.MeshPhysicalMaterial({
    color: 0x2652b8,
    roughness: 0.76,
    metalness: 0.03,
    sheen: 0.3,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0x60a5fa),
  });

  const shirtCuffMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    ...(shirtTex ? { map: shirtTex } : {}),
    roughness: 0.65,
    metalness: 0.02,
  });

  const goldButtonMat = new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.22,
    metalness: 0.88,
  });

  // 1. Forearm wrist transition
  const wristGeo = new THREE.CylinderGeometry(0.41, 0.46, 0.68, 22);
  wristGeo.scale(1.18, 0.66, 1);
  wristGeo.rotateX(Math.PI / 2);
  const wristMesh = new THREE.Mesh(wristGeo, baseSkinMat);
  wristMesh.position.set(0, -0.02, 0.82);
  wristMesh.castShadow = true;
  wristMesh.receiveShadow = true;
  wristPivot.add(wristMesh);

  // 2. Crisp white tailored shirt cuff
  const shirtGeo = new THREE.CylinderGeometry(0.47, 0.49, 0.32, 24);
  shirtGeo.scale(1.18, 0.72, 1);
  shirtGeo.rotateX(Math.PI / 2);
  const shirtMesh = new THREE.Mesh(shirtGeo, shirtCuffMat);
  shirtMesh.position.set(0, -0.01, 1.14);
  shirtMesh.castShadow = true;
  wristPivot.add(shirtMesh);

  // 3. Royal-blue tailored suit jacket cuff + twin gold buttons on outer-upper wrist
  const jacketGeo = new THREE.CylinderGeometry(0.53, 0.56, 0.82, 28);
  jacketGeo.scale(1.2, 0.78, 1);
  jacketGeo.rotateX(Math.PI / 2);
  const jacketMesh = new THREE.Mesh(jacketGeo, blazerMat);
  jacketMesh.position.set(0, -0.02, 1.56);
  jacketMesh.castShadow = true;
  wristPivot.add(jacketMesh);

  const cuffTrimGeo = new THREE.TorusGeometry(0.515, 0.032, 12, 28);
  cuffTrimGeo.scale(1.2, 0.78, 1);
  const cuffTrim = new THREE.Mesh(cuffTrimGeo, blazerMat);
  cuffTrim.position.set(0, -0.02, 1.18);
  wristPivot.add(cuffTrim);

  // Brushed gold buttons angled cleanly on upper-outer edge of each jacket sleeve
  for (let b = 0; b < 2; b++) {
    const btnGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.026, 16);
    const btn = new THREE.Mesh(btnGeo, goldButtonMat);
    btn.position.set(-0.48 * mirrorSign, 0.25, 1.36 + b * 0.22);
    btn.rotation.z = 0.78 * mirrorSign;
    wristPivot.add(btn);
  }

  // 4. Sculpted Organic Palm
  const palmGeo = createSculptedPalmGeometry(mirrorSign);
  const palmMesh = new THREE.Mesh(palmGeo, baseSkinMat);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  wristPivot.add(palmMesh);

  // Smooth anatomical thumb metacarpal bridge merging wrist palm cleanly to thumb MCP
  const thumbStart = new THREE.Vector3(0.35 * mirrorSign, -0.02, 0.44);
  const thumbEnd = new THREE.Vector3(0.68 * mirrorSign, -0.05, 0.08);
  const thumbBridgeLen = thumbStart.distanceTo(thumbEnd);
  const thumbBridgeGeo = createSeamlessPhalanxGeometry(thumbBridgeLen, 0.22, 0.145);
  const thumbBridgeMesh = new THREE.Mesh(thumbBridgeGeo, baseSkinMat);
  thumbBridgeMesh.position.copy(thumbStart);
  thumbBridgeMesh.lookAt(thumbEnd);
  thumbBridgeMesh.rotateY(Math.PI);
  thumbBridgeMesh.castShadow = true;
  wristPivot.add(thumbBridgeMesh);

  // 5. Five Articulated Anatomical Fingers (YXZ Euler order for exact 3D IK)
  const fingerTypes: Array<'THUMB' | 'INDEX' | 'MIDDLE' | 'RING' | 'PINKY'> = [
    'THUMB',
    'INDEX',
    'MIDDLE',
    'RING',
    'PINKY',
  ];

  const fingers: Partial<Record<FingerId, FingerJointRig>> = {};
  const prefix = side === 'left' ? 'L_' : 'R_';

  for (const fType of fingerTypes) {
    const fingerId = `${prefix}${fType}` as FingerId;
    const spec = FINGER_PROPORTIONS[fType];
    const info = FINGER_INFO[fingerId];

    const fingerSkinMat = baseSkinMat.clone();
    const indicatorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(info.colorHex),
      emissive: new THREE.Color(info.colorHex),
      emissiveIntensity: 0.14,
      roughness: 0.35,
      metalness: 0.15,
    });

    const mcpPivot = new THREE.Group();
    mcpPivot.rotation.order = 'YXZ';
    const homeLocalPos = new THREE.Vector3(
      spec.xOffset * mirrorSign,
      fType === 'THUMB' ? -0.05 : 0.015,
      spec.zOffset
    );
    mcpPivot.position.copy(homeLocalPos);
    wristPivot.add(mcpPivot);

    // Subtle flush colored zone indicator dot on knuckle crest
    const dotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), indicatorMat);
    dotMesh.scale.set(1, 0.35, 1);
    dotMesh.position.set(0, spec.radius * 0.86, -0.02);
    mcpPivot.add(dotMesh);

    // Proximal phalanx (seamless capsule)
    const p1Mesh = new THREE.Mesh(
      createSeamlessPhalanxGeometry(spec.len1, spec.radius, spec.radius * 0.9),
      fingerSkinMat
    );
    p1Mesh.castShadow = true;
    p1Mesh.receiveShadow = true;
    mcpPivot.add(p1Mesh);

    // PIP joint
    const pipPivot = new THREE.Group();
    pipPivot.rotation.order = 'YXZ';
    pipPivot.position.set(0, 0, -spec.len1);
    mcpPivot.add(pipPivot);

    // Middle phalanx (seamless capsule)
    const p2Mesh = new THREE.Mesh(
      createSeamlessPhalanxGeometry(spec.len2, spec.radius * 0.9, spec.radius * 0.8),
      fingerSkinMat
    );
    p2Mesh.castShadow = true;
    p2Mesh.receiveShadow = true;
    pipPivot.add(p2Mesh);

    // DIP joint
    const dipPivot = new THREE.Group();
    dipPivot.rotation.order = 'YXZ';
    dipPivot.position.set(0, 0, -spec.len2);
    pipPivot.add(dipPivot);

    // Distal phalanx (seamless capsule ending in rounded fingertip)
    const p3Mesh = new THREE.Mesh(
      createSeamlessPhalanxGeometry(spec.len3, spec.radius * 0.8, spec.radius * 0.67),
      fingerSkinMat
    );
    p3Mesh.castShadow = true;
    p3Mesh.receiveShadow = true;
    dipPivot.add(p3Mesh);

    // Smooth curved almond fingernail tucked into distal tip
    const nailGeo = createRoundedFingernailGeometry(spec.radius * 1.32, spec.len3);
    const nailMesh = new THREE.Mesh(nailGeo, nailMat);
    nailMesh.position.set(0, spec.radius * 0.61, -spec.len3 * 0.72);
    nailMesh.rotation.x = 0.08;
    dipPivot.add(nailMesh);

    fingers[fingerId] = {
      fingerId,
      hand: side,
      isThumb: fType === 'THUMB',
      mcpPivot,
      pipPivot,
      dipPivot,
      homeLocalPos,
      lengths: { len1: spec.len1, len2: spec.len2, len3: spec.len3 },
      indicatorMat,
      skinMat: fingerSkinMat,
    };
  }

  return {
    side,
    mirrorSign,
    root,
    wristPivot,
    homeWorldPos,
    fingers,
  };
}

export function buildKeyboardDeck3D(): KeyboardDeckRig {
  const root = new THREE.Group();
  root.rotation.x = 0.06;

  const keysByCode = new Map<string, Key3DNode>();

  const cw = 8.15;
  const cd = 3.05;
  const r = 0.22;
  const caseShape = new THREE.Shape();
  caseShape.moveTo(-cw / 2 + r, -cd / 2);
  caseShape.lineTo(cw / 2 - r, -cd / 2);
  caseShape.quadraticCurveTo(cw / 2, -cd / 2, cw / 2, -cd / 2 + r);
  caseShape.lineTo(cw / 2, cd / 2 - r);
  caseShape.quadraticCurveTo(cw / 2, cd / 2, cw / 2 - r, cd / 2);
  caseShape.lineTo(-cw / 2 + r, cd / 2);
  caseShape.quadraticCurveTo(-cw / 2, cd / 2, -cw / 2, cd / 2 - r);
  caseShape.lineTo(-cw / 2, -cd / 2 + r);
  caseShape.quadraticCurveTo(-cw / 2, -cd / 2, -cw / 2 + r, -cd / 2);

  const chassisGeo = new THREE.ExtrudeGeometry(caseShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  chassisGeo.rotateX(Math.PI / 2);
  chassisGeo.center();

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c212b,
    roughness: 0.44,
    metalness: 0.3,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  chassis.position.set(0, -0.14, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  const plateGeo = new THREE.BoxGeometry(7.85, 0.05, 2.75);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.8,
    metalness: 0.15,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, 0.0, 0);
  plate.receiveShadow = true;
  root.add(plate);

  const unitW = 0.48;
  const gap = 0.04;
  const rowPitch = 0.50;
  const startZ = -1.0;

  const pendingWorldUpdates: Array<{ node: Key3DNode; mesh: THREE.Mesh }> = [];

  PHYSICAL_KEYBOARD_ROWS.forEach((row, rIdx) => {
    const totalUnits = row.reduce((s, k) => s + k.width, 0);
    const rowWidth = totalUnits * unitW + (row.length - 1) * gap;
    let cursorX = -rowWidth / 2;
    const z = startZ + rIdx * rowPitch;
    const isBottomFrosted = rIdx === 4;

    row.forEach((spec) => {
      const kw = spec.width * unitW;
      const x = cursorX + kw / 2;
      cursorX += kw + gap;

      const keyCapW = kw - 0.03;
      const keyCapD = 0.41;
      const keyCapH = 0.16;
      const capGeo = createRoundedKeycapGeometry(keyCapW, keyCapD, keyCapH);
      const legendTex = createKeyLegendDecalTexture(spec.qwertyLabel, isBottomFrosted);
      const zoneColor = new THREE.Color(FINGER_INFO[spec.finger].colorHex);

      // Sleek smoky translucent acrylic bottom row (matching Screenshot 3) vs matte charcoal PBT caps
      const capMat = isBottomFrosted
        ? new THREE.MeshPhysicalMaterial({
            color: 0x64748b,
            roughness: 0.18,
            metalness: 0.05,
            transparent: true,
            opacity: 0.62,
            clearcoat: 0.72,
            clearcoatRoughness: 0.12,
            emissive: zoneColor,
            emissiveIntensity: 0.03,
          })
        : new THREE.MeshStandardMaterial({
            color: spec.isHomeRow ? 0x2e3440 : 0x232833,
            roughness: 0.52,
            metalness: 0.1,
            emissive: zoneColor,
            emissiveIntensity: spec.isHomeRow ? 0.05 : 0.015,
          });

      const keyMesh = new THREE.Mesh(capGeo, capMat);
      const basePos = new THREE.Vector3(x, 0.10, z);
      keyMesh.position.copy(basePos);
      keyMesh.castShadow = true;
      keyMesh.receiveShadow = true;
      root.add(keyMesh);

      // Crisp flat top-face legend plane so letters never twist on CylinderGeometry UVs
      if (legendTex && spec.code !== 'Space') {
        const topW = (keyCapW * 0.5) / 1.24 * 1.65;
        const topD = (keyCapD * 0.5) / 1.24 * 1.65;
        const decalGeo = new THREE.PlaneGeometry(Math.min(topW, topD) * 0.9, Math.min(topW, topD) * 0.9);
        const decalMat = new THREE.MeshBasicMaterial({
          map: legendTex,
          transparent: true,
          depthWrite: false,
        });
        const decal = new THREE.Mesh(decalGeo, decalMat);
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(0, keyCapH / 2 + 0.002, 0);
        keyMesh.add(decal);
      }

      if (spec.code === 'KeyF' || spec.code === 'KeyJ') {
        const bump = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.018, 0.024),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3 })
        );
        bump.position.set(0, 0.086, 0.11);
        keyMesh.add(bump);
      }

      const node: Key3DNode = {
        spec,
        mesh: keyMesh,
        material: capMat,
        baseEmissiveHex: zoneColor.getHex(),
        baseEmissiveIntensity: spec.isHomeRow ? 0.05 : isBottomFrosted ? 0.03 : 0.015,
        basePos: basePos.clone(),
        worldTopPos: new THREE.Vector3(),
      };
      keysByCode.set(spec.code, node);
      pendingWorldUpdates.push({ node, mesh: keyMesh });
    });
  });

  root.updateMatrixWorld(true);
  pendingWorldUpdates.forEach(({ node, mesh }) => {
    node.worldTopPos.set(0, 0.085, 0);
    mesh.localToWorld(node.worldTopPos);
  });

  return { root, keysByCode };
}
