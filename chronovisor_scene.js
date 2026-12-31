/* Chronovisor case export → LKI_SCENE_V1 adapter.
   Preserves source anchors and hypothesis metadata without inventing event timelines
   or source-to-claim support relationships. */
(() => {
  'use strict';

  const nonEmpty = value => typeof value === 'string' && value.trim().length > 0;
  const scoreScenario = scenario => Math.max(0, Math.min(1,
    0.22 * scenario.G + 0.18 * scenario.L + 0.18 * scenario.A +
    0.16 * scenario.T + 0.08 * scenario.M + 0.10 * scenario.P +
    0.08 * scenario.C - scenario.pen
  ));

  function validateCase(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Chronovisor case must be a JSON object.');
    }
    if (data.version && data.version !== 'Chronovisor-v3.0') {
      throw new Error('Unsupported Chronovisor case version.');
    }
    if (!data.lastParsed || typeof data.lastParsed !== 'object' ||
        typeof data.lastParsed.narrativeSweep !== 'string' ||
        data.lastParsed.narrativeSweep.length > 1000000) {
      throw new Error('Chronovisor case is missing a bounded dossier narrative.');
    }
    if (!Array.isArray(data.scenarios) || data.scenarios.length < 1 || data.scenarios.length > 20) {
      throw new Error('Chronovisor case must contain 1–20 scenarios.');
    }
    if (data.anchors != null && (!Array.isArray(data.anchors) || data.anchors.length > 40)) {
      throw new Error('Chronovisor case may contain at most 40 source anchors.');
    }
    data.scenarios.forEach((scenario, index) => {
      if (!scenario || typeof scenario !== 'object' || Array.isArray(scenario) ||
          !nonEmpty(scenario.name) || scenario.name.length > 120) {
        throw new Error('Malformed Chronovisor scenario at index ' + index + '.');
      }
      for (const key of ['G', 'L', 'A', 'T', 'M', 'P', 'C', 'pen']) {
        if (!Number.isFinite(scenario[key]) || scenario[key] < 0 || scenario[key] > 1) {
          throw new Error('Scenario ' + index + ' has invalid finite score field ' + key + '.');
        }
      }
      if (scenario.notes != null && (typeof scenario.notes !== 'string' || scenario.notes.length > 10000)) {
        throw new Error('Scenario notes are malformed or oversized.');
      }
    });
    return true;
  }

  function validateSourceUrl(value, index) {
    if (!value) return '';
    let url;
    try { url = new URL(value); } catch (_) { throw new Error('Invalid source URL on Chronovisor anchor ' + index + '.'); }
    if (url.protocol !== 'https:' || url.hostname !== 'raw.githubusercontent.com' ||
        !url.pathname.startsWith('/thefourceprinciples/hoshi-engine/')) {
      throw new Error('Chronovisor anchor ' + index + ' has a source URL outside the Hoshi canon origin.');
    }
    return url.href;
  }

  function buildScene(data, createdAt = new Date().toISOString()) {
    validateCase(data);
    const caseRef = 'chronovisor-case:' + String(data.lastParsed.dossierId || data.iteration || 'export').replace(/[^A-Za-z0-9._:-]/g, '-');
    const provenance = [{
      artifact_id: caseRef,
      role: 'derived_synthesis',
      artifact_kind: 'document',
      version: data.version || 'Chronovisor-v3.0',
      notes: 'User-exported Chronovisor case containing a model-generated dossier and user-editable scenario scorecard. This file is a derived research artifact, not source evidence.'
    }];
    const entities = [];
    const relations = [];
    const dossier = data.lastParsed;
    const narrative = dossier.narrativeSweep;
    const target = String(data.target || data.baseTarget || 'Unspecified target').slice(0, 500);
    const scenarioScores = data.scenarios.map(scenario => ({
      name: scenario.name,
      score: scoreScenario(scenario),
      G: scenario.G, L: scenario.L, A: scenario.A, T: scenario.T,
      M: scenario.M, P: scenario.P, C: scenario.C, penalty: scenario.pen,
      notes: String(scenario.notes || '')
    })).sort((a, b) => b.score - a.score);
    const margin = scenarioScores.length > 1
      ? scenarioScores[0].score - scenarioScores[1].score
      : 1;
    const underdetermined = margin < 0.08;

    entities.push({
      entity_id: 'chronovisor-dossier',
      entity_type: 'research_artifact',
      label: String(dossier.dossierId || 'Chronovisor dossier'),
      description: 'Model-generated Chronovisor synthesis for: ' + target,
      epistemic_status: 'inferred',
      uncertainty: {
        level: 'high',
        description: 'This is derived synthesis. The current export does not contain a direct source-to-claim citation map or independent verification of the narrative.'
      },
      provenance_refs: [caseRef],
      geometry: { representation: 'graph_node' },
      domain_data: {
        target,
        chain: String(dossier.chain || ''),
        envelope: String(data.envelope || dossier.envelope || ''),
        narrative,
        rejected_for_now: String(dossier.rejectedForNow || ''),
        next_branches: String(dossier.nextBranches || ''),
        chronovisor_state: String(dossier.chronovisorState || data.chronovisorStateLedger || ''),
        iteration: Number.isInteger(data.iteration) ? data.iteration : null,
        saved_at: String(data.savedAt || ''),
        scenario_margin: margin,
        underdetermined_gate: underdetermined
      }
    });

    const anchors = Array.isArray(data.anchors) ? data.anchors : [];
    anchors.forEach((anchor, index) => {
      if (!anchor || typeof anchor !== 'object' || Array.isArray(anchor) ||
          !nonEmpty(anchor.file) || !nonEmpty(anchor.title) ||
          typeof anchor.text !== 'string' || anchor.text.length > 200000 ||
          !['A', 'B', 'Q'].includes(anchor.tier) ||
          !['PRIMARY ANCHOR', 'VAULT HUNT', 'STRATIGRAPHY'].includes(anchor.type)) {
        throw new Error('Malformed Chronovisor source anchor at index ' + index + '.');
      }
      const sourceUrl = validateSourceUrl(String(anchor.source_url || ''), index);
      const declaredSha = String(anchor.sha || '');
      const validSha = /^[a-f0-9]{64}$/i.test(declaredSha);
      if (!validSha && declaredSha !== 'local-hash') {
        throw new Error('Chronovisor source anchor has an invalid digest label at index ' + index + '.');
      }
      const artifactId = 'chronovisor-anchor:' + anchor.file;
      provenance.push({
        artifact_id: artifactId,
        role: 'other',
        artifact_kind: 'document',
        ...(validSha ? { content_sha256: declaredSha.toLowerCase() } : {}),
        ...(sourceUrl ? { uri: sourceUrl } : {}),
        version: data.version || 'Chronovisor-v3.0',
        notes: validSha
          ? 'SHA-256 computed by Chronovisor over decoded UTF-8 source text. Digest identity does not authenticate the publisher or prove relevance to any claim.'
          : 'Chronovisor could not compute a cryptographic digest in this environment; local-hash is not a cryptographic digest.'
      });
      entities.push({
        entity_id: 'chronovisor-anchor-' + index,
        entity_type: 'research_artifact',
        label: anchor.title,
        description: 'Hoshi canon source document included in the Chronovisor case export.',
        epistemic_status: 'documented',
        uncertainty: {
          level: 'not_assessed',
          description: 'This entity establishes that a source document was included in the export. It does not authenticate the source, validate its tier label, or establish support for a dossier claim.'
        },
        provenance_refs: [artifactId],
        geometry: { representation: 'graph_node' },
        domain_data: {
          file: anchor.file,
          anchor_type: anchor.type,
          tier_label: anchor.tier,
          tier_classification_method: 'Chronovisor text-pattern heuristic; not independent source adjudication',
          declared_sha256: declaredSha,
          digest_scope: 'decoded UTF-8 source text',
          source_url: sourceUrl,
          text_excerpt: anchor.text.slice(0, 8000)
        }
      });
    });

    scenarioScores.forEach((scenario, index) => {
      const entityId = 'chronovisor-scenario-' + index;
      entities.push({
        entity_id: entityId,
        entity_type: 'annotation',
        label: scenario.name,
        description: 'User-editable hypothesis scorecard entry; the score is a heuristic fit value, not a probability.',
        epistemic_status: 'inferred',
        uncertainty: {
          level: 'not_assessed',
          description: 'Scenario scoring is a weighted, user-editable heuristic. It is not calibrated as a probability or independent historical confidence estimate.'
        },
        provenance_refs: [caseRef],
        geometry: { representation: 'graph_node' },
        domain_data: {
          heuristic_fit_score: scenario.score,
          score_components: {
            G: scenario.G, L: scenario.L, A: scenario.A, T: scenario.T,
            M: scenario.M, P: scenario.P, C: scenario.C, penalty: scenario.penalty
          },
          notes: scenario.notes,
          rank: index + 1,
          underdetermined_gate: underdetermined
        }
      });
      relations.push({
        relation_id: 'chronovisor-scenario-dossier-' + index,
        relation_type: 'associated_with',
        from_entity: entityId,
        to_entity: 'chronovisor-dossier',
        directed: true,
        epistemic_status: 'inferred',
        provenance_refs: [caseRef]
      });
    });

    const anchorLimitations = anchors.length ? [] : [
      'This case export contains no source anchors. It may predate the source-anchor export extension or have been saved without a synchronized Hoshi canon.'
    ];
    const limitations = [
      'The current Chronovisor case export does not contain a structured dated-event model. Date-like strings in prose are not converted into historical events or timeline points.',
      'Chronovisor Tier A/B/Q labels are generated by text-pattern heuristics. They are not independent source authentication or primary-witness adjudication.',
      'Scenario scores are user-editable weighted heuristic fit values, not probabilities or truth likelihoods.',
      'The export does not contain a direct source-to-claim citation map. The presence of source anchors does not establish that they support every dossier statement.',
      'The dossier narrative is derived synthesis and has not been independently verified by this adapter.',
      'Source-document SHA-256 values establish content identity for the decoded text supplied to Chronovisor; they do not establish source authenticity or evidentiary quality.',
      ...(underdetermined ? ['The Chronovisor score margin is below its configured 0.080 gate; the case is explicitly marked underdetermined.'] : []),
      ...anchorLimitations
    ];

    const targetSlug = target.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'CASE';
    const scene = {
      schema_version: 'LKI_SCENE_V1',
      scene_id: 'CHRONOVISOR-' + String(data.iteration || 0) + '-' + targetSlug,
      created_at: createdAt,
      title: 'Chronovisor · ' + target,
      description: 'Evidence-aware projection of a Chronovisor case export. No unstructured narrative is converted into verified historical events.',
      domain: 'chronovisor',
      reality_status: 'historical_reconstruction',
      spatial_reference: {
        coordinate_system: 'abstract_graph',
        units: 'renderer_layout_only',
        origin_description: 'Node placement is presentation-only; it is not geography or a historical coordinate.'
      },
      temporal_model: {
        model: 'static',
        time_basis: 'not_applicable',
        notes: 'No structured historical event sequence is present in the exported case. A temporal event renderer must wait for sourced event records.'
      },
      entities,
      relations,
      provenance,
      limitations,
      presentation: {
        scientific: {
          enabled: true,
          epistemic_overlay: true,
          source_inspection: true,
          uncertainty_visible: true,
          data_overlay: true,
          annotation_level: 'detailed'
        },
        immersive: {
          enabled: true,
          epistemic_overlay: true,
          source_inspection: true,
          uncertainty_visible: true,
          visual_style: 'documentary_reconstruction',
          annotation_level: 'standard'
        }
      },
      domain_data: {
        adapter: 'lki-chronovisor-case-adapter/1.0.0',
        case_version: data.version || 'legacy-export',
        iteration: Number.isInteger(data.iteration) ? data.iteration : null,
        saved_at: String(data.savedAt || ''),
        target,
        envelope: String(data.envelope || ''),
        dossier_id: String(dossier.dossierId || ''),
        source_anchor_count: anchors.length,
        scenario_count: scenarioScores.length,
        scenario_score_model: '0.22G + 0.18L + 0.18A + 0.16T + 0.08M + 0.10P + 0.08C - penalty; clamped to [0,1]. Heuristic only.',
        scenario_scores: scenarioScores,
        scenario_margin: margin,
        underdetermined_gate: underdetermined
      }
    };
    validateScene(scene);
    return scene;
  }

  function validateScene(scene) {
    if (!scene || scene.schema_version !== 'LKI_SCENE_V1' ||
        scene.domain !== 'chronovisor' || scene.reality_status !== 'historical_reconstruction') {
      throw new Error('Chronovisor adapter produced an invalid LKI scene envelope.');
    }
    const entities = new Set(scene.entities.map(entity => entity.entity_id));
    const artifacts = new Set(scene.provenance.map(item => item.artifact_id));
    if (entities.size !== scene.entities.length || artifacts.size !== scene.provenance.length) {
      throw new Error('Chronovisor scene contains duplicate entity or artifact identities.');
    }
    for (const entity of scene.entities) {
      if (!Array.isArray(entity.provenance_refs) || !entity.provenance_refs.length ||
          entity.provenance_refs.some(ref => !artifacts.has(ref))) {
        throw new Error('Chronovisor scene entity has unresolved provenance: ' + entity.entity_id);
      }
    }
    for (const relation of scene.relations) {
      if (!entities.has(relation.from_entity) || !entities.has(relation.to_entity) ||
          relation.provenance_refs.some(ref => !artifacts.has(ref))) {
        throw new Error('Chronovisor scene relation has unresolved provenance or endpoints.');
      }
    }
    return true;
  }

  window.LumenChronovisorScene = Object.freeze({ buildScene, validateCase, validateScene });
})();