import JSZip from 'jszip';
import type { ParsedMeshMetrics } from '../types/studio';

function quantizeCoord(v: number): number {
  return Math.round(v * 1000);
}

function makeEdgeKey(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): string {
  const k1 = `${quantizeCoord(ax)},${quantizeCoord(ay)},${quantizeCoord(az)}`;
  const k2 = `${quantizeCoord(bx)},${quantizeCoord(by)},${quantizeCoord(bz)}`;
  return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
}

export function computeMeshMetricsFromPositions(
  positions: Float32Array,
): ParsedMeshMetrics | null {
  const triCount = Math.floor(positions.length / 9);
  if (triCount === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let signedVol6 = 0;
  let totalArea = 0;

  const checkTopology = triCount <= 60000;
  const edgeCounts = checkTopology ? new Map<string, number>() : null;

  for (let i = 0; i < triCount; i++) {
    const base = i * 9;
    const ax = positions[base];
    const ay = positions[base + 1];
    const az = positions[base + 2];
    const bx = positions[base + 3];
    const by = positions[base + 4];
    const bz = positions[base + 5];
    const cx = positions[base + 6];
    const cy = positions[base + 7];
    const cz = positions[base + 8];

    if (
      !Number.isFinite(ax) ||
      !Number.isFinite(ay) ||
      !Number.isFinite(az) ||
      !Number.isFinite(bx) ||
      !Number.isFinite(by) ||
      !Number.isFinite(bz) ||
      !Number.isFinite(cx) ||
      !Number.isFinite(cy) ||
      !Number.isFinite(cz)
    ) {
      continue;
    }

    if (ax < minX) minX = ax;
    if (ax > maxX) maxX = ax;
    if (ay < minY) minY = ay;
    if (ay > maxY) maxY = ay;
    if (az < minZ) minZ = az;
    if (az > maxZ) maxZ = az;

    if (bx < minX) minX = bx;
    if (bx > maxX) maxX = bx;
    if (by < minY) minY = by;
    if (by > maxY) maxY = by;
    if (bz < minZ) minZ = bz;
    if (bz > maxZ) maxZ = bz;

    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
    if (cz < minZ) minZ = cz;
    if (cz > maxZ) maxZ = cz;

    signedVol6 +=
      ax * (by * cz - bz * cy) -
      ay * (bx * cz - bz * cx) +
      az * (bx * cy - by * cx);

    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;
    const crx = aby * acz - abz * acy;
    const cry = abz * acx - abx * acz;
    const crz = abx * acy - aby * acx;
    totalArea += 0.5 * Math.sqrt(crx * crx + cry * cry + crz * crz);

    if (edgeCounts) {
      const e1 = makeEdgeKey(ax, ay, az, bx, by, bz);
      const e2 = makeEdgeKey(bx, by, bz, cx, cy, cz);
      const e3 = makeEdgeKey(cx, cy, cz, ax, ay, az);
      edgeCounts.set(e1, (edgeCounts.get(e1) || 0) + 1);
      edgeCounts.set(e2, (edgeCounts.get(e2) || 0) + 1);
      edgeCounts.set(e3, (edgeCounts.get(e3) || 0) + 1);
    }
  }

  if (!Number.isFinite(minX)) return null;

  const sx = Math.max(0.01, maxX - minX);
  const sy = Math.max(0.01, maxY - minY);
  const sz = Math.max(0.01, maxZ - minZ);
  const bboxVolMm3 = sx * sy * sz;
  const meshVolMm3 = Math.abs(signedVol6) / 6.0;
  const shellFloorMm3 = Math.min(bboxVolMm3 * 0.45, totalArea * 1.1);
  const effectiveVolMm3 =
    meshVolMm3 > bboxVolMm3 * 0.02
      ? Math.max(meshVolMm3, shellFloorMm3 * 0.65)
      : Math.max(shellFloorMm3, bboxVolMm3 * 0.28);

  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  if (edgeCounts) {
    for (const count of edgeCounts.values()) {
      if (count === 1) boundaryEdges += 1;
      else if (count > 2) nonManifoldEdges += 1;
    }
  }
  const watertight = checkTopology ? boundaryEdges === 0 && nonManifoldEdges === 0 : true;

  return {
    positions,
    triangleCount: triCount,
    size: { x: sx, y: sy, z: sz },
    volumeCm3: Math.max(0.0001, effectiveVolMm3 / 1000),
    areaCm2: Math.max(0.01, totalArea / 100),
    watertight,
    nonManifoldEdges,
    boundaryEdges,
  };
}

export function parseBinarySTL(arrayBuffer: ArrayBuffer): ParsedMeshMetrics | null {
  if (!arrayBuffer || arrayBuffer.byteLength < 84) return null;
  const view = new DataView(arrayBuffer);
  const triangleCount = view.getUint32(80, true);
  const expectedBytes = 84 + triangleCount * 50;
  if (
    triangleCount === 0 ||
    triangleCount > 2_500_000 ||
    expectedBytes !== arrayBuffer.byteLength
  ) {
    return null;
  }

  const positions = new Float32Array(triangleCount * 9);
  let offset = 84;
  for (let i = 0; i < triangleCount; i++) {
    offset += 12; // normal vector
    const base = i * 9;
    for (let v = 0; v < 9; v++) {
      positions[base + v] = view.getFloat32(offset, true);
      offset += 4;
    }
    offset += 2; // attribute byte count
  }

  return computeMeshMetricsFromPositions(positions);
}

export function parseASCIISTL(text: string): ParsedMeshMetrics | null {
  if (!text) return null;
  const vertexRegex =
    /vertex\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/g;
  const coords: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = vertexRegex.exec(text)) !== null) {
    coords.push(parseFloat(match[1]), parseFloat(match[2]), parseFloat(match[3]));
  }
  if (coords.length < 9) return null;
  return computeMeshMetricsFromPositions(new Float32Array(coords));
}

