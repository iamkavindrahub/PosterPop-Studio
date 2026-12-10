import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { MaterialKey, PresetModelKey, PrintSmoothness } from '../types/studio';

let cachedSoftwareGl: boolean | null = null;

export interface PolymerPbrProfile {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  bumpScale: number;
}

export function getPolymerPbrProfile(
  material: MaterialKey,
  smoothness: PrintSmoothness,
): PolymerPbrProfile {
  const layerFactor = smoothness === 'extra' ? 0.55 : 1.0;
  switch (material) {
    case 'petg':
      return {
        roughness: 0.22,
        metalness: 0.08,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
        bumpScale: 0.008 * layerFactor,
      };
    case 'abs':
      return {
        roughness: 0.34,
        metalness: 0.14,
        clearcoat: 0.3,
        clearcoatRoughness: 0.32,
        bumpScale: 0.01 * layerFactor,
      };
    case 'tpu':
      return {
        roughness: 0.72,
        metalness: 0.02,
        clearcoat: 0.06,
        clearcoatRoughness: 0.8,
        bumpScale: 0.015 * layerFactor,
      };
    case 'pla':
    default:
      return {
        roughness: 0.42,
        metalness: 0.08,
        clearcoat: 0.18,
        clearcoatRoughness: 0.46,
        bumpScale: 0.012 * layerFactor,
      };
  }
}

export function createFdmLayerBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (let y = 0; y < canvas.height; y++) {
    const wave = Math.sin((y / 4) * Math.PI * 2) * 0.5 + 0.5;
    const v = Math.round(112 + wave * 88);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 14);
  return tex;
}

export function createPeiBuildPlateTexture(maxAnisotropy = 4): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Powder-coated PEI matte slate surface
  ctx.fillStyle = '#1E2026';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle deterministic micro-speckle powder coat grain
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const x = nextRand() * 1024;
    const y = nextRand() * 1024;
    const bright = nextRand() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.065)';
    ctx.fillRect(x, y, 2, 2);
  }

  const pad = 64;
  const inner = 1024 - pad * 2;
  const divisions = 16;
  const step = inner / divisions;

  // Fine 16x16 millimeter calibration grid
  for (let i = 0; i <= divisions; i++) {
    const pos = pad + i * step;
    const isMajor = i % 4 === 0;
    ctx.strokeStyle = isMajor ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = isMajor ? 2 : 1;

    ctx.beginPath();
    ctx.moveTo(pos, pad);
    ctx.lineTo(pos, 1024 - pad);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pad, pos);
    ctx.lineTo(1024 - pad, pos);
    ctx.stroke();
  }

  // Outer perimeter rule
  ctx.strokeStyle = 'rgba(200, 62, 43, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, inner, inner);

  // Corner L-brackets
  const tick = 32;
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 4;
  [
    [pad, pad, 1, 1],
    [1024 - pad, pad, -1, 1],
    [pad, 1024 - pad, 1, -1],
    [1024 - pad, 1024 - pad, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * tick, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * tick);
    ctx.stroke();
  });

  // Silkscreen front calibration label
  ctx.fillStyle = 'rgba(228, 228, 231, 0.55)';
  ctx.font = '600 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('256 × 256 MM · PEI BUILD SHEET', 512, 1024 - 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  return new THREE.CanvasTexture(canvas);
}

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function disposeObject3D(obj: THREE.Object3D | null): void {
  if (!obj) return;
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      child.geometry?.dispose();
    }
  });
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(r, hw * 0.9, hh * 0.9);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return shape;
}

