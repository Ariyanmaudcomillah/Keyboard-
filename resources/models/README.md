# 3D Hand Assets & Blender GLB Replacement Guide

By default, **Typing Master Pro** renders a fully articulated, procedurally sculpted 3D skeletal hand rig (`src/animations/handModelBuilder.ts`) featuring:

- Separate Left and Right anatomical hands
- Five independently rigged fingers per hand with `MCP`, `PIP`, and `DIP` joints
- Color-coded finger-zone indicator rings matching the virtual keyboard
- Synchronized Home Row resting posture, key travel, keystroke depression, and return-to-home damping

## Replacing with a Custom Blender Rigged GLB Model

If you want to use a custom photorealistic or stylized Blender hand asset:

1. Export your rigged left/right hand mesh from Blender as a binary glTF (`.glb`) file with Y-up coordinates and scale normalized so palm width is approximately `1.0` scene unit.
2. Name the finger bones in your armature using standard anatomical bone names (`LeftIndex1`, `LeftIndex2`, `LeftIndex3`, `RightIndex1`, etc.).
3. Either:
   - Place the file at `public/models/hands_rigged.glb` before building, **or**
   - Load any local `.glb` / `.gltf` file at runtime inside the **3D Finger Guide** screen using the **Load Local GLB Model** button.

No external internet download is ever required.
