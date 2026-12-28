/* global window, document, BroadcastChannel, setInterval */
(function initIsolatedCadSyncBridge() {
  'use strict';

  const CARDS = {
    '6061_T6':      { E: 68.9,  Sy: 276.0, C_F: 0.8914 },
    '7075_T6':      { E: 71.7,  Sy: 503.0, C_F: 0.9120 },
    '1045_STEEL':   { E: 205.0, Sy: 310.0, C_F: 0.9234 },
    '304_SS':       { E: 193.0, Sy: 215.0, C_F: 0.9050 },
    'TI_6AL_4V':    { E: 113.8, Sy: 880.0, C_F: 0.9480 },
    'PEEK_POLY':    { E: 3.6,   Sy: 95.0,  C_F: 0.8420 },
    'BOROSILICATE': { E: 64.0,  Sy: 50.0,  C_F: 0.8650 }
  };

  const RIG = Object.freeze({
    rig_id: 'LUMEN-BRIDGE-RIG-100MM',
    revision: 'MAE-PRINT-4D-001-B',
    expected_part_count: 14,
    r1_mm: 38.0,
    r2_mm: 50.0,
    annular_gap_mm: 12.0,
    d_caustic_min_mm: 1.85,
    t_max_delta_max_c: 1.5,
    d_crit_nominal_mj_cm2: 42.5,
    d_crit_uncertainty_mj_cm2: 1.2,
    wall_min_peek_mm: 2.5,
    wall_borosilicate_mm: 3.0
  });

  const PART_NODE = Object.freeze({
    '01_optical_breadboard_bridge_plate': 'DELTA_THM_D_CAUSTIC',
    '02_couette_inner_rotor_spindle': 'DELTA_FLD_COUETTE_H1',
    '03_halbach_array_stator_ring': 'DELTA_FLD_COUETTE_H1',
    '04_borosilicate_vat_100mm': 'DELTA_OPT_D_CRIT',
    '05_rotary_stage_collet_adapter': 'DELTA_THM_D_CAUSTIC',
    '06_kagome_aperture_mask_holder': 'DELTA_OPT_D_CRIT',
    '07_dual_wavelength_beam_combiner_mount': 'DELTA_OPT_D_CRIT',
    '08_fluidic_cooling_jacket_manifold': 'DELTA_THM_T_MAX',
    '09_peristaltic_pump_reservoir_bracket': 'DELTA_THM_T_MAX',
    '10_thermistor_probe_gland_ring': 'DELTA_THM_T_MAX',
    '11_couette_bearing_seal_cartridge': 'DELTA_FLD_COUETTE_H1',
    '12_esp32_controller_enclosure': 'DELTA_THM_T_MAX',
    '13_pinhole_caustic_calibration_target': 'DELTA_THM_D_CAUSTIC',
    '14_runout_dial_indicator_jig': 'DELTA_FLD_COUETTE_H1'
  });

  const COUETTE_PARTS = new Set([
    '02_couette_inner_rotor_spindle',
    '03_halbach_array_stator_ring',
    '11_couette_bearing_seal_cartridge',
    '14_runout_dial_indicator_jig'
  ]);

  const CAUSTIC_PARTS = new Set([
    '01_optical_breadboard_bridge_plate',
    '05_rotary_stage_collet_adapter',
    '13_pinhole_caustic_calibration_target'
  ]);

  const OPTICAL_PARTS = new Set([
    '04_borosilicate_vat_100mm',
    '06_kagome_aperture_mask_holder',
    '07_dual_wavelength_beam_combiner_mount'
  ]);

  const THERMAL_PARTS = new Set([
    '08_fluidic_cooling_jacket_manifold',
    '09_peristaltic_pump_reservoir_bracket',
    '10_thermistor_probe_gland_ring',
    '12_esp32_controller_enclosure'
  ]);

  function resolveKey(mat) {
    if (mat === undefined || mat === null || String(mat).trim() === '') {
      return null;
    }
    const m = String(mat).trim().toUpperCase();
    if (m === '6061_T6' || m.includes('6061')) return '6061_T6';
    if (m === '7075_T6' || m.includes('7075')) return '7075_T6';
    if (m === '1045_STEEL' || m.includes('1045')) return '1045_STEEL';
    if (m === '304_SS' || m.includes('304') || m.includes('316')) return '304_SS';
    if (m === 'TI_6AL_4V' || m.includes('TI-6AL-4V') || m.includes('TITANIUM')) return 'TI_6AL_4V';
    if (m === 'PEEK_POLY' || m.includes('PEEK')) return 'PEEK_POLY';
    if (m === 'BOROSILICATE' || m.includes('BORO') || m.includes('QUARTZ')) return 'BOROSILICATE';
    return null;
  }

  function isRecord(value) {
    return value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value);
  }

  function getPath(object, path) {
    let current = object;
    for (const key of path) {
      if (!isRecord(current) || !Object.prototype.hasOwnProperty.call(current, key)) {
        return undefined;
      }
      current = current[key];
    }
    return current;
  }

  function firstDefined(spec, paths) {
    for (const path of paths) {
      const value = getPath(spec, path);
      if (value !== undefined && value !== null && value !== '') {
        return value;
      }
    }
    return undefined;
  }

  function readFinite(spec, label, paths, obstructions, options = {}) {
    const raw = firstDefined(spec, paths);

    if (raw === undefined) {
      if (options.required !== false) {
        obstructions.push({
          code: 'CAD-CONSTRAINT-MISSING',
          field: label,
          expected: options.expected || 'finite numeric value',
          actual: null,
          reason: `Required bridge-rig value '${label}' is missing.`
        });
      }
      return null;
    }

    const value = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(value)) {
      obstructions.push({
        code: 'CAD-NON-FINITE',
        field: label,
        expected: options.expected || 'finite numeric value',
        actual: String(raw),
        reason: `Bridge-rig value '${label}' must be finite.`
      });
      return null;
    }
    return value;
  }
  function addRangeObstruction(
    obstructions,
    field,
    value,
    minimum,
    maximum,
    unit
  ) {
    if (!Number.isFinite(value)) return;

    if (
      (minimum !== null && value < minimum) ||
      (maximum !== null && value > maximum)
    ) {
      const rangeText = minimum !== null && maximum !== null
        ? `${minimum} to ${maximum}`
        : minimum !== null
          ? `>= ${minimum}`
          : `<= ${maximum}`;

      obstructions.push({
        code: 'CAD-DIMENSION-OUT-OF-BOUNDS',
        field,
        actual: value,
        minimum,
        maximum,
        unit,
        reason: `${field}=${value} ${unit} violates required bound ${rangeText} ${unit}.`
      });
    }
  }

  function addEqualityObstruction(obstructions, field, value, expected, unit) {
    if (!Number.isFinite(value)) return;
    const tolerance = 1e-6;
    if (Math.abs(value - expected) > tolerance) {
      obstructions.push({
        code: 'CAD-ASSEMBLY-DIMENSION-MISMATCH',
        field,
        actual: value,
        expected,
        unit,
        reason: `${field}=${value} ${unit}; bridge-rig nominal is ${expected} ${unit}.`
      });
    }
  }

  function readConstraintValue(spec, key, aliases, obstructions, expected) {
    const paths = [];
    for (const alias of aliases) {
      paths.push([alias]);
      paths.push(['constraints', alias]);
      paths.push(['delta_constraints', alias]);
      paths.push(['physical_constraints', alias]);
      paths.push(['physical_constraints', key, 'value']);
      paths.push(['constraints', key, 'value']);
      paths.push(['delta_constraints', key, 'value']);
    }
    return readFinite(spec, key, paths, obstructions, { expected });
  }

  function validateWallThickness(spec, partId, materialKey, obstructions) {
    const wall = readFinite(
      spec,
      'wall_thickness_mm',
      [
        ['wall_thickness_mm'],
        ['min_wall_mm'],
        ['minimum_wall_actual_mm'],
        ['dimensions', 'wall_thickness_mm'],
        ['geometry', 'wall_thickness_mm'],
        ['features', 'wall_thickness_mm']
      ],
      obstructions,
      {
        required: partId === '04_borosilicate_vat_100mm' ||
          partId === '08_fluidic_cooling_jacket_manifold' ||
          partId === '09_peristaltic_pump_reservoir_bracket' ||
          partId === '12_esp32_controller_enclosure'
      }
    );

    if (wall === null) return null;

    let minimum = 0;
    if (materialKey === 'PEEK_POLY') minimum = RIG.wall_min_peek_mm;
    if (materialKey === 'BOROSILICATE') minimum = RIG.wall_borosilicate_mm;

    const explicitMinimum = readFinite(
      spec,
      'minimum_wall_required_mm',
      [
        ['minimum_wall_required_mm'],
        ['minimum_wall_mm'],
        ['features', 'minimum_wall_mm'],
        ['constraints', 'minimum_wall_mm']
      ],
      obstructions,
      { required: false }
    );

    if (explicitMinimum !== null) {
      minimum = Math.max(minimum, explicitMinimum);
    }

    addRangeObstruction(
      obstructions,
      'wall_thickness_mm',
      wall,
      minimum,
      null,
      'mm'
    );
    return wall;
  }

  function validateCouette(spec, obstructions) {
    const r1 = readConstraintValue(
      spec,
      'R1_mm',
      ['R1_mm', 'inner_cylinder_R1_mm', 'couette_R1_mm'],
      obstructions,
      '38.0 mm'
    );

    const r2 = readConstraintValue(
      spec,
      'R2_mm',
      ['R2_mm', 'outer_chamber_R2_mm', 'couette_R2_mm'],
      obstructions,
      '50.0 mm'
    );

    let gap = readConstraintValue(
      spec,
      'annular_gap_mm',
      ['annular_gap_mm', 'couette_annular_gap_mm'],
      obstructions,
      '12.0 mm'
    );

    if (gap === null && r1 !== null && r2 !== null) {
      gap = r2 - r1;
    }

    addEqualityObstruction(obstructions, 'R1_mm', r1, RIG.r1_mm, 'mm');
    addEqualityObstruction(obstructions, 'R2_mm', r2, RIG.r2_mm, 'mm');
    addEqualityObstruction(
      obstructions,
      'annular_gap_mm',
      gap,
      RIG.annular_gap_mm,
      'mm'
    );

    if (r1 !== null && r2 !== null && gap !== null) {
      if (Math.abs((r2 - r1) - gap) > 1e-6) {
        obstructions.push({
          code: 'CAD-COUETTE-GEOMETRY-INCONSISTENT',
          field: 'annular_gap_mm',
          actual: gap,
          derived: r2 - r1,
          unit: 'mm',
          reason: 'annular_gap_mm must equal R2_mm - R1_mm.'
        });
      }
    }
  }

  function validateCaustic(spec, obstructions) {
    const dCaustic = readConstraintValue(
      spec,
      'd_caustic_mm',
      ['d_caustic_mm', 'd_caustic', 'caustic_spacing_mm'],
      obstructions,
      '>= 1.85 mm'
    );
    addRangeObstruction(
      obstructions,
      'd_caustic_mm',
      dCaustic,
      RIG.d_caustic_min_mm,
      null,
      'mm'
    );
  }

  function validateOptical(spec, obstructions) {
    const dCrit = readConstraintValue(
      spec,
      'D_crit_mJ_cm2',
      ['D_crit_mJ_cm2', 'D_crit', 'd_crit_mj_cm2'],
      obstructions,
      '42.5 +/- 1.2 mJ/cm^2'
    );
    addRangeObstruction(
      obstructions,
      'D_crit_mJ_cm2',
      dCrit,
      RIG.d_crit_nominal_mj_cm2 - RIG.d_crit_uncertainty_mj_cm2,
      RIG.d_crit_nominal_mj_cm2 + RIG.d_crit_uncertainty_mj_cm2,
      'mJ/cm^2'
    );
  }

  function validateThermal(spec, obstructions) {
    const tMax = readConstraintValue(
      spec,
      'T_max_delta_C',
      ['T_max_delta_C', 'T_max_delta', 'thermal_excursion_C'],
      obstructions,
      '<= 1.5 degC'
    );
    addRangeObstruction(
      obstructions,
      'T_max_delta_C',
      tMax,
      null,
      RIG.t_max_delta_max_c,
      'degC'
    );
  }
  function validateRigSpec(spec, partId, materialKey) {
    const obstructions = [];
    const deltaNode = PART_NODE[partId];

    if (!materialKey || !CARDS[materialKey]) {
      obstructions.push({
        code: 'CAD-UNKNOWN-MATERIAL',
        field: 'material',
        actual: spec?.material ?? null,
        expected: Object.keys(CARDS).join(', '),
        reason: `Unrecognized or missing material '${spec?.material ?? ''}' cannot fall back to default alloy.`
      });
    }

    if (COUETTE_PARTS.has(partId)) {
      validateCouette(spec, obstructions);
    }

    if (CAUSTIC_PARTS.has(partId)) {
      validateCaustic(spec, obstructions);
    }

    if (OPTICAL_PARTS.has(partId)) {
      validateOptical(spec, obstructions);
    }

    if (THERMAL_PARTS.has(partId)) {
      validateThermal(spec, obstructions);
    }

    if (!deltaNode) {
      return {
        passed: obstructions.length === 0,
        scope: 'NOT_APPLICABLE',
        obstructions,
        delta_node: null,
        rig_id: null,
        rig_revision: null,
        min_wall_mm: null
      };
    }

    const minWall = validateWallThickness(spec, partId, materialKey, obstructions);
    return {
      passed: obstructions.length === 0,
      scope: 'BRIDGE_RIG',
      obstructions,
      delta_node: deltaNode,
      rig_id: RIG.rig_id,
      rig_revision: RIG.revision,
      min_wall_mm: minWall
    };
  }

  function validateFullAssembly(specs) {
    const obstructions = [];
    if (!Array.isArray(specs)) {
      return {
        passed: false,
        rig_id: RIG.rig_id,
        rig_revision: RIG.revision,
        part_count: 0,
        expected_part_count: RIG.expected_part_count,
        obstructions: [{
          code: 'CAD-ASSEMBLY-INVALID-INPUT',
          reason: 'Assembly specification must be an array of 14 part specs.'
        }],
        part_results: []
      };
    }

    const seenIds = new Set();
    const partResults = [];

    for (const item of specs) {
      if (!isRecord(item)) {
        obstructions.push({
          code: 'CAD-ASSEMBLY-INVALID-PART',
          reason: 'Every assembly entry must be a part specification object.'
        });
        continue;
      }
      const partId = String(item.part_id || '');
      if (seenIds.has(partId)) {
        obstructions.push({
          code: 'CAD-ASSEMBLY-DUPLICATE-PART',
          field: 'part_id',
          actual: partId,
          reason: `Duplicate part '${partId}' in 14-part assembly.`
        });
      }
      seenIds.add(partId);

    const rev = item.rig_revision || item.geometry_revision;
    if (rev !== RIG.revision) {
     obstructions.push({
       code: rev ? 'CAD-ASSEMBLY-REVISION-MISMATCH' : 'CAD-ASSEMBLY-REVISION-MISSING',
       field: 'rig_revision',
       part_id: partId,
       actual: rev ?? null,
       expected: RIG.revision,
       reason: rev
         ? `Part '${partId}' revision '${rev}' does not match assembly revision '${RIG.revision}'.`
         : `Part '${partId}' is missing mandatory assembly revision '${RIG.revision}'.`
     });
   }

      const materialKey = resolveKey(item.material);
      const res = validateRigSpec(item, partId, materialKey);
      partResults.push({ part_id: partId, ...res });
      if (!res.passed) {
        for (const obs of res.obstructions) {
          obstructions.push({ part_id: partId, ...obs });
        }
      }
    }

    for (const requiredId of Object.keys(PART_NODE)) {
      if (!seenIds.has(requiredId)) {
        obstructions.push({
          code: 'CAD-ASSEMBLY-MISSING-PART',
          field: 'part_id',
          actual: null,
          expected: requiredId,
          reason: `Required bridge-rig part '${requiredId}' is missing from assembly.`
        });
      }
    }

    const passed = obstructions.length === 0 && seenIds.size === RIG.expected_part_count;
    if (!passed) {
      notifyToposGuard(obstructions, { part_id: 'FULL_ASSEMBLY_14_PARTS' });
    }

    return {
      passed,
      rig_id: RIG.rig_id,
      rig_revision: RIG.revision,
      part_count: seenIds.size,
      expected_part_count: RIG.expected_part_count,
      obstructions,
      part_results: partResults
    };
  }

  function notifyToposGuard(obstructions, spec) {
    const skorokhod = window.LumenToposGuard?.skorokhod;
    if (!skorokhod || typeof skorokhod.recordObstruction !== 'function') {
      return false;
    }

    const detail = {
      code: '-ᛉ',
      rune: 'Algiz Merkstave',
      source: 'cad_sync_bridge',
      defect: '100 mm bridge-rig physical constraint validation failed',
      detail: JSON.stringify({
        part_id: spec?.part_id || 'UNKNOWN',
        rig_id: RIG.rig_id,
        obstructions
      }),
      obstructions,
      timestamp: new Date().toISOString()
    };

    try {
      skorokhod.recordObstruction(detail);
      window.updateToposTelemetryBadges?.();
      return true;
    } catch (error) {
      console.error('[Lumen CAD] Failed to record ToposGuard obstruction:', error);
      return false;
    }
  }

  // Display the latest gate result without changing authorization or validation.
  function showCadDiagnostics(spec, validation) {
    const panel = document.querySelector('.panel-right');
    const chat = document.getElementById('chat-log');
    if (!panel || !chat) return;
    let box = document.getElementById('cad-gate-diagnostics');
    if (!box) {
      box = document.createElement('details');
      box.id = 'cad-gate-diagnostics';
      box.style.cssText = 'flex-shrink:0;border:1px solid var(--border-glow);border-radius:8px;padding:8px 12px;overflow-wrap:anywhere;font-size:.82rem;';
      const summary = document.createElement('summary');
      summary.style.cursor = 'pointer';
      box.appendChild(summary);
      const body = document.createElement('pre');
      body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:180px;overflow:auto;margin:8px 0 0;';
      box.appendChild(body);
      chat.before(box);
    }
    const summary = box.querySelector('summary');
    const body = box.querySelector('pre');
    const label = String(spec.part_id || 'CAD');
    const reasons = validation.obstructions || [];
    const signature = JSON.stringify([label, validation.scope, validation.passed, reasons]);
    if (box.dataset.signature === signature) return;
    box.dataset.signature = signature;
    const notApplicable = validation.scope === 'NOT_APPLICABLE';
    summary.textContent = 'CAD gate: ' + (notApplicable ? 'RIG CHECK N/A' : validation.passed ? 'PASS' : 'HOLD') + ' — ' + label;
    body.textContent = notApplicable
      ? 'This part is outside the 14-part bridge-rig registry. Rig-specific constraints were not applied; this is not a structural validation or manufacturing approval.'
      : validation.passed
        ? 'Bridge-rig constraint checks passed. This is not manufacturing approval.'
        : reasons.map(o => (o.code || 'OBSTRUCTION') + ': ' + (o.reason || o.field || 'No reason supplied')).join('\\n');
    box.style.color = notApplicable ? '#fbbf24' : validation.passed ? '#34d399' : '#fb7185';
    box.open = !validation.passed || notApplicable;
  }

  function updateStatus(spec, card, validation, presetKey) {
    const statusElement = document.getElementById('fource-md-status');
    if (!statusElement) return;

    const label = spec.part_id || 'CAD';
    const matLabel = spec.material || presetKey || 'UNKNOWN_MATERIAL';
    if (validation.scope === 'NOT_APPLICABLE' && card) {
      statusElement.style.color = '#fbbf24';
      statusElement.textContent = `${label} (${matLabel}) · E=${card.E} GPa · Sy=${card.Sy} MPa · MATERIAL RECOGNIZED · RIG CHECKS N/A`;
      statusElement.title = 'This part is not in the 14-part bridge-rig registry. No rig-specific geometry constraints were evaluated.';
    } else if (validation.passed && card) {
      statusElement.style.color = '#34d399';
      statusElement.textContent =
        `${label} (${matLabel}) · ` +
        `E=${card.E} GPa · Sy=${card.Sy} MPa · ` +
        `C_F=${card.C_F} · CONSTRAINTS PASS`;
      statusElement.removeAttribute('title');
    } else {
      statusElement.style.color = '#fb7185';
      statusElement.textContent =
        `${label} (${matLabel}) · ` +
        `CONSTRAINT HOLD · ${validation.obstructions.length} obstruction(s)`;
      statusElement.title = validation.obstructions
        .map(item => item.reason || item.code)
        .join('\n');
    }
  }

  function broadcastCadResult(spec, presetKey, validation) {
    if (!('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel('fource-md-cuc-32');
    try {
      channel.postMessage({
        kind: 'LUMEN_CAD_SPEC',
        rig_id: RIG.rig_id,
        rig_revision: RIG.revision,
        delta_node: validation.delta_node,
        preset_key: presetKey,
        validation_scope: validation.scope || 'BRIDGE_RIG',
        min_wall_mm: validation.min_wall_mm ?? null,
        spec,
        passed: validation.passed,
        obstructions: validation.obstructions,
        validation: {
          passed: validation.passed,
          obstruction_count: validation.obstructions.length,
          obstructions: validation.obstructions
        },
        rune_fault: validation.passed ? null : '-ᛉ',
        timestamp: new Date().toISOString()
      });
    } finally {
      channel.close();
    }
  }

  function evaluateSpecObject(spec) {
    if (!spec || !isRecord(spec)) return null;
    const presetKey = resolveKey(spec.material);
    const card = presetKey ? CARDS[presetKey] : null;
    const partId = String(spec.part_id || '');
    const validation = validateRigSpec(spec, partId, presetKey);

    updateStatus(spec, card, validation, presetKey);
    showCadDiagnostics(spec, validation);

    if (!validation.passed) {
      notifyToposGuard(validation.obstructions, spec);
    }

    broadcastCadResult(spec, presetKey, validation);
    return validation;
  }

  function syncActiveCadPart() {
    const spec = window.LumenCadStage?.getActiveSpec?.();
    if (!spec || !isRecord(spec)) return null;
    return evaluateSpecObject(spec);
  }

  // Pre-generation fail-closed authorization gate: blocks turnkey CAD export
  // if the candidate specification is missing, invalid, or violates constraints.
   const origRun = window.runTurnkeyCadGeneration;
  if (typeof origRun === 'function' && !origRun._fourceCadWrapped) {
    const wrappedRun = async function() {
      const candidateInput = arguments[0] !== undefined
        ? arguments[0]
        : (window.LumenCadStage?.getActiveAssembly?.() || window.LumenCadStage?.getActiveSpec?.());

      if (Array.isArray(candidateInput)) {
        const assemblyCheck = validateFullAssembly(candidateInput);
        if (!assemblyCheck.passed) {
          return {
            blocked: true,
            passed: false,
            mode: 'full_assembly',
            rune_fault: '-ᛉ',
            obstructions: assemblyCheck.obstructions
          };
        }
        return await origRun.apply(this, arguments);
      }

      const singleSpec = isRecord(candidateInput) ? candidateInput : null;
      const isFullRigRequest = Boolean(
        singleSpec &&
        (singleSpec.full_assembly === true ||
          singleSpec.mode === 'full_assembly' ||
          singleSpec.part_id === 'FULL_ASSEMBLY_14_PARTS')
      );

      if (isFullRigRequest) {
        const assemblySpecs = Array.isArray(singleSpec.parts) ? singleSpec.parts : null;
        const assemblyCheck = validateFullAssembly(assemblySpecs);
        return assemblyCheck.passed
          ? await origRun.apply(this, arguments)
          : {
              blocked: true,
              passed: false,
              mode: 'full_assembly',
              rune_fault: '-ᛉ',
              obstructions: assemblyCheck.obstructions
            };
      }

      const preCheck = singleSpec
        ? evaluateSpecObject(singleSpec)
        : validateRigSpec({}, '', null);

      if (!preCheck || !preCheck.passed) {
        if (!singleSpec) {
          notifyToposGuard(preCheck.obstructions, { part_id: 'MISSING_ACTIVE_SPEC' });
        }
        return {
          blocked: true,
          passed: false,
          mode: 'single_part',
          rune_fault: '-ᛉ',
          obstructions: preCheck ? preCheck.obstructions : []
        };
      }

      const result = await origRun.apply(this, arguments);
      syncActiveCadPart();
      return result;
    };
    wrappedRun._fourceCadWrapped = true;
    window.runTurnkeyCadGeneration = wrappedRun;
  }

  setInterval(syncActiveCadPart, 2600);

  window.LumenCadConstraintSync = Object.freeze({
    rig: RIG,
    validate: function(spec) {
      const materialKey = resolveKey(spec?.material);
      return validateRigSpec(spec || {}, String(spec?.part_id || ''), materialKey);
    },
    validateAssembly: validateFullAssembly,
    sync: syncActiveCadPart
  });
})();