export function createBuildPlateMesh(maxAnisotropy = 4): THREE.Group {
  const group = new THREE.Group();

  const plateShape = createRoundedRectShape(3.64, 3.64, 0.22);
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  plateGeo.rotateX(Math.PI / 2);

  const peiTex = createPeiBuildPlateTexture(maxAnisotropy);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x262830,
    roughness: 0.52,
    metalness: 0.45,
  });

  const plateMesh = new THREE.Mesh(plateGeo, rimMat);
  plateMesh.position.y = -0.655;
  plateMesh.receiveShadow = true;
  group.add(plateMesh);

  // Top calibrated PEI print sheet plane (offset +0.022 above base to prevent Z-fighting)
  const topGeo = new THREE.PlaneGeometry(3.38, 3.38);
  topGeo.rotateX(-Math.PI / 2);
  const topMat = new THREE.MeshStandardMaterial({
    map: peiTex || undefined,
    color: peiTex ? 0xffffff : 0x1e2026,
    roughness: 0.78,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const topSheet = new THREE.Mesh(topGeo, topMat);
  topSheet.position.y = -0.638;
  topSheet.receiveShadow = true;
  group.add(topSheet);

  // Dual front spring-steel pull tabs
  const tabShape = createRoundedRectShape(0.42, 0.18, 0.05);
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  tabGeo.rotateX(Math.PI / 2);

  [-0.95, 0.95].forEach((tx) => {
    const tab = new THREE.Mesh(tabGeo, rimMat);
    tab.position.set(tx, -0.652, 1.88);
    tab.receiveShadow = true;
    group.add(tab);
  });

  return group;
}

/**
 * Grounds any composite group so its lowest vertex rests cleanly at y = 0
 * and its X/Z center aligns with (0, 0).
 */
function normalizeGroupPivotToBottomCenter(group: THREE.Group): void {
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  box.getCenter(center);
  const offsetX = -center.x;
  const offsetY = -box.min.y;
  const offsetZ = -center.z;
  group.children.forEach((child) => {
    child.position.x += offsetX;
    child.position.y += offsetY;
    child.position.z += offsetZ;
  });
}

export function buildPresetGeometryGroup(
  modelKey: PresetModelKey,
  primaryMat: THREE.Material,
  accentMat: THREE.Material,
  wireOverlayMat: THREE.Material | null,
): THREE.Group {
  const group = new THREE.Group();

  const addPart = (
    geometry: THREE.BufferGeometry,
    mat: THREE.Material,
    pos?: [number, number, number],
    rot?: [number, number, number],
    scale?: [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    group.add(mesh);

    if (wireOverlayMat) {
      const overlay = new THREE.Mesh(geometry, wireOverlayMat);
      if (pos) overlay.position.set(pos[0], pos[1], pos[2]);
      if (rot) overlay.rotation.set(rot[0], rot[1], rot[2]);
      if (scale) overlay.scale.set(scale[0], scale[1], scale[2]);
      group.add(overlay);
    }
  };

  if (modelKey === 'tsuba') {
    // 1. Primary Silhouette: Traditional Mokko-Gata four-lobed guard body
    const tsubaShape = new THREE.Shape();
    const steps = 128;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = 1.06 + 0.085 * Math.cos(4 * a) - 0.02 * Math.cos(8 * a);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) tsubaShape.moveTo(x, y);
      else tsubaShape.lineTo(x, y);
    }

    // Tapered central blade tang slot (Nakago-ana)
    const tangHole = new THREE.Path();
    tangHole.moveTo(-0.068, -0.26);
    tangHole.lineTo(0.068, -0.26);
    tangHole.lineTo(0.088, 0.26);
    tangHole.lineTo(-0.088, 0.26);
    tangHole.closePath();
    tsubaShape.holes.push(tangHole);

    // Traditional dual kidney-shaped Hitsu-ana slots
    [-1, 1].forEach((side) => {
      const slot = new THREE.Path();
      const cx = side * 0.56;
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const rx = 0.16 + 0.03 * Math.cos(a);
        const ry = 0.27;
        const px = cx + Math.cos(a) * rx - side * 0.04 * Math.cos(a);
        const py = Math.sin(a) * ry;
        if (i === 0) slot.moveTo(px, py);
        else slot.lineTo(px, py);
      }
      tsubaShape.holes.push(slot);
    });

    const bodyGeo = new THREE.ExtrudeGeometry(tsubaShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.026,
      bevelSegments: 4,
    });
    bodyGeo.rotateX(Math.PI / 2);
    addPart(bodyGeo, primaryMat, [0, 0.15, 0]);

    // 2. Secondary Read: Stepped Seppa-dai oval washer flange around tang
    const seppaShape = new THREE.Shape();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const px = Math.cos(a) * 0.34;
      const py = Math.sin(a) * 0.44;
      if (i === 0) seppaShape.moveTo(px, py);
      else seppaShape.lineTo(px, py);
    }
    seppaShape.holes.push(tangHole);
    const seppaGeo = new THREE.ExtrudeGeometry(seppaShape, {
      depth: 0.19,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    seppaGeo.rotateX(Math.PI / 2);
    addPart(seppaGeo, accentMat, [0, 0.185, 0]);

    // 3. Accent Detail: Sculpted Fukurin beaded outer rim ring following the lobes
    const rimPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      const r = 1.03 + 0.082 * Math.cos(4 * a) - 0.018 * Math.cos(8 * a);
      rimPoints.push(new THREE.Vector3(Math.cos(a) * r, 0.165, Math.sin(a) * r));
    }
    const rimCurve = new THREE.CatmullRomCurve3(rimPoints, true);
    const rimTubeGeo = new THREE.TubeGeometry(rimCurve, 128, 0.032, 12, true);
    addPart(rimTubeGeo, accentMat);

    // 4. Radial Sukashi relief ribs bridging seppa-dai toward top & bottom lobes
    [-1, 1].forEach((dir) => {
      const ribShape = createRoundedRectShape(0.09, 0.46, 0.03);
      const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      ribGeo.rotateX(Math.PI / 2);
      addPart(ribGeo, accentMat, [0, 0.195, dir * 0.72]);
    });

    // Diagonal decorative fan spokes
    [0.62, -0.62, Math.PI - 0.62, Math.PI + 0.62].forEach((ang) => {
      const spokeGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.36, 12);
      spokeGeo.rotateZ(Math.PI / 2);
      addPart(
        spokeGeo,
        accentMat,
        [Math.cos(ang) * 0.78, 0.165, Math.sin(ang) * 0.78],
        [0, -ang, 0],
      );
    });
  } else if (modelKey === 'drone') {
    // 1. Primary Silhouette: True-X monolithic beveled CNC bottom plate
    const frameShape = new THREE.Shape();
    const armDist = 1.24;
    const angles = [0.68, -0.68, Math.PI - 0.68, Math.PI + 0.68];
    const pts: [number, number][] = [];
    // Build smooth continuous perimeter around center hub and 4 motor arms
    angles.forEach((ang) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const px = -sa;
      const py = ca;
      const tipX = ca * armDist;
      const tipY = sa * armDist;
      const motorPadR = 0.22;
      const armHalfW = 0.105;

      pts.push([ca * 0.42 + px * 0.18, sa * 0.42 + py * 0.18]);
      pts.push([tipX + px * armHalfW, tipY + py * armHalfW]);
      pts.push([tipX + ca * motorPadR + px * 0.12, tipY + sa * motorPadR + py * 0.12]);
      pts.push([tipX + ca * motorPadR - px * 0.12, tipY + sa * motorPadR - py * 0.12]);
      pts.push([tipX - px * armHalfW, tipY - py * armHalfW]);
      pts.push([ca * 0.42 - px * 0.18, sa * 0.42 - py * 0.18]);
    });

    // Draw smoother organic X-hull via rounded hull + arm extensions
    const centerHull = createRoundedRectShape(1.12, 0.76, 0.18);
    // Add weight-relief oval slot in center plate
    const centerCutout = createRoundedRectShape(0.42, 0.2, 0.08);
    centerHull.holes.push(centerCutout);

    const centerGeo = new THREE.ExtrudeGeometry(centerHull, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    centerGeo.rotateX(Math.PI / 2);
    addPart(centerGeo, primaryMat, [0, 0.098, 0]);

    // Tapered beveled carbon-style arms + arched motor guards
    angles.forEach((ang) => {
      const armShape = createRoundedRectShape(1.22, 0.18, 0.06);
      const armSlot = createRoundedRectShape(0.48, 0.06, 0.025);
      armShape.holes.push(armSlot);
      const armGeo = new THREE.ExtrudeGeometry(armShape, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 3,
      });
      armGeo.rotateX(Math.PI / 2);
      addPart(
        armGeo,
        primaryMat,
        [Math.cos(ang) * 0.74, 0.095, Math.sin(ang) * 0.74],
        [0, -ang, 0],
      );

      // Motor duct / prop guard ring + stator hub + shaft
      const mx = Math.cos(ang) * 1.28;
      const mz = Math.sin(ang) * 1.28;
      const ductGeo = new THREE.TorusGeometry(0.24, 0.036, 12, 32);
      addPart(ductGeo, accentMat, [mx, 0.13, mz], [Math.PI / 2, 0, 0]);

      const bellGeo = new THREE.CylinderGeometry(0.14, 0.155, 0.13, 24);
      addPart(bellGeo, accentMat, [mx, 0.115, mz]);

      const shaftGeo = new THREE.CylinderGeometry(0.038, 0.048, 0.22, 16);
      addPart(shaftGeo, primaryMat, [mx, 0.155, mz]);
    });

    // 2. Secondary Read: Beveled upper electronics canopy + flight-controller stack
    const stackGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.54, 0.54, 0.07), {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    stackGeo.rotateX(Math.PI / 2);
    addPart(stackGeo, accentMat, [0, 0.17, 0]);

    const topDeckShape = createRoundedRectShape(0.98, 0.62, 0.14);
    const batterySlot = createRoundedRectShape(0.32, 0.12, 0.04);
    topDeckShape.holes.push(batterySlot);
    const topDeckGeo = new THREE.ExtrudeGeometry(topDeckShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    topDeckGeo.rotateX(Math.PI / 2);
    addPart(topDeckGeo, primaryMat, [0, 0.34, 0]);

    // 3. Accent Detail: 4 Flanged anodized standoffs + front FPV camera cage + lens barrel
    [
      [-0.38, -0.22],
      [0.38, -0.22],
      [-0.38, 0.22],
      [0.38, 0.22],
    ].forEach(([sx, sz]) => {
      addPart(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 14), accentMat, [sx, 0.2, sz]);
    });

    // Front camera cheek plates & optical lens
    [-0.17, 0.17].forEach((cz) => {
      const cheekShape = createRoundedRectShape(0.24, 0.22, 0.05);
      const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      });
      addPart(cheekGeo, accentMat, [0.46, 0.22, cz - 0.02]);
    });
    const camBody = new THREE.ExtrudeGeometry(createRoundedRectShape(0.22, 0.22, 0.04), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    addPart(camBody, primaryMat, [0.44, 0.22, -0.12]);
    addPart(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 24), accentMat, [0.58, 0.22, 0], [0, 0, Math.PI / 2]);
  } else if (modelKey === 'enclosure') {
    // 1. Primary Silhouette: Beveled industrial housing with mounting flange ears
    const baseShape = createRoundedRectShape(1.88, 1.24, 0.18);
    const cavityShape = createRoundedRectShape(1.56, 0.94, 0.11);
    baseShape.holes.push(cavityShape);

    const floorGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.88, 1.24, 0.18), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    floorGeo.rotateX(Math.PI / 2);
    addPart(floorGeo, primaryMat, [0, 0.165, 0]);

    const wallGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    wallGeo.rotateX(Math.PI / 2);
    addPart(wallGeo, primaryMat, [0, 0.56, 0]);

    // Mounting flange feet on left/right ends
    [-1.02, 1.02].forEach((fx) => {
      const earShape = createRoundedRectShape(0.28, 0.72, 0.1);
      [-0.2, 0.2].forEach((hy) => {
        const boltHole = new THREE.Path();
        boltHole.absarc(0, hy, 0.048, 0, Math.PI * 2, false);
        earShape.holes.push(boltHole);
      });
      const earGeo = new THREE.ExtrudeGeometry(earShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      });
      earGeo.rotateX(Math.PI / 2);
      addPart(earGeo, primaryMat, [fx, 0.13, 0]);
    });

    // 2. Secondary Read: Elastomeric gasket collar + stepped vented lid
    const gasketGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.82, 1.18, 0.16), {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    gasketGeo.rotateX(Math.PI / 2);
    addPart(gasketGeo, accentMat, [0, 0.615, 0]);

    const lidShape = createRoundedRectShape(1.92, 1.28, 0.18);
    // Display bezel cutout window
    const screenHole = createRoundedRectShape(0.62, 0.44, 0.05);
    screenHole.curves.forEach(() => {});
    // Shift screen hole slightly left by rebuilding points directly
    const winHole = new THREE.Path();
    winHole.moveTo(-0.62, -0.2);
    winHole.lineTo(-0.08, -0.2);
    winHole.lineTo(-0.08, 0.2);
    winHole.lineTo(-0.62, 0.2);
    winHole.closePath();
    lidShape.holes.push(winHole);

    // 4 Cooling louver slots on right half of lid
    for (let v = 0; v < 4; v++) {
      const vy = -0.22 + v * 0.145;
      const slot = new THREE.Path();
      slot.moveTo(0.16, vy - 0.032);
      slot.lineTo(0.68, vy - 0.032);
      slot.lineTo(0.68, vy + 0.032);
      slot.lineTo(0.16, vy + 0.032);
      slot.closePath();
      lidShape.holes.push(slot);
    }

    const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    lidGeo.rotateX(Math.PI / 2);
    addPart(lidGeo, primaryMat, [0, 0.72, 0]);

    // Recessed OLED bezel insert under lid window
    const oledGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.58, 0.44, 0.04), {
      depth: 0.04,
      bevelEnabled: false,
    });
    oledGeo.rotateX(Math.PI / 2);
    addPart(oledGeo, accentMat, [-0.35, 0.655, 0]);

    // 3. Accent Detail: 4 Hex socket cap screws + threaded PG7 cable gland assembly
    [-0.78, 0.78].forEach((bx) => {
      [-0.46, 0.46].forEach((bz) => {
        addPart(new THREE.CylinderGeometry(0.055, 0.055, 0.075, 6), accentMat, [bx, 0.755, bz]);
      });
    });

    // PG7 Gland: bulkhead flange + hex locknut + tapered strain relief
    addPart(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 24), accentMat, [0.97, 0.34, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 6), primaryMat, [1.06, 0.34, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.CylinderGeometry(0.095, 0.125, 0.22, 20), accentMat, [1.2, 0.34, 0], [0, 0, Math.PI / 2]);
  } else if (modelKey === 'organizer') {
    // 1. Primary Silhouette: Swept ergonomic chamfered desk dock profile
    const profile = new THREE.Shape();
    profile.moveTo(-0.46, 0);
    profile.lineTo(0.46, 0);
    profile.lineTo(0.46, 0.16);
    profile.lineTo(0.32, 0.22);
    profile.lineTo(-0.18, 0.32);
    profile.lineTo(-0.44, 0.28);
    profile.lineTo(-0.46, 0.08);
    profile.closePath();

    const baseDeckGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 2.1,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.028,
      bevelSegments: 4,
    });
    baseDeckGeo.rotateY(Math.PI / 2);
    addPart(baseDeckGeo, primaryMat, [-1.05, 0.03, 0]);

    // 2. Secondary Read: Recessed bottom silicone grip foot strip
    const footGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.02, 0.8, 0.08), {
      depth: 0.035,
      bevelEnabled: false,
    });
    footGeo.rotateX(Math.PI / 2);
    addPart(footGeo, accentMat, [0, 0.035, 0]);

    // 3. Accent Detail: 6 Sculpted curved cable-retention saddles forming 5 tapered cord slots
    const saddleProfile = new THREE.Shape();
    saddleProfile.moveTo(-0.24, 0);
    saddleProfile.lineTo(0.24, 0);
    saddleProfile.quadraticCurveTo(0.26, 0.24, 0.14, 0.36);
    saddleProfile.quadraticCurveTo(0.0, 0.44, -0.14, 0.36);
    saddleProfile.quadraticCurveTo(-0.26, 0.24, -0.24, 0);

    for (let i = 0; i < 6; i++) {
      const xPos = -0.85 + i * 0.34;
      const finGeo = new THREE.ExtrudeGeometry(saddleProfile, {
        depth: 0.15,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.02,
        bevelSegments: 4,
      });
      finGeo.rotateY(Math.PI / 2);
      addPart(finGeo, i % 2 === 0 ? accentMat : primaryMat, [xPos - 0.075, 0.27, -0.05]);
    }

    // Rear angled magnetic cable guide bar
    const rearRailGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.04, 20);
    rearRailGeo.rotateZ(Math.PI / 2);
    addPart(rearRailGeo, accentMat, [0, 0.26, 0.31]);
  } else {
    // Katana Display Stand (Katana-Kake): Traditional swept crescent architecture
    // 1. Primary Silhouette: Chamfered stepped plinth base
    const basePlinth = new THREE.ExtrudeGeometry(createRoundedRectShape(2.14, 0.62, 0.1), {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    basePlinth.rotateX(Math.PI / 2);
    addPart(basePlinth, primaryMat, [0, 0.125, 0]);

    // 2. Secondary Read: Swept Torii-style uprights with deep curved crescent saddle horn
    const uprightShape = new THREE.Shape();
    uprightShape.moveTo(-0.24, 0);
    uprightShape.lineTo(0.24, 0);
    uprightShape.lineTo(0.17, 0.14);
    uprightShape.quadraticCurveTo(0.12, 0.56, 0.21, 0.94);
    // Right swept horn tip
    uprightShape.quadraticCurveTo(0.25, 1.06, 0.15, 1.1);
    uprightShape.quadraticCurveTo(0.08, 0.92, 0.0, 0.88);
    // Curved U-cradle bottom -> left swept horn tip
    uprightShape.quadraticCurveTo(-0.08, 0.92, -0.15, 1.1);
    uprightShape.quadraticCurveTo(-0.25, 1.06, -0.21, 0.94);
    uprightShape.quadraticCurveTo(-0.12, 0.56, -0.17, 0.14);
    uprightShape.closePath();

    const uprightGeo = new THREE.ExtrudeGeometry(uprightShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    uprightGeo.rotateY(Math.PI / 2);

    // Lower foot bracket collar + Felt cradle inlay
    const cradleShape = new THREE.Shape();
    cradleShape.absarc(0, 0.98, 0.125, Math.PI * 1.15, Math.PI * 1.85, false);
    cradleShape.absarc(0, 0.98, 0.088, Math.PI * 1.85, Math.PI * 1.15, true);
    cradleShape.closePath();
    const feltGeo = new THREE.ExtrudeGeometry(cradleShape, {
      depth: 0.135,
      bevelEnabled: false,
    });
    feltGeo.rotateY(Math.PI / 2);

    [-0.72, 0.72].forEach((ux) => {
      addPart(uprightGeo, primaryMat, [ux - 0.055, 0.11, 0]);
      addPart(feltGeo, accentMat, [ux - 0.067, 0.11, 0]);

      // Stepped mortise foot plinth
      const footGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.26, 0.52, 0.06), {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      footGeo.rotateX(Math.PI / 2);
      addPart(footGeo, accentMat, [ux, 0.175, 0]);
    });

    // 3. Accent Detail: Dual horizontal stretcher crossbars + central Kamon crest medallion
    const lowerBarGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.78, 0.12, 0.04), {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    addPart(lowerBarGeo, primaryMat, [0, 0.34, -0.045]);
    addPart(lowerBarGeo, accentMat, [0, 0.62, -0.045]);

    // Central Kamon family crest ring + boss
    addPart(new THREE.TorusGeometry(0.15, 0.025, 14, 36), accentMat, [0, 0.62, 0]);
    addPart(new THREE.CylinderGeometry(0.1, 0.1, 0.065, 24), primaryMat, [0, 0.62, 0], [Math.PI / 2, 0, 0]);
  }

  normalizeGroupPivotToBottomCenter(group);
  return group;
}

export function renderStudioThumbnails(): Record<PresetModelKey, string> {
  const keys: PresetModelKey[] = ['tsuba', 'drone', 'enclosure', 'organizer', 'stand'];
  const result = {} as Record<PresetModelKey, string>;

  if (typeof document === 'undefined') {
    keys.forEach((k) => {
      result[k] = '';
    });
    return result;
  }

  let webglSucceeded = false;
  try {
    const offRenderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    offRenderer.setPixelRatio(1);
    offRenderer.setSize(1200, 880, false);
    offRenderer.outputColorSpace = THREE.SRGBColorSpace;
    offRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    offRenderer.toneMappingExposure = 1.18;

    const pmrem = new THREE.PMREMGenerator(offRenderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const offScene = new THREE.Scene();
    offScene.background = new THREE.Color('#13151C');
    offScene.fog = new THREE.FogExp2('#13151C', 0.012);
    offScene.environment = envTex;

    const offCam = new THREE.PerspectiveCamera(34, 1200 / 880, 0.1, 50);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x27272a, 0.92);
    offScene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.52);
    keyLight.position.set(4.5, 7.2, 5.2);
    offScene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.62);
    rimLight.position.set(-4.5, 3.2, -4.2);
    offScene.add(rimLight);
    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.42);
    fillLight.position.set(-2.8, 2.2, 4);
    offScene.add(fillLight);

    const maxAniso = offRenderer.capabilities.getMaxAnisotropy?.() || 4;
    const peiPlate = createBuildPlateMesh(maxAniso);
    peiPlate.position.y = 0.63;
    offScene.add(peiPlate);

    const contactTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(2.6, 2.6);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex || undefined,
      color: 0x000000,
      transparent: true,
      opacity: contactTex ? 0.55 : 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.position.y = 0.002;
    offScene.add(contactPlane);

    const graphiteMat = new THREE.MeshPhysicalMaterial({
      color: 0x262830,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
    });
    const vermilionMat = new THREE.MeshPhysicalMaterial({
      color: 0xc83e2b,
      roughness: 0.26,
      metalness: 0.12,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
    });
    const warmSilverMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9d8d2,
      roughness: 0.24,
      metalness: 0.26,
      clearcoat: 0.46,
      clearcoatRoughness: 0.18,
    });

    keys.forEach((k) => {
      const primary = k === 'enclosure' ? warmSilverMat : graphiteMat;
      const meshGroup = buildPresetGeometryGroup(k, primary, vermilionMat, null);
      offScene.add(meshGroup);

      const box = new THREE.Box3().setFromObject(meshGroup);
      const center = new THREE.Vector3();
      box.getCenter(center);
      const size = new THREE.Vector3();
      box.getSize(size);
      const span = Math.max(size.x, size.y, size.z);
      const dist = span * 1.46;
      offCam.position.set(dist * 0.84, center.y + dist * 0.66, dist * 0.96);
      offCam.lookAt(center.x, center.y * 0.85, center.z);

      offRenderer.render(offScene, offCam);
      result[k] = offRenderer.domElement.toDataURL('image/png');
      offScene.remove(meshGroup);
      disposeObject3D(meshGroup);
    });

    disposeObject3D(peiPlate);
    contactGeo.dispose();
    contactMat.dispose();
    contactTex?.dispose();
    graphiteMat.dispose();
    vermilionMat.dispose();
    warmSilverMat.dispose();
    envTex.dispose();
    offRenderer.dispose();
    offRenderer.forceContextLoss();
    webglSucceeded = true;
  } catch {
    webglSucceeded = false;
  }

  if (!webglSucceeded) {
    keys.forEach((k) => {
      result[k] = generateFallbackThumbnail(k);
    });
  }

  return result;
}

function generateFallbackThumbnail(modelKey: PresetModelKey): string {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const W = 600;
  const H = 440;
  ctx.fillStyle = '#15161B';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#2E2E36';
  ctx.lineWidth = 1;
  const cx = W * 0.5;
  const cy = H * 0.56;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 32 - 120, cy + i * 16 + 60);
    ctx.lineTo(cx + i * 32 + 120, cy + i * 16 - 60);
    ctx.stroke();
  }

  ctx.fillStyle = '#C83E2B';
  ctx.strokeStyle = '#F4F4F5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 20, modelKey === 'tsuba' ? 105 : 118, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return canvas.toDataURL('image/png');
}
