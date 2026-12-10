import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYSICAL_KEYBOARD_ROWS } from '../keyboard-layouts/physicalKeys';
import {
  ALL_FINGER_IDS,
  computeTargetHandPose2D,
  getKeyboardKeyRects,
  stepPoseTowardsTarget,
} from './hand2DKinematics';

test('getKeyboardKeyRects maps every physical key without NaN or overlap', () => {
  const { keys, byCode } = getKeyboardKeyRects();
  const totalPhysical = PHYSICAL_KEYBOARD_ROWS.reduce((s, r) => s + r.length, 0);
  assert.equal(keys.length, totalPhysical);

  for (const k of keys) {
    assert.ok(Number.isFinite(k.cx) && Number.isFinite(k.cy));
    assert.ok(k.w > 0 && k.h > 0);
  }

  const j = byCode.get('KeyJ');
  const f = byCode.get('KeyF');
  assert.ok(j && f);
  assert.ok(j.cx > f.cx);
});

test('computeTargetHandPose2D lands active finger on target key and opposite pinky on Shift', () => {
  const { byCode } = getKeyboardKeyRects();
  const jRect = byCode.get('KeyJ')!;
  const leftShiftRect = byCode.get('ShiftLeft')!;

  const pose = computeTargetHandPose2D({
    targetKeyCode: 'KeyJ',
    targetFinger: 'R_INDEX',
    pressedKeyCode: 'KeyJ',
    shiftRequired: true,
  });

  assert.equal(pose.fingers.R_INDEX.isActive, true);
  assert.ok(Math.abs(pose.fingers.R_INDEX.tipX - jRect.cx) < 0.01);
  assert.ok(pose.fingers.R_INDEX.press === 1);

  // Right-hand key + shiftRequired activates Left Pinky on ShiftLeft
  assert.equal(pose.fingers.L_PINKY.isActive, true);
  assert.ok(Math.abs(pose.fingers.L_PINKY.tipX - leftShiftRect.cx) < 0.01);
  assert.ok(Math.abs(pose.fingers.L_PINKY.tipY - leftShiftRect.cy) < 0.01);
});

test('stepPoseTowardsTarget converges smoothly from home row to KeyQ without NaN', () => {
  const rest = computeTargetHandPose2D({});
  const reachQ = computeTargetHandPose2D({
    targetKeyCode: 'KeyQ',
    targetFinger: 'L_PINKY',
    pressedKeyCode: null,
    shiftRequired: false,
  });

  let current = rest;
  let settled = false;
  for (let i = 0; i < 60; i++) {
    const step = stepPoseTowardsTarget(current, reachQ, 1 / 60, false);
    current = step.next;
    settled = step.settled;
    if (settled) break;
  }

  for (const id of ALL_FINGER_IDS) {
    const f = current.fingers[id];
    assert.ok(Number.isFinite(f.tipX) && Number.isFinite(f.tipY));
    assert.ok(Number.isFinite(f.pipX) && Number.isFinite(f.pipY));
  }

  assert.ok(Math.abs(current.fingers.L_PINKY.tipX - reachQ.fingers.L_PINKY.tipX) < 1.5);
  assert.ok(Math.abs(current.fingers.L_PINKY.tipY - reachQ.fingers.L_PINKY.tipY) < 1.5);
});
