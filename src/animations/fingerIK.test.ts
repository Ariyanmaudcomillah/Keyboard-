import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { HOME_ROW_CODES_BY_FINGER } from '../keyboard-layouts/physicalKeys';
import { computeFingertipWorldPos, solveFingerReachPose } from './fingerIK';
import {
  buildArticulatedHand,
  buildKeyboardDeck3D,
  LEFT_HAND_HOME_WORLD,
  RIGHT_HAND_HOME_WORLD,
} from './handModelBuilder';

test('solveFingerReachPose lands fingertips accurately on every keyboard keycap', () => {
  const deck = buildKeyboardDeck3D();
  const leftHand = buildArticulatedHand('left', LEFT_HAND_HOME_WORLD.clone());
  const rightHand = buildArticulatedHand('right', RIGHT_HAND_HOME_WORLD.clone());

  const testCodes = [
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyF',
    'KeyG',
    'KeyH',
    'KeyJ',
    'KeyK',
    'KeyL',
    'Semicolon',
    'KeyQ',
    'KeyW',
    'KeyE',
    'KeyR',
    'KeyT',
    'KeyY',
    'KeyU',
    'KeyI',
    'KeyO',
    'KeyP',
    'KeyZ',
    'KeyB',
    'KeyM',
    'Digit1',
    'Digit5',
    'Digit0',
    'Backspace',
    'Enter',
    'Space',
  ];

  for (const code of testCodes) {
    const keyNode = deck.keysByCode.get(code);
    assert.ok(keyNode, `Missing 3D key node for ${code}`);

    const fingerId = keyNode.spec.finger;
    const isLeft = fingerId.startsWith('L_');
    const handRig = isLeft ? leftHand : rightHand;
    const fRig = handRig.fingers[fingerId];
    assert.ok(fRig, `Missing finger rig for ${fingerId}`);

    const homeKey = deck.keysByCode.get(HOME_ROW_CODES_BY_FINGER[fingerId])!;
    const targetPos = keyNode.worldTopPos.clone();
    const homePos = homeKey.worldTopPos.clone();
    if (fingerId === 'L_THUMB') targetPos.x -= 0.55;
    if (fingerId === 'R_THUMB') {
      targetPos.x += 0.55;
      homePos.x += 0.55;
    }

    const sol = solveFingerReachPose({
      handHomeWorld: handRig.homeWorldPos,
      mcpLocalPos: fRig.homeLocalPos,
      lengths: fRig.lengths,
      homeKeyWorld: homePos,
      tipTargetWorld: targetPos,
      isThumb: fRig.isThumb,
      mirrorSign: handRig.mirrorSign,
      isTargetOrStrike: true,
    });

    const solvedHandPos = new THREE.Vector3(
      handRig.homeWorldPos.x + sol.handShiftX,
      handRig.homeWorldPos.y + sol.handShiftY,
      handRig.homeWorldPos.z + sol.handShiftZ
    );

    const tipWorld = computeFingertipWorldPos(
      solvedHandPos,
      fRig.homeLocalPos,
      fRig.lengths,
      sol
    );

    const dist = tipWorld.distanceTo(targetPos);
    assert.ok(
      dist < 0.05,
      `Expected fingertip for ${code} (${fingerId}) within 0.05 of key top, got ${dist.toFixed(4)}`
    );
  }
});
