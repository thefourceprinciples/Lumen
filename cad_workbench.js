(function attachLumenCadWorkbench(root) {
  'use strict';

  function byId(dialog, id) {
    return dialog.querySelector('#' + id);
  }

  function parseJsonReply(reply) {
    const text = String(reply || '').trim()
      .replace(/^\uFEFF/, '')
      .replace(/^\s*```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/, '');
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('The model did not return a JSON object.');
    return JSON.parse(text.slice(start, end + 1));
  }

  function open() {
    let dialog = document.getElementById('lumen-cad-workbench');
    if (dialog) {
      dialog.showModal();
      return;
    }
    dialog = document.createElement('dialog');
    dialog.id = 'lumen-cad-workbench';
    dialog.style.cssText = 'width:min(860px,94vw);max-height:90vh;overflow:auto;padding:20px;background:#07120d;color:#e5f5ec;border:1px solid rgba(52,211,153,.4);border-radius:12px';
    dialog.innerHTML = `
      <h2>CAD Workbench · Plain-language to 3D</h2>
      <p style="margin:8px 0 12px;color:#a9c0b4">Describe one simple plate-like part. Lumen will propose a constrained geometry specification, validate it, and render it in the observatory. Nothing is sent to a machine or manufacturing service.</p>
      <label for="lumen-cad-request">DESIGN REQUEST</label>
      <textarea id="lumen-cad-request" rows="4" style="width:100%;margin:6px 0 10px" placeholder="Example: Create a 100 by 80 mm mounting plate, 8 mm thick, with a 20 mm center bore and four 6 mm mounting holes 35 mm from center horizontally and 25 mm vertically."></textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <button type="button" id="lumen-cad-sample">Load sample request</button>
        <button type="button" id="lumen-cad-develop" class="active">Develop outputs + render</button>
        <button type="button" id="lumen-cad-close">Close</button>
      </div>
      <p id="lumen-cad-status" role="status" style="white-space:pre-wrap;color:#a7f3d0;margin:8px 0">Ready. Geometry is limited to a simple extruded plate with optional through-holes.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <section><h3>Structured geometry</h3><pre id="lumen-cad-json" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:340px;overflow:auto;background:#020806;padding:10px;border-radius:6px">No proposal yet.</pre></section>
        <section><h3>Design notes</h3><pre id="lumen-cad-notes" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:340px;overflow:auto;background:#020806;padding:10px;border-radius:6px">No notes yet.</pre></section>
      </div>
      <p style="margin-top:12px;color:#fbbf24;font-size:.82rem">Prototype boundary: this creates a visualization-grade STL mesh. It does not create native parametric CAD, STEP/IGES, toleranced manufacturing drawings, validated material selection, or production-ready toolpaths. Review dimensions and clearances before relying on the model.</p>
    `;
    document.body.appendChild(dialog);

    const request = byId(dialog, 'lumen-cad-request');
    const status = byId(dialog, 'lumen-cad-status');
    const output = byId(dialog, 'lumen-cad-json');
    const notes = byId(dialog, 'lumen-cad-notes');
    byId(dialog, 'lumen-cad-sample').onclick = () => {
      request.value = 'Create a rectangular mounting plate 100 mm wide, 80 mm deep, and 8 mm thick. Add one centered 20 mm diameter through-bore and four 6 mm diameter through-holes at x = -35/+35 mm and y = -25/+25 mm. Keep the geometry symmetric.';
    };
    byId(dialog, 'lumen-cad-close').onclick = () => dialog.close();
    byId(dialog, 'lumen-cad-develop').onclick = async () => {
      const objective = request.value.trim();
      if (!objective) {
        status.textContent = 'Enter a design request first.';
        return;
      }
      if (typeof root.queryModel !== 'function' || !root.LUMEN_ARCHETYPE_MANIFEST?.engine?.engineer?.prompt) {
        status.textContent = 'The engineering model route is unavailable.';
        return;
      }
      if (!root.LumenCadSpec || typeof root.LumenCadSpec.validate !== 'function') {
        status.textContent = 'The CAD specification validator did not load.';
        return;
      }
      if (!root.LumenCadStage || typeof root.LumenCadStage.buildParametricSpec !== 'function') {
        status.textContent = 'The 3D stage is still loading. Wait a moment and retry.';
        return;
      }

      const button = byId(dialog, 'lumen-cad-develop');
      button.disabled = true;
      status.textContent = 'Lumen is translating the request into a bounded geometry proposal…';
      output.textContent = 'Waiting for structured proposal…';
      notes.textContent = 'Waiting for design notes…';
      try {
        const system = root.LUMEN_ARCHETYPE_MANIFEST.engine.engineer.prompt + '\n\n' +
          'CAD PROTOTYPE CONTRACT: Return exactly one JSON object and no markdown. ' +
          'This prototype supports only an extruded rectangular plate. Do not invent unsupported geometry. ' +
          'Required fields: shape="plate", part_id (lowercase identifier), part_file (simple .stl filename), ' +
          'material (one exact key: 6061_T6, 7075_T6, 1045_STEEL, 304_SS, TI_6AL_4V, PEEK_POLY, BOROSILICATE). ' +
          'Material must be explicitly supported by the design request; never infer it from a part name or design notes. ' +
          'width_mm (5–500), depth_mm (5–500), height_mm (1–100). Optional center_bore_mm is a through-bore diameter. ' +
          'Optional holes is an array of at most 8 objects {x,y,dia_mm}; x/y are center coordinates in mm from plate center. ' +
          'All holes must fit inside the plate, not overlap each other, and not intersect the center bore. ' +
          'Optional design_notes and manufacturing_notes are strings. Use JSON numbers, never strings, booleans, NaN, or Infinity. ' +
          'Do not silently omit requested features. If the request cannot be represented by this schema, return {"error":"..."} instead. ' +
          'Do not claim stress analysis, material certification, manufacturing readiness, or physical validation.';
        const result = await root.queryModel(system, [{ role: 'user', content: objective }], {
          temperature: 0.1,
          maxTokens: 1600,
          maxLatencyMs: 25000
        });
        const proposal = parseJsonReply(result.reply);
        if (proposal.error) throw new Error(String(proposal.error));
        const checked = root.LumenCadSpec.validate(proposal);
        if (!checked.ok) throw new Error('CAD proposal rejected:\n- ' + checked.errors.join('\n- '));
        const dimensions = root.LumenCadStage.buildParametricSpec(checked.value);
        output.textContent = JSON.stringify(checked.value, null, 2);
        notes.textContent = [
          'Model route: ' + String(result.engine || 'provider not reported'),
          'Measured mesh envelope: ' + dimensions.widthMm.toFixed(2) + ' × ' +
            dimensions.depthMm.toFixed(2) + ' × ' + dimensions.heightMm.toFixed(2) + ' mm',
          '',
          'Design notes:',
          checked.value.design_notes || '(none supplied)',
          '',
          'Manufacturing notes:',
          checked.value.manufacturing_notes || '(none supplied)',
          '',
          'Status: geometry rendered; independent engineering review remains required.'
        ].join('\n');
        status.textContent = 'Proposal validated and rendered. Review the geometry and JSON; use the 3D stage controls to orbit, change shading, or export STL.';
        root.appendChat?.('lumen', 'CAD proposal validated and rendered in the observatory. The mesh is a visualization output, not a manufacturing approval.', 'CAD WORKBENCH // RENDERED');
      } catch (error) {
        status.textContent = String(error.message || error);
        output.textContent = 'No geometry rendered. Invalid proposals fail closed.';
        notes.textContent = 'Correct the request or resolve the listed validation errors, then try again.';
      } finally {
        button.disabled = false;
      }
    };
    dialog.showModal();
  }

  root.openCadWorkbench = open;
})(typeof window !== 'undefined' ? window : globalThis);
