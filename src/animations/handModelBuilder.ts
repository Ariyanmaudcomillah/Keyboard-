import * as THREE from 'three';
import { FINGER_INFO, PHYSICAL_KEYBOARD_ROWS, PhysicalKeySpec } from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';

export interface FingerJointRig {
  fingerId: FingerId;
  hand: 'left' | 'right';
  mcpPivot: THREE.Group;
  pipPivot: THREE.Group;
  dipPivot: THREE.Group;
  homeLocalPos: THREE.Vector3;
  indicatorMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  baseMcpRotX: number;
  basePipRotX: number;
  baseDipRotX: number;
}

export interface HandRig {
  side: 'left' | 'right';
  root: THREE.Group;
  wristPivot: THREE.Group;
  homeWorldPos: THREE.Vector3;
  fingers: Partial<Record<FingerId, FingerJointRig>>;
}

export interface Key3DNode {
  spec: PhysicalKeySpec;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  basePos: THREE.Vector3;
  worldTopPos: THREE.Vector3;
}

export interface KeyboardDeckRig {
  root: THREE.Group;
  keysByCode: Map<string, Key3DNode>;
}

const FINGER_PROPORTIONS: Record<
  'THUMB' | 'INDEX' | 'MIDDLE' | 'RING' | 'PINKY',
  { len1: number; len2: number; len3: number; radius: number; xOffset: number; zOffset: number }
> = {
  THUMB: { len1: 0.44, len2: 0.36, len3: 0.28, radius: 0.135, xOffset: 0.62, zOffset: 0.45 },
  INDEX: { len1: 0.56, len2: 0.38, len3: 0.29, radius: 0.115, xOffset: 0.42, zOffset: -0.62 },
  MIDDLE: { len1: 0.62, len2: 0.43, len3: 0.31, radius: 0.118, xOffset: 0.14, zOffset: -0.66 },
  RING: { len1: 0.57, len2: 0.40, len3: 0.29, radius: 0.112, xOffset: -0.15, zOffset: -0.62 },
  PINKY: { len1: 0.45, len2: 0.31, len3: 0.24, radius: 0.098, xOffset: -0.43, zOffset: -0.52 },
};

function createTaperedPhalanxGeometry(length: number, rBottom: number, rTop: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -t * length; // Extend forward/downward along -Z after pivot rotation, or -Y
    const bulge = Math.sin(t * Math.PI) * 0.012;
    const r = THREE.MathUtils.lerp(rBottom, rTop, t) + bulge;
    pts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.rotateX(Math.PI / 2); // Orient phalanx along -Z (pointing toward keys)
  return geo;
}

function createPalmGeometry(mirrorSign: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.52 * mirrorSign, -0.58);
  shape.quadraticCurveTo(-0.58 * mirrorSign, 0.0, -0.48 * mirrorSign, 0.56);
  shape.quadraticCurveTo(0, 0.66, 0.48 * mirrorSign, 0.54);
  shape.quadraticCurveTo(0.64 * mirrorSign, 0.15, 0.52 * mirrorSign, -0.52);
  shape.quadraticCurveTo(0, -0.66, -0.52 * mirrorSign, -0.58);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

