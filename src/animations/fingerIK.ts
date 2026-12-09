import * as THREE from 'three';

export interface FingerLengths {
  len1: number;
  len2: number;
  len3: number;
}

export interface FingerIKSolution {
  mcpRx: number;
  mcpRy: number;
  mcpRz: number;
  pipRx: number;
  dipRx: number;
  handShiftX: number;
  handShiftY: number;
  handShiftZ: number;
}

/**
 * Computes exact anatomical 3-joint finger angles (with YXZ Euler order on MCP)
 * plus natural palm translation so the distal fingertip pad lands precisely on
 * `tipTargetWorld`.
 *
 * Coordinate convention:
 * - Finger segments extend along local -Z from each pivot.
 * - Positive downward angle `alpha` below horizontal -Z corresponds to `rotation.x = -alpha`.
 * - MCP `rotation.order = 'YXZ'` applies pitch (Rx) in vertical plane then yaw (Ry) around world Y.
 */
export function solveFingerReachPose(params: {
  handHomeWorld: THREE.Vector3;
  mcpLocalPos: THREE.Vector3;
  lengths: FingerLengths;
  homeKeyWorld: THREE.Vector3;
  tipTargetWorld: THREE.Vector3;
  isThumb: boolean;
  mirrorSign: number; // +1 for left hand, -1 for right hand
  isTargetOrStrike: boolean;
}): FingerIKSolution {
  const {
    handHomeWorld,
    mcpLocalPos,
    lengths,
    homeKeyWorld,
    tipTargetWorld,
    isThumb,
    mirrorSign,
    isTargetOrStrike,
  } = params;

  const { len1: L1, len2: L2, len3: L3 } = lengths;

  // 1. Initial palm translation: glide ~65% of key offset for active finger, 0 for resting
  let handShiftX = isTargetOrStrike ? (tipTargetWorld.x - homeKeyWorld.x) * 0.65 : 0;
  let handShiftZ = isTargetOrStrike ? (tipTargetWorld.z - homeKeyWorld.z) * 0.72 : 0;
  let handShiftY = 0;

  // Comfortable distal downward angle (typist finger pads strike at ~58-68 deg)
  const tipAngle = isThumb ? 0.58 : isTargetOrStrike ? 1.08 : 1.02;
  const maxPlaneReach = (L1 + L2) * 0.96;

  // Compute current knuckle world pos and clamp palm shift if finger would over-stretch or splay too wide
  const computeDelta = () => {
    const kx = handHomeWorld.x + handShiftX + mcpLocalPos.x;
    const ky = handHomeWorld.y + handShiftY + mcpLocalPos.y;
    const kz = handHomeWorld.z + handShiftZ + mcpLocalPos.z;
    return {
      dx: tipTargetWorld.x - kx,
      dy: tipTargetWorld.y - ky,
      dz: tipTargetWorld.z - kz,
    };
  };

  let { dx, dy, dz } = computeDelta();

  // Enforce natural horizontal splay limits by shifting palm horizontally if needed
  const maxYaw = isThumb ? 0.95 : 0.42;
  const forwardZ = Math.max(0.25, -dz);
  const rawYaw = Math.atan2(-dx, forwardZ);
  if (Math.abs(rawYaw) > maxYaw && isTargetOrStrike) {
    const allowedDx = -Math.tan(Math.sign(rawYaw) * maxYaw) * forwardZ;
    handShiftX += dx - allowedDx;
    ({ dx, dy, dz } = computeDelta());
  }

  // Enforce 2-link DIP reach limits by translating palm closer if target is on far number/top row
  const horiz = Math.hypot(dx, dz);
  const fDipRaw = horiz - L3 * Math.cos(tipAngle);
  const dDipRaw = -dy - L3 * Math.sin(tipAngle);
  const rRaw = Math.hypot(fDipRaw, dDipRaw);

  if (rRaw > maxPlaneReach) {
    const scale = maxPlaneReach / rRaw;
    const desiredFDip = fDipRaw * scale;
    const desiredHoriz = desiredFDip + L3 * Math.cos(tipAngle);
    if (horiz > 0.001) {
      const pull = horiz - desiredHoriz;
      handShiftX += (dx / horiz) * pull;
      handShiftZ += (dz / horiz) * pull;
    }
    const desiredDDip = dDipRaw * scale;
    const desiredDown = desiredDDip + L3 * Math.sin(tipAngle);
    const currentDown = -dy;
    if (currentDown > desiredDown) {
      handShiftY -= currentDown - desiredDown;
    }
    ({ dx, dy, dz } = computeDelta());
  }

  const finalHoriz = Math.max(0.05, Math.hypot(dx, dz));
  const mcpRy = Math.atan2(-dx, -dz);

  const fDip = Math.max(0.05, finalHoriz - L3 * Math.cos(tipAngle));
  const dDip = -dy - L3 * Math.sin(tipAngle);

  const minR = Math.abs(L1 - L2) + 0.04;
  const maxR = (L1 + L2) * 0.992;
  const r = THREE.MathUtils.clamp(Math.hypot(fDip, dDip), minR, maxR);

  const phi = Math.atan2(dDip, fDip);
  const cosBeta = THREE.MathUtils.clamp((r * r + L1 * L1 - L2 * L2) / (2 * L1 * r), -1, 1);
  const beta = Math.acos(cosBeta);

  const cosQ2 = THREE.MathUtils.clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
  const q2 = Math.acos(cosQ2); // Positive downward curl at PIP

  // Arch up at knuckle (`phi - beta`), then curl downward at PIP (`+q2`) and DIP
  const theta1 = phi - beta;
  const theta2 = theta1 + q2;

  const mcpRx = -theta1;
  const pipRx = -q2;
  const dipRx = -(tipAngle - theta2);

  // Subtle anatomical pronation roll for thumb
  const mcpRz = isThumb ? -0.45 * mirrorSign : 0;

  return {
    mcpRx,
    mcpRy,
    mcpRz,
    pipRx,
    dipRx,
    handShiftX,
    handShiftY,
    handShiftZ,
  };
}

/**
 * Forward kinematics verification helper (used in unit tests and alignment checks):
 * returns the exact world position of the fingertip given solved angles & hand position.
 */
export function computeFingertipWorldPos(
  handWorldPos: THREE.Vector3,
  mcpLocalPos: THREE.Vector3,
  lengths: FingerLengths,
  sol: Pick<FingerIKSolution, 'mcpRx' | 'mcpRy' | 'pipRx' | 'dipRx'>
): THREE.Vector3 {
  const { len1: L1, len2: L2, len3: L3 } = lengths;
  const theta1 = -sol.mcpRx;
  const theta2 = theta1 - sol.pipRx;
  const theta3 = theta2 - sol.dipRx;

  const forward = L1 * Math.cos(theta1) + L2 * Math.cos(theta2) + L3 * Math.cos(theta3);
  const down = L1 * Math.sin(theta1) + L2 * Math.sin(theta2) + L3 * Math.sin(theta3);

  const worldX = handWorldPos.x + mcpLocalPos.x - forward * Math.sin(sol.mcpRy);
  const worldY = handWorldPos.y + mcpLocalPos.y - down;
  const worldZ = handWorldPos.z + mcpLocalPos.z - forward * Math.cos(sol.mcpRy);

  return new THREE.Vector3(worldX, worldY, worldZ);
}
