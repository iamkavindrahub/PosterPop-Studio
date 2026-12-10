import test from 'node:test';
import assert from 'node:assert/strict';
import { parseASCIISTL, parseBinarySTL, parseOBJ } from './meshParsers';

function buildCubeOBJ(size: number): string {
  return `
# Unit cube of size ${size}
v 0 0 0
v ${size} 0 0
v ${size} ${size} 0
v 0 ${size} 0
v 0 0 ${size}
v ${size} 0 ${size}
v ${size} ${size} ${size}
v 0 ${size} ${size}
f 1 4 3 2
f 5 6 7 8
f 1 2 6 5
f 2 3 7 6
f 3 4 8 7
f 4 1 5 8
`;
}

function buildBinarySTLCube(size: number): ArrayBuffer {
  const triangles: number[][][] = [
    // bottom
    [[0, 0, 0], [0, size, 0], [size, size, 0]],
    [[0, 0, 0], [size, size, 0], [size, 0, 0]],
    // top
    [[0, 0, size], [size, 0, size], [size, size, size]],
    [[0, 0, size], [size, size, size], [0, size, size]],
    // front
    [[0, 0, 0], [size, 0, 0], [size, 0, size]],
    [[0, 0, 0], [size, 0, size], [0, 0, size]],
    // right
    [[size, 0, 0], [size, size, 0], [size, size, size]],
    [[size, 0, 0], [size, size, size], [size, 0, size]],
    // back
    [[size, size, 0], [0, size, 0], [0, size, size]],
    [[size, size, 0], [0, size, size], [size, size, size]],
    // left
    [[0, size, 0], [0, 0, 0], [0, 0, size]],
    [[0, size, 0], [0, 0, size], [0, size, size]],
  ];

  const buffer = new ArrayBuffer(84 + triangles.length * 50);
  const view = new DataView(buffer);
  view.setUint32(80, triangles.length, true);
  let offset = 84;
  for (const tri of triangles) {
    // normal = 0,0,0
    offset += 12;
    for (const [x, y, z] of tri) {
      view.setFloat32(offset, x, true);
      view.setFloat32(offset + 4, y, true);
      view.setFloat32(offset + 8, z, true);
      offset += 12;
    }
    offset += 2;
  }
  return buffer;
}

test('parseOBJ parses watertight cube with exact dimensions, volume, and topology', () => {
  const res = parseOBJ(buildCubeOBJ(20));
  assert.ok(res);
  assert.equal(res.triangleCount, 12);
  assert.equal(Math.round(res.size.x), 20);
  assert.equal(Math.round(res.size.y), 20);
  assert.equal(Math.round(res.size.z), 20);
  assert.equal(Math.round(res.volumeCm3), 8); // 20^3 mm^3 = 8 cm^3
  assert.equal(res.watertight, true);
  assert.equal(res.boundaryEdges, 0);
  assert.equal(res.nonManifoldEdges, 0);
});

test('parseBinarySTL parses watertight binary STL cube accurately', () => {
  const res = parseBinarySTL(buildBinarySTLCube(30));
  assert.ok(res);
  assert.equal(res.triangleCount, 12);
  assert.equal(Math.round(res.size.x), 30);
  assert.equal(Math.round(res.volumeCm3), 27); // 30^3 mm^3 = 27 cm^3
  assert.equal(res.watertight, true);
});

test('parseASCIISTL parses single triangle and marks open surface as non-watertight', () => {
  const ascii = `
solid tri
  facet normal 0 0 1
    outer loop
      vertex 0 0 0
      vertex 10 0 0
      vertex 0 10 0
    endloop
  endfacet
endsolid tri
`;
  const res = parseASCIISTL(ascii);
  assert.ok(res);
  assert.equal(res.triangleCount, 1);
  assert.equal(res.watertight, false);
  assert.equal(res.boundaryEdges, 3);
});