export function buildArticulatedHand(side: 'left' | 'right', homeWorldPos: THREE.Vector3): HandRig {
  const mirrorSign = side === 'left' ? 1 : -1;
  const root = new THREE.Group();
  root.position.copy(homeWorldPos);

  const wristPivot = new THREE.Group();
  root.add(wristPivot);

  const baseSkinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b89c,
    roughness: 0.58,
    metalness: 0.04,
  });

  const nailMat = new THREE.MeshStandardMaterial({
    color: 0xf7dfd4,
    roughness: 0.24,
    metalness: 0.06,
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.18,
  });

  // 1. Forearm / Wrist transition
  const wristGeo = new THREE.CylinderGeometry(0.42, 0.47, 0.85, 16);
  wristGeo.rotateX(Math.PI / 2);
  const wristMesh = new THREE.Mesh(wristGeo, baseSkinMat);
  wristMesh.position.set(0, -0.04, 0.92);
  wristMesh.castShadow = true;
  wristMesh.receiveShadow = true;
  wristPivot.add(wristMesh);

  const cuffGeo = new THREE.CylinderGeometry(0.49, 0.51, 0.45, 16);
  cuffGeo.rotateX(Math.PI / 2);
  const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat);
  cuffMesh.position.set(0, -0.05, 1.38);
  wristPivot.add(cuffMesh);

  // 2. Sculpted Palm
  const palmGeo = createPalmGeometry(mirrorSign);
  const palmMesh = new THREE.Mesh(palmGeo, baseSkinMat);
  palmMesh.position.set(0, 0, 0);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  wristPivot.add(palmMesh);

  // Thenar thumb muscle pad
  const padGeo = new THREE.SphereGeometry(0.28, 14, 12);
  padGeo.scale(1.1, 0.65, 1.35);
  const padMesh = new THREE.Mesh(padGeo, baseSkinMat);
  padMesh.position.set(0.38 * mirrorSign, -0.08, 0.22);
  wristPivot.add(padMesh);

  // 3. Five Articulated Fingers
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
      emissiveIntensity: 0.12,
      roughness: 0.35,
      metalness: 0.2,
    });

    const mcpPivot = new THREE.Group();
    const homeLocalPos = new THREE.Vector3(
      spec.xOffset * mirrorSign,
      0.04,
      spec.zOffset
    );
    mcpPivot.position.copy(homeLocalPos);

    if (fType === 'THUMB') {
      mcpPivot.rotation.set(0.18, -0.45 * mirrorSign, -0.35 * mirrorSign);
    } else {
      mcpPivot.rotation.set(0.24, 0, 0);
    }
    wristPivot.add(mcpPivot);

    // Knuckle joint sphere
    const knuckleGeo = new THREE.SphereGeometry(spec.radius * 1.04, 12, 10);
    const knuckleMesh = new THREE.Mesh(knuckleGeo, fingerSkinMat);
    mcpPivot.add(knuckleMesh);

    // Color-coded zone identification ring on proximal segment
    const ringGeo = new THREE.TorusGeometry(spec.radius * 1.05, 0.022, 8, 18);
    const ringMesh = new THREE.Mesh(ringGeo, indicatorMat);
    ringMesh.position.set(0, 0, -spec.len1 * 0.28);
    mcpPivot.add(ringMesh);

    // Proximal phalanx
    const p1Geo = createTaperedPhalanxGeometry(spec.len1, spec.radius, spec.radius * 0.88);
    const p1Mesh = new THREE.Mesh(p1Geo, fingerSkinMat);
    p1Mesh.castShadow = true;
    mcpPivot.add(p1Mesh);

    // PIP joint
    const pipPivot = new THREE.Group();
    pipPivot.position.set(0, 0, -spec.len1);
    const basePipRotX = fType === 'THUMB' ? 0.18 : 0.42;
    pipPivot.rotation.x = basePipRotX;
    mcpPivot.add(pipPivot);

    const pipJoint = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 0.9, 10, 10),
      fingerSkinMat
    );
    pipPivot.add(pipJoint);

    // Middle phalanx
    const p2Geo = createTaperedPhalanxGeometry(spec.len2, spec.radius * 0.88, spec.radius * 0.78);
    const p2Mesh = new THREE.Mesh(p2Geo, fingerSkinMat);
    p2Mesh.castShadow = true;
    pipPivot.add(p2Mesh);

    // DIP joint
    const dipPivot = new THREE.Group();
    dipPivot.position.set(0, 0, -spec.len2);
    const baseDipRotX = fType === 'THUMB' ? 0.15 : 0.32;
    dipPivot.rotation.x = baseDipRotX;
    pipPivot.add(dipPivot);

    const dipJoint = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 0.78, 10, 10),
      fingerSkinMat
    );
    dipPivot.add(dipJoint);

    // Distal phalanx + rounded fingertip
    const p3Geo = createTaperedPhalanxGeometry(spec.len3, spec.radius * 0.78, spec.radius * 0.64);
    const p3Mesh = new THREE.Mesh(p3Geo, fingerSkinMat);
    p3Mesh.castShadow = true;
    dipPivot.add(p3Mesh);

    const tipMesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 0.65, 10, 10),
      fingerSkinMat
    );
    tipMesh.position.set(0, 0, -spec.len3);
    dipPivot.add(tipMesh);

    // Fingernail plate
    const nailGeo = new THREE.BoxGeometry(spec.radius * 1.05, 0.025, spec.len3 * 0.58);
    const nailMesh = new THREE.Mesh(nailGeo, nailMat);
    nailMesh.position.set(0, spec.radius * 0.62, -spec.len3 * 0.68);
    dipPivot.add(nailMesh);

    fingers[fingerId] = {
      fingerId,
      hand: side,
      mcpPivot,
      pipPivot,
      dipPivot,
      homeLocalPos,
      indicatorMat,
      skinMat: fingerSkinMat,
      baseMcpRotX: mcpPivot.rotation.x,
      basePipRotX,
      baseDipRotX,
    };
  }

  return {
    side,
    root,
    wristPivot,
    homeWorldPos,
    fingers,
  };
}

