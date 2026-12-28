(function attachLumenCadSpec(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.LumenCadSpec = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createLumenCadSpec() {
  'use strict';

  const TOP_LEVEL_KEYS = new Set([
    'shape', 'part_id', 'part_file', 'material', 'width_mm', 'depth_mm', 'height_mm',
    'center_bore_mm', 'holes', 'design_notes', 'manufacturing_notes'
  ]);
  const HOLE_KEYS = new Set(['x', 'y', 'dia_mm']);
  const MATERIAL_KEYS = new Set([
    '6061_T6', '7075_T6', '1045_STEEL', '304_SS',
    'TI_6AL_4V', 'PEEK_POLY', 'BOROSILICATE'
  ]);

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function finiteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  function validate(input) {
    const errors = [];
    if (!isRecord(input)) {
      return { ok: false, errors: ['CAD spec must be a JSON object.'], value: null };
    }

    for (const key of Object.keys(input)) {
      if (!TOP_LEVEL_KEYS.has(key)) errors.push('Unsupported field: ' + key);
    }

    if (input.shape !== 'plate') errors.push('shape must be exactly "plate" for this first prototype.');
    if (typeof input.part_id !== 'string' || !/^[a-z0-9][a-z0-9_-]{1,63}$/.test(input.part_id)) {
      errors.push('part_id must be a 2–64 character lowercase identifier.');
    }
    if (typeof input.part_file !== 'string' ||
        !/^[a-z0-9][a-z0-9_-]{1,63}\.stl$/i.test(input.part_file)) {
      errors.push('part_file must be a simple filename ending in .stl; paths are not allowed.');
    }

    if (typeof input.material !== 'string' || !MATERIAL_KEYS.has(input.material)) {
      errors.push('material must be an explicit supported material key: ' + Array.from(MATERIAL_KEYS).join(', ') + '.');
    }

    const dimensions = {};
    for (const [key, min, max] of [
      ['width_mm', 5, 500], ['depth_mm', 5, 500], ['height_mm', 1, 100]
    ]) {
      const value = input[key];
      if (!finiteNumber(value) || value < min || value > max) {
        errors.push(key + ' must be a finite JSON number from ' + min + ' to ' + max + ' mm.');
      } else {
        dimensions[key] = value;
      }
    }

    const bore = input.center_bore_mm === undefined ? 0 : input.center_bore_mm;
    if (!finiteNumber(bore) || bore < 0) errors.push('center_bore_mm must be a finite non-negative JSON number.');
    const holes = input.holes === undefined ? [] : input.holes;
    if (!Array.isArray(holes) || holes.length > 8) {
      errors.push('holes must be an array containing no more than 8 through-holes.');
    }

    const normalizedHoles = [];
    if (Array.isArray(holes) && holes.length <= 8) {
      holes.forEach((hole, index) => {
        if (!isRecord(hole)) {
          errors.push('holes[' + index + '] must be an object.');
          return;
        }
        for (const key of Object.keys(hole)) {
          if (!HOLE_KEYS.has(key)) errors.push('Unsupported holes[' + index + '] field: ' + key);
        }
        if (!finiteNumber(hole.x) || !finiteNumber(hole.y) ||
            !finiteNumber(hole.dia_mm) || hole.dia_mm <= 0 || hole.dia_mm > 40) {
          errors.push('holes[' + index + '] requires finite x/y coordinates and dia_mm in (0, 40].');
          return;
        }
        normalizedHoles.push({ x: hole.x, y: hole.y, dia_mm: hole.dia_mm });
      });
    }

    if (Object.keys(dimensions).length === 3 && finiteNumber(bore) && bore > 0 &&
        bore >= Math.min(dimensions.width_mm, dimensions.depth_mm)) {
      errors.push('center_bore_mm must be smaller than both plate dimensions.');
    }
    if (Object.keys(dimensions).length === 3) {
      for (let i = 0; i < normalizedHoles.length; i++) {
        const hole = normalizedHoles[i];
        const radius = hole.dia_mm / 2;
        if (Math.abs(hole.x) + radius >= dimensions.width_mm / 2 ||
            Math.abs(hole.y) + radius >= dimensions.depth_mm / 2) {
          errors.push('holes[' + i + '] must fit completely inside the plate boundary.');
        }
      }
    }
    if (finiteNumber(bore) && bore > 0 && normalizedHoles.some(h => Math.hypot(h.x, h.y) < bore / 2 + h.dia_mm / 2)) {
      errors.push('A mounting hole intersects the center bore.');
    }
    for (let i = 0; i < normalizedHoles.length; i++) {
      for (let j = i + 1; j < normalizedHoles.length; j++) {
        const a = normalizedHoles[i], b = normalizedHoles[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < (a.dia_mm + b.dia_mm) / 2) {
          errors.push('holes[' + i + '] intersects holes[' + j + '].');
        }
      }
    }

    for (const key of ['design_notes', 'manufacturing_notes']) {
      if (input[key] !== undefined && (typeof input[key] !== 'string' || input[key].length > 1200)) {
        errors.push(key + ' must be a string of at most 1200 characters.');
      }
    }

    if (errors.length) return { ok: false, errors, value: null };
    return {
      ok: true,
      errors: [],
      value: {
        shape: 'plate',
        part_id: input.part_id,
        part_file: input.part_file,
        material: input.material,
        width_mm: dimensions.width_mm,
        depth_mm: dimensions.depth_mm,
        height_mm: dimensions.height_mm,
        center_bore_mm: bore,
        holes: normalizedHoles,
        design_notes: input.design_notes || '',
        manufacturing_notes: input.manufacturing_notes || ''
      }
    };
  }

  return { validate };
});
