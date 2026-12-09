import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FINGER_INFO, HOME_ROW_CODES_BY_FINGER } from '../keyboard-layouts/physicalKeys';
import { FingerId } from '../shared/types';
import { FingerIKSolution, solveFingerReachPose } from './fingerIK';
import { Hand2DFallback } from './Hand2DFallback';
import {
  buildArticulatedHand,
  buildKeyboardDeck3D,
  FingerJointRig,
  HandRig,
  KeyboardDeckRig,
  LEFT_HAND_HOME_WORLD,
  RIGHT_HAND_HOME_WORLD,
} from './handModelBuilder';

interface Hand3DSceneProps {
  targetKeyCode?: string | null;
  targetFinger?: FingerId | null;
  pressedKeyCode?: string | null;
  shiftRequired?: boolean;
  animationsEnabled?: boolean;
  compact?: boolean;
  theme?: 'light' | 'dark';
  externalGlbUrl?: string | null;
  onModelStatusChange?: (status: string) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _colorTarget = new THREE.Color(0x0284c7);
const _colorPressed = new THREE.Color(0x10b981);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function hasAnyWebGLSupport(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export const Hand3DScene: React.FC<Hand3DSceneProps> = ({
  targetKeyCode = null,
  targetFinger = null,
  pressedKeyCode = null,
  shiftRequired = false,
  animationsEnabled = true,
  compact = false,
  theme = 'light',
  externalGlbUrl = null,
  onModelStatusChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [force2DFallback, setForce2DFallback] = useState<boolean>(() => !hasAnyWebGLSupport());
  const [cameraPreset, setCameraPreset] = useState<'typist' | 'top' | 'side'>('typist');

  const propsRef = useRef({
    targetKeyCode,
    targetFinger,
    pressedKeyCode,
    shiftRequired,
    animationsEnabled,
    theme,
    cameraPreset,
  });
  propsRef.current = {
    targetKeyCode,
    targetFinger,
    pressedKeyCode,
    shiftRequired,
    animationsEnabled,
    theme,
    cameraPreset,
  };

  const requestRenderRef = useRef<(() => void) | null>(null);
  const customGlbGroupRef = useRef<THREE.Group | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const proceduralHandsGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [targetKeyCode, targetFinger, pressedKeyCode, shiftRequired, theme, cameraPreset, animationsEnabled]);

  // Load optional user-provided or bundled GLB model if requested
  useEffect(() => {
    const scene = sceneRef.current;
    const procGroup = proceduralHandsGroupRef.current;
    if (!scene || !procGroup) return;

    if (!externalGlbUrl) {
      if (customGlbGroupRef.current) {
        scene.remove(customGlbGroupRef.current);
        customGlbGroupRef.current = null;
      }
      procGroup.visible = true;
      onModelStatusChange?.('Active: Articulated Sculpted 3D Human Hands');
      requestRenderRef.current?.();
      return;
    }

    const loader = new GLTFLoader();
    loader.load(
      externalGlbUrl,
      (gltf) => {
        if (customGlbGroupRef.current) {
          scene.remove(customGlbGroupRef.current);
        }
        const model = gltf.scene;
        model.position.set(0, 0.25, 0.8);
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        customGlbGroupRef.current = model;
        scene.add(model);
        procGroup.visible = false;
        onModelStatusChange?.('Loaded external GLB rigged model');
        requestRenderRef.current?.();
      },
      undefined,
      () => {
        procGroup.visible = true;
        onModelStatusChange?.('GLB file could not be parsed; using articulated 3D hand rig');
        requestRenderRef.current?.();
      }
    );
  }, [externalGlbUrl, onModelStatusChange]);

  useEffect(() => {
    if (force2DFallback || !mountRef.current) return;

    const container = mountRef.current;
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, compact ? 220 : 380);
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setForce2DFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const applySceneTheme = (t: 'light' | 'dark') => {
      const bgHex = t === 'dark' ? 0x0f172a : 0xeff3f8;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 12, 26);
    };
    applySceneTheme(propsRef.current.theme);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 3.65, 4.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-0.22, 0.22, 0.25);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.0;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.update();

    // Studio 3-point lighting for warm sculptural skin & sharp keycap bevels
    const hemiLight = new THREE.HemisphereLight(0xfff1e6, 0x334155, 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.42);
    keyLight.position.set(3.2, 6.8, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.48);
    fillLight.position.set(-4.5, 4.2, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-2.5, 3.8, -5.0);
    scene.add(rimLight);

    // Wide seamless desk surface blending smoothly into fog
    const deskGeo = new THREE.PlaneGeometry(80, 80);
    deskGeo.rotateX(-Math.PI / 2);
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.88,
      metalness: 0.04,
    });
    const deskMesh = new THREE.Mesh(deskGeo, deskMat);
    deskMesh.position.y = -0.32;
    deskMesh.receiveShadow = true;
    scene.add(deskMesh);

    const keyboardRig: KeyboardDeckRig = buildKeyboardDeck3D();
    scene.add(keyboardRig.root);

    const handsGroup = new THREE.Group();
    proceduralHandsGroupRef.current = handsGroup;
    scene.add(handsGroup);

    const leftHand: HandRig = buildArticulatedHand('left', LEFT_HAND_HOME_WORLD.clone());
    const rightHand: HandRig = buildArticulatedHand('right', RIGHT_HAND_HOME_WORLD.clone());
    handsGroup.add(leftHand.root);
    handsGroup.add(rightHand.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    onModelStatusChange?.('Active: Articulated Sculpted 3D Human Hands');

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let userControlling = false;
    let activePresetTarget: 'typist' | 'top' | 'side' | null = null;
    let lastPreset = propsRef.current.cameraPreset;

    const handleControlStart = () => {
      userControlling = true;
      activePresetTarget = null;
    };
    const handleControlEnd = () => {
      userControlling = false;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('end', handleControlEnd);
    controls.addEventListener('change', () => requestRender());

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const getThumbSpaceAdjustedPos = (
      fingerId: FingerId,
      rawPos: THREE.Vector3,
      out: THREE.Vector3
    ): THREE.Vector3 => {
      out.copy(rawPos);
      if (fingerId === 'L_THUMB') out.x -= 0.55;
      else if (fingerId === 'R_THUMB') out.x += 0.55;
      return out;
    };

    const updateHandPose = (
      handRig: HandRig,
      dt: number,
      activeFinger: FingerId | null,
      targetKeyCodeVal: string | null,
      pressedKeyVal: string | null,
      shiftReq: boolean,
      animateOn: boolean
    ): boolean => {
      let needsMore = false;
      const lambda = animateOn ? 15 : 60;

      const handOwnsActive =
        Boolean(activeFinger) &&
        ((handRig.side === 'left' && activeFinger!.startsWith('L_')) ||
          (handRig.side === 'right' && activeFinger!.startsWith('R_')));

      const isOppositeShiftHand =
        shiftReq &&
        Boolean(activeFinger) &&
        ((handRig.side === 'left' && activeFinger!.startsWith('R_')) ||
          (handRig.side === 'right' && activeFinger!.startsWith('L_')));

      let primaryFinger: FingerId | null = null;
      let primarySolution: FingerIKSolution | null = null;

      if (handOwnsActive && activeFinger && targetKeyCodeVal) {
        const targetNode = keyboardRig.keysByCode.get(targetKeyCodeVal);
        const fRig = handRig.fingers[activeFinger];
        const homeNode = keyboardRig.keysByCode.get(HOME_ROW_CODES_BY_FINGER[activeFinger]);
        if (targetNode && fRig && homeNode) {
          primaryFinger = activeFinger;
          const isPressing =
            pressedKeyVal === targetKeyCodeVal ||
            (pressedKeyVal ? keyboardRig.keysByCode.get(pressedKeyVal)?.spec.finger === activeFinger : false);

          const tipTarget = getThumbSpaceAdjustedPos(activeFinger, targetNode.worldTopPos, _vec3B);
          tipTarget.y += isPressing ? -0.025 : 0.045;

          const homeKeyTarget = getThumbSpaceAdjustedPos(activeFinger, homeNode.worldTopPos, _vec3C);

          primarySolution = solveFingerReachPose({
            handHomeWorld: handRig.homeWorldPos,
            mcpLocalPos: fRig.homeLocalPos,
            lengths: fRig.lengths,
            homeKeyWorld: homeKeyTarget,
            tipTargetWorld: tipTarget,
            isThumb: fRig.isThumb,
            mirrorSign: handRig.mirrorSign,
            isTargetOrStrike: true,
          });
        }
      } else if (isOppositeShiftHand) {
        const shiftFinger: FingerId = handRig.side === 'left' ? 'L_PINKY' : 'R_PINKY';
        const shiftCode = handRig.side === 'left' ? 'ShiftLeft' : 'ShiftRight';
        const fRig = handRig.fingers[shiftFinger];
        const shiftNode = keyboardRig.keysByCode.get(shiftCode);
        const homeNode = keyboardRig.keysByCode.get(HOME_ROW_CODES_BY_FINGER[shiftFinger]);
        if (fRig && shiftNode && homeNode) {
          primaryFinger = shiftFinger;
          _vec3B.copy(shiftNode.worldTopPos);
          _vec3B.y += 0.02;
          primarySolution = solveFingerReachPose({
            handHomeWorld: handRig.homeWorldPos,
            mcpLocalPos: fRig.homeLocalPos,
            lengths: fRig.lengths,
            homeKeyWorld: homeNode.worldTopPos,
            tipTargetWorld: _vec3B,
            isThumb: false,
            mirrorSign: handRig.mirrorSign,
            isTargetOrStrike: true,
          });
        }
      }

      // Compute smooth target hand root position
      _vec3A.copy(handRig.homeWorldPos);
      if (primarySolution) {
        _vec3A.x += primarySolution.handShiftX;
        _vec3A.y += primarySolution.handShiftY;
        _vec3A.z += primarySolution.handShiftZ;
      }

      handRig.root.position.x = THREE.MathUtils.damp(handRig.root.position.x, _vec3A.x, lambda, dt);
      handRig.root.position.y = THREE.MathUtils.damp(handRig.root.position.y, _vec3A.y, lambda, dt);
      handRig.root.position.z = THREE.MathUtils.damp(handRig.root.position.z, _vec3A.z, lambda, dt);

      // Subtle wrist pitch tilt when reaching forward/back
      const targetWristPitch = primarySolution ? THREE.MathUtils.clamp(-primarySolution.handShiftZ * 0.06, -0.08, 0.08) : 0;
      handRig.wristPivot.rotation.x = THREE.MathUtils.damp(
        handRig.wristPivot.rotation.x,
        targetWristPitch,
        lambda,
        dt
      );

      if (
        Math.abs(handRig.root.position.x - _vec3A.x) > 0.003 ||
        Math.abs(handRig.root.position.y - _vec3A.y) > 0.003 ||
        Math.abs(handRig.root.position.z - _vec3A.z) > 0.003
      ) {
        needsMore = true;
      }

      // Solve & apply per-finger angles
      Object.values(handRig.fingers).forEach((fRig: FingerJointRig | undefined) => {
        if (!fRig) return;

        let sol: FingerIKSolution;
        const isPrimary = fRig.fingerId === primaryFinger && primarySolution !== null;

        if (isPrimary && primarySolution) {
          sol = primarySolution;
        } else {
          // Relaxed home-row hover posture for non-active fingers (lifted slightly while palm moves)
          const homeCode = HOME_ROW_CODES_BY_FINGER[fRig.fingerId];
          const homeNode = keyboardRig.keysByCode.get(homeCode);
          if (homeNode) {
            const restTarget = getThumbSpaceAdjustedPos(fRig.fingerId, homeNode.worldTopPos, _vec3B);
            restTarget.y += primarySolution ? 0.14 : 0.075;
            const homeKeyTarget = getThumbSpaceAdjustedPos(fRig.fingerId, homeNode.worldTopPos, _vec3C);
            sol = solveFingerReachPose({
              handHomeWorld: handRig.homeWorldPos,
              mcpLocalPos: fRig.homeLocalPos,
              lengths: fRig.lengths,
              homeKeyWorld: homeKeyTarget,
              tipTargetWorld: restTarget,
              isThumb: fRig.isThumb,
              mirrorSign: handRig.mirrorSign,
              isTargetOrStrike: false,
            });
          } else {
            sol = {
              mcpRx: 0.15,
              mcpRy: 0,
              mcpRz: 0,
              pipRx: -1.1,
              dipRx: -0.1,
              handShiftX: 0,
              handShiftY: 0,
              handShiftZ: 0,
            };
          }
        }

        fRig.mcpPivot.rotation.x = THREE.MathUtils.damp(fRig.mcpPivot.rotation.x, sol.mcpRx, lambda, dt);
        fRig.mcpPivot.rotation.y = THREE.MathUtils.damp(fRig.mcpPivot.rotation.y, sol.mcpRy, lambda, dt);
        fRig.mcpPivot.rotation.z = THREE.MathUtils.damp(fRig.mcpPivot.rotation.z, sol.mcpRz, lambda, dt);
        fRig.pipPivot.rotation.x = THREE.MathUtils.damp(fRig.pipPivot.rotation.x, sol.pipRx, lambda, dt);
        fRig.dipPivot.rotation.x = THREE.MathUtils.damp(fRig.dipPivot.rotation.x, sol.dipRx, lambda, dt);

        if (
          Math.abs(fRig.mcpPivot.rotation.x - sol.mcpRx) > 0.004 ||
          Math.abs(fRig.mcpPivot.rotation.y - sol.mcpRy) > 0.004 ||
          Math.abs(fRig.pipPivot.rotation.x - sol.pipRx) > 0.004 ||
          Math.abs(fRig.dipPivot.rotation.x - sol.dipRx) > 0.004
        ) {
          needsMore = true;
        }

        const isStriking =
          pressedKeyVal !== null &&
          keyboardRig.keysByCode.get(pressedKeyVal)?.spec.finger === fRig.fingerId;
        const desiredEmissive = isStriking ? 1.1 : isPrimary ? 0.85 : 0.14;
        fRig.indicatorMat.emissiveIntensity = THREE.MathUtils.damp(
          fRig.indicatorMat.emissiveIntensity,
          desiredEmissive,
          12,
          dt
        );
      });

      return needsMore;
    };

    const stepScene = (dt: number): boolean => {
      const p = propsRef.current;
      applySceneTheme(p.theme);
      deskMat.color.setHex(p.theme === 'dark' ? 0x0f172a : 0xe6ecf4);

      if (p.cameraPreset !== lastPreset) {
        lastPreset = p.cameraPreset;
        activePresetTarget = p.cameraPreset;
      }

      let stillAnimating = false;

      if (activePresetTarget && !userControlling) {
        const camPos =
          activePresetTarget === 'top'
            ? _vec3A.set(-0.22, 7.2, 0.75)
            : activePresetTarget === 'side'
            ? _vec3A.set(5.2, 3.1, 3.6)
            : _vec3A.set(0, 3.65, 4.85);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camPos.x, 8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camPos.y, 8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camPos.z, 8, dt);
        if (camera.position.distanceTo(camPos) < 0.04) {
          activePresetTarget = null;
        } else {
          stillAnimating = true;
        }
      }

      // Update 3D keycap depression & highlight
      keyboardRig.keysByCode.forEach((node, code) => {
        const isPressed = p.pressedKeyCode === code;
        const isShiftHighlight =
          p.shiftRequired &&
          ((p.targetFinger?.startsWith('R_') && code === 'ShiftLeft') ||
            (p.targetFinger?.startsWith('L_') && code === 'ShiftRight'));
        const isTarget = p.targetKeyCode === code || isShiftHighlight;

        const targetY = isPressed ? node.basePos.y - 0.068 : node.basePos.y;
        node.mesh.position.y = THREE.MathUtils.damp(node.mesh.position.y, targetY, 18, dt);
        if (Math.abs(node.mesh.position.y - targetY) > 0.002) {
          stillAnimating = true;
        }

        if (isPressed) {
          node.material.emissive.copy(_colorPressed);
          node.material.emissiveIntensity = 0.85;
        } else if (isTarget) {
          node.material.emissive.copy(_colorTarget);
          node.material.emissiveIntensity = 0.72;
        } else {
          node.material.emissive.setHex(node.baseEmissiveHex);
          node.material.emissiveIntensity = node.baseEmissiveIntensity;
        }
      });

      const leftBusy = updateHandPose(
        leftHand,
        dt,
        p.targetFinger ?? null,
        p.targetKeyCode ?? null,
        p.pressedKeyCode ?? null,
        p.shiftRequired,
        p.animationsEnabled
      );
      const rightBusy = updateHandPose(
        rightHand,
        dt,
        p.targetFinger ?? null,
        p.targetKeyCode ?? null,
        p.pressedKeyCode ?? null,
        p.shiftRequired,
        p.animationsEnabled
      );

      if (leftBusy || rightBusy) {
        stillAnimating = true;
      }

      return stillAnimating;
    };

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const moving = stepScene(dt);
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || moving) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;
    requestRender();

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 320);
      const h = Math.max(mountRef.current.clientHeight, compact ? 220 : 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('end', handleControlEnd);
      controls.dispose();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      envTex.dispose();
      renderer.dispose();
      requestRenderRef.current = null;
    };
  }, [force2DFallback, compact, onModelStatusChange]);

  if (force2DFallback) {
    return (
      <div className="space-y-2">
        <Hand2DFallback
          activeFinger={targetFinger}
          activeKeyCode={targetKeyCode ?? undefined}
          pressedKeyCode={pressedKeyCode ?? undefined}
          shiftRequired={shiftRequired}
        />
        {hasAnyWebGLSupport() ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setForce2DFallback(false)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to 3D Hand View
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
      <div
        ref={mountRef}
        data-testid="hand-3d-canvas-container"
        data-active-finger={targetFinger ?? 'none'}
        data-target-key={targetKeyCode ?? 'none'}
        className={`w-full ${compact ? 'h-[240px]' : 'h-[400px]'}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span
            className="inline-block w-2.5 h-2.5 rounded-sm"
            style={{
              backgroundColor: targetFinger
                ? FINGER_INFO[targetFinger].colorHex
                : '#64748b',
            }}
          />
          <span>
            {targetFinger ? FINGER_INFO[targetFinger].label : 'Home Row Resting'}
          </span>
          {shiftRequired ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-amber-600 dark:text-amber-400">
                Hold opposite Shift
              </span>
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          {(['typist', 'top', 'side'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCameraPreset(preset)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cameraPreset === preset
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {preset === 'typist' ? 'Typist View' : preset === 'top' ? 'Top View' : 'Side View'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setForce2DFallback(true)}
            className="px-2.5 py-1 rounded-md font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            2D Guide
          </button>
        </div>
      </div>
    </div>
  );
};