export function parseSTL(arrayBuffer: ArrayBuffer): ParsedMeshMetrics | null {
  const binaryResult = parseBinarySTL(arrayBuffer);
  if (binaryResult) return binaryResult;
  const text = new TextDecoder('utf-8', { fatal: false }).decode(arrayBuffer);
  return parseASCIISTL(text);
}

export function parseOBJ(text: string): ParsedMeshMetrics | null {
  if (!text) return null;
  const vertices: number[] = [];
  const triCoords: number[] = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts[0] === 'v' && parts.length >= 4) {
      const vx = parseFloat(parts[1]);
      const vy = parseFloat(parts[2]);
      const vz = parseFloat(parts[3]);
      if (!Number.isNaN(vx) && !Number.isNaN(vy) && !Number.isNaN(vz)) {
        vertices.push(vx, vy, vz);
      }
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const faceIndices: number[] = [];
      for (let j = 1; j < parts.length; j++) {
        const vToken = parts[j].split('/')[0];
        let idx = parseInt(vToken, 10);
        if (Number.isNaN(idx)) continue;
        if (idx < 0) idx = vertices.length / 3 + idx;
        else idx -= 1;
        faceIndices.push(idx);
      }
      for (let t = 1; t < faceIndices.length - 1; t++) {
        const i0 = faceIndices[0] * 3;
        const i1 = faceIndices[t] * 3;
        const i2 = faceIndices[t + 1] * 3;
        if (
          vertices[i0 + 2] !== undefined &&
          vertices[i1 + 2] !== undefined &&
          vertices[i2 + 2] !== undefined
        ) {
          triCoords.push(
            vertices[i0],
            vertices[i0 + 1],
            vertices[i0 + 2],
            vertices[i1],
            vertices[i1 + 1],
            vertices[i1 + 2],
            vertices[i2],
            vertices[i2 + 1],
            vertices[i2 + 2],
          );
        }
      }
    }
  }

  if (triCoords.length < 9) return null;
  return computeMeshMetricsFromPositions(new Float32Array(triCoords));
}

function applyTransformToPoint(
  x: number,
  y: number,
  z: number,
  matrixArr: number[] | null,
): [number, number, number] {
  if (!matrixArr || matrixArr.length < 12) return [x, y, z];
  return [
    x * matrixArr[0] + y * matrixArr[3] + z * matrixArr[6] + matrixArr[9],
    x * matrixArr[1] + y * matrixArr[4] + z * matrixArr[7] + matrixArr[10],
    x * matrixArr[2] + y * matrixArr[5] + z * matrixArr[8] + matrixArr[11],
  ];
}

function parseTransformAttr(str: string | null): number[] | null {
  if (!str) return null;
  const nums = str.trim().split(/\s+/).map(Number);
  return nums.length >= 12 && nums.every((n) => !Number.isNaN(n)) ? nums : null;
}