export function buildKeyboardDeck3D(): KeyboardDeckRig {
  const root = new THREE.Group();
  const keysByCode = new Map<string, Key3DNode>();

  // Machined aluminum chassis base
  const chassisGeo = new THREE.BoxGeometry(7.9, 0.24, 2.95);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.65,
  });
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  chassis.position.set(0, -0.14, 0);
  chassis.receiveShadow = true;
  root.add(chassis);

  // Subtle recessed keybed plate
  const plateGeo = new THREE.BoxGeometry(7.6, 0.04, 2.68);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.7,
    metalness: 0.2,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, -0.01, 0);
  root.add(plate);

  const unitW = 0.48;
  const gap = 0.04;
  const rowPitch = 0.50;
  const startZ = -1.0;

  PHYSICAL_KEYBOARD_ROWS.forEach((row, rIdx) => {
    const totalUnits = row.reduce((s, k) => s + k.width, 0);
    const rowWidth = totalUnits * unitW + (row.length - 1) * gap;
    let cursorX = -rowWidth / 2;
    const z = startZ + rIdx * rowPitch;

    row.forEach((spec) => {
      const kw = spec.width * unitW;
      const x = cursorX + kw / 2;
      cursorX += kw + gap;

      const capGeo = new THREE.BoxGeometry(kw - 0.02, 0.14, 0.42);
      const zoneColor = new THREE.Color(FINGER_INFO[spec.finger].colorHex);
      const baseColor = spec.isHomeRow ? 0x334155 : spec.isModifier ? 0x1e293b : 0x263244;

      const capMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.5,
        metalness: 0.12,
        emissive: zoneColor,
        emissiveIntensity: spec.isHomeRow ? 0.08 : 0.02,
      });

      const keyMesh = new THREE.Mesh(capGeo, capMat);
      const basePos = new THREE.Vector3(x, 0.08, z);
      keyMesh.position.copy(basePos);
      keyMesh.castShadow = true;
      keyMesh.receiveShadow = true;
      root.add(keyMesh);

      // Home row tactile bump on F and J
      if (spec.code === 'KeyF' || spec.code === 'KeyJ') {
        const bump = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.025, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3 })
        );
        bump.position.set(0, 0.075, 0.1);
        keyMesh.add(bump);
      }

      keysByCode.set(spec.code, {
        spec,
        mesh: keyMesh,
        material: capMat,
        basePos: basePos.clone(),
        worldTopPos: new THREE.Vector3(x, 0.18, z),
      });
    });
  });

  return { root, keysByCode };
}
