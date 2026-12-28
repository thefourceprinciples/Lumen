import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { validate } = require("../cad_spec_contract.js");

const validSpec = {
  shape: "plate",
  part_id: "mounting_plate",
  part_file: "mounting_plate.stl",
  material: "TI_6AL_4V",
  width_mm: 100,
  depth_mm: 80,
  height_mm: 8,
  center_bore_mm: 20,
  holes: [
    { x: -35, y: -25, dia_mm: 6 },
    { x: 35, y: -25, dia_mm: 6 },
    { x: -35, y: 25, dia_mm: 6 },
    { x: 35, y: 25, dia_mm: 6 }
  ]
};

test("accepts a bounded parametric mounting plate", () => {
  const result = validate(validSpec);
  assert.equal(result.ok, true);
  assert.equal(result.value.width_mm, 100);
  assert.equal(result.value.holes.length, 4);
});

test("requires an explicit supported material identity", () => {
  assert.equal(validate({ ...validSpec, material: undefined }).ok, false);
  assert.equal(validate({ ...validSpec, material: "UNKNOWN_ALLOY" }).ok, false);
  assert.equal(validate({ ...validSpec, material: "TI_6AL_4V" }).value.material, "TI_6AL_4V");
});

test("rejects non-finite, boolean, and string dimensions", () => {
  for (const width of [NaN, Infinity, true, "100", 0, 501]) {
    const result = validate({ ...validSpec, width_mm: width });
    assert.equal(result.ok, false, String(width));
  }
});

test("rejects unknown fields and non-plate geometry", () => {
  assert.equal(validate({ ...validSpec, shape: "assembly" }).ok, false);
  assert.equal(validate({ ...validSpec, gcode: "M3" }).ok, false);
});

test("rejects path traversal in exported filename", () => {
  assert.equal(validate({ ...validSpec, part_file: "../unsafe.stl" }).ok, false);
});

test("rejects holes outside the plate and overlapping features", () => {
  assert.equal(validate({ ...validSpec, holes: [{ x: 49, y: 0, dia_mm: 6 }] }).ok, false);
  assert.equal(validate({
    ...validSpec,
    holes: [{ x: -5, y: 0, dia_mm: 12 }, { x: 5, y: 0, dia_mm: 12 }]
  }).ok, false);
});

test("rejects a mounting hole intersecting the center bore", () => {
  assert.equal(validate({
    ...validSpec,
    holes: [{ x: 10, y: 0, dia_mm: 8 }]
  }).ok, false);
});

test("rejects too many holes and malformed hole records", () => {
  assert.equal(validate({ ...validSpec, holes: Array(9).fill({ x: 0, y: 0, dia_mm: 3 }) }).ok, false);
  assert.equal(validate({ ...validSpec, holes: [null] }).ok, false);
});