export async function parse3MF(arrayBuffer: ArrayBuffer): Promise<ParsedMeshMetrics | null> {
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const modelFiles = Object.keys(zip.files).filter((name) =>
      name.toLowerCase().endsWith('.model'),
    );
    if (modelFiles.length === 0) return null;

    const xmlMap: Record<string, string> = {};
    for (const fileName of modelFiles) {
      const normKey = fileName.replace(/^\/+/, '');
      xmlMap[normKey] = await zip.files[fileName].async('text');
    }

    const fileKeys = Object.keys(xmlMap);
    const parser = new DOMParser();
    const docsByPath: Record<string, Document> = {};
    const objectsByPathAndId: Record<string, Record<string, Element>> = {};
    let unitScaleToMm = 1;

    for (const pathKey of fileKeys) {
      const doc = parser.parseFromString(xmlMap[pathKey], 'application/xml');
      docsByPath[pathKey] = doc;
      const modelEl = doc.getElementsByTagName('model')[0];
      if (modelEl) {
        const unitAttr = (modelEl.getAttribute('unit') || 'millimeter').toLowerCase();
        if (unitAttr === 'centimeter') unitScaleToMm = 10;
        else if (unitAttr === 'meter') unitScaleToMm = 1000;
        else if (unitAttr === 'inch') unitScaleToMm = 25.4;
        else if (unitAttr === 'foot') unitScaleToMm = 304.8;
        else if (unitAttr === 'micron') unitScaleToMm = 0.001;
      }

      objectsByPathAndId[pathKey] = {};
      const objNodes = doc.getElementsByTagName('object');
      for (let i = 0; i < objNodes.length; i++) {
        const obj = objNodes[i];
        const id = obj.getAttribute('id');
        if (id) objectsByPathAndId[pathKey][id] = obj;
      }
    }

    const triCoords: number[] = [];

    const appendObjectTriangles = (
      pathKey: string,
      objId: string,
      parentMatrix: number[] | null,
    ) => {
      const objMap = objectsByPathAndId[pathKey];
      const obj = objMap && objMap[objId];
      if (!obj) return;

      const vNodes = obj.getElementsByTagName('vertex');
      const tNodes = obj.getElementsByTagName('triangle');

      if (vNodes.length > 0 && tNodes.length > 0) {
        const verts = new Float32Array(vNodes.length * 3);
        for (let v = 0; v < vNodes.length; v++) {
          const rx = parseFloat(vNodes[v].getAttribute('x') || '0') * unitScaleToMm;
          const ry = parseFloat(vNodes[v].getAttribute('y') || '0') * unitScaleToMm;
          const rz = parseFloat(vNodes[v].getAttribute('z') || '0') * unitScaleToMm;
          const [tx, ty, tz] = applyTransformToPoint(rx, ry, rz, parentMatrix);
          verts[v * 3] = tx;
          verts[v * 3 + 1] = ty;
          verts[v * 3 + 2] = tz;
        }

        for (let t = 0; t < tNodes.length; t++) {
          const v1 = parseInt(tNodes[t].getAttribute('v1') || '0', 10) * 3;
          const v2 = parseInt(tNodes[t].getAttribute('v2') || '0', 10) * 3;
          const v3 = parseInt(tNodes[t].getAttribute('v3') || '0', 10) * 3;
          if (
            verts[v1 + 2] !== undefined &&
            verts[v2 + 2] !== undefined &&
            verts[v3 + 2] !== undefined
          ) {
            triCoords.push(
              verts[v1],
              verts[v1 + 1],
              verts[v1 + 2],
              verts[v2],
              verts[v2 + 1],
              verts[v2 + 2],
              verts[v3],
              verts[v3 + 1],
              verts[v3 + 2],
            );
          }
        }
      }

      const compNodes = obj.getElementsByTagName('component');
      for (let c = 0; c < compNodes.length; c++) {
        const comp = compNodes[c];
        const refId = comp.getAttribute('objectid');
        const rawRefPath = comp.getAttribute('p:path') || comp.getAttribute('path');
        const targetPath = rawRefPath ? rawRefPath.replace(/^\/+/, '') : pathKey;
        const compMatrix = parseTransformAttr(comp.getAttribute('transform')) || parentMatrix;
        if (refId && objectsByPathAndId[targetPath]) {
          appendObjectTriangles(targetPath, refId, compMatrix);
        }
      }
    };

    const rootPath =
      fileKeys.find((k) => k.toLowerCase() === '3d/3dmodel.model') || fileKeys[0];
    const rootDoc = docsByPath[rootPath];
    const buildItems = rootDoc ? rootDoc.getElementsByTagName('item') : [];

    if (buildItems.length > 0) {
      for (let b = 0; b < buildItems.length; b++) {
        const item = buildItems[b];
        const objId = item.getAttribute('objectid');
        const rawPath = item.getAttribute('p:path') || item.getAttribute('path');
        const targetPath = rawPath ? rawPath.replace(/^\/+/, '') : rootPath;
        const itemMatrix = parseTransformAttr(item.getAttribute('transform'));
        if (objId) appendObjectTriangles(targetPath, objId, itemMatrix);
      }
    }

    if (triCoords.length < 9) {
      for (const pathKey of fileKeys) {
        for (const id of Object.keys(objectsByPathAndId[pathKey])) {
          appendObjectTriangles(pathKey, id, null);
        }
      }
    }

    if (triCoords.length < 9) return null;
    return computeMeshMetricsFromPositions(new Float32Array(triCoords));
  } catch {
    return null;
  }
}

export async function parseCadFile(file: File): Promise<ParsedMeshMetrics> {
  const lower = file.name.toLowerCase();
  let parsed: ParsedMeshMetrics | null = null;
  if (lower.endsWith('.stl')) {
    const buf = await file.arrayBuffer();
    parsed = parseSTL(buf);
  } else if (lower.endsWith('.obj')) {
    const text = await file.text();
    parsed = parseOBJ(text);
  } else if (lower.endsWith('.3mf')) {
    const buf = await file.arrayBuffer();
    parsed = await parse3MF(buf);
  } else {
    throw new Error('Unsupported format. Upload an .STL, .OBJ, or .3MF file.');
  }
  if (!parsed) {
    throw new Error('Could not extract valid 3D mesh triangles from this file.');
  }
  return parsed;
}

