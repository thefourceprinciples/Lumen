(function initIsolatedCadSyncBridge() {
  const CARDS = {
    '6061_T6':      { E: 68.9,  Sy: 276.0, C_F: 0.8914 },
    '7075_T6':      { E: 71.7,  Sy: 503.0, C_F: 0.9120 },
    '1045_STEEL':   { E: 205.0, Sy: 310.0, C_F: 0.9234 },
    '304_SS':       { E: 193.0, Sy: 215.0, C_F: 0.9050 },
    'TI_6AL_4V':    { E: 113.8, Sy: 880.0, C_F: 0.9480 },
    'PEEK_POLY':    { E: 3.6,   Sy: 95.0,  C_F: 0.8420 },
    'BOROSILICATE': { E: 64.0,  Sy: 50.0,  C_F: 0.8650 },
  };

  function resolveKey(mat) {
    const m = String(mat || '6061-T6 Aluminum').toUpperCase();
    if (m.includes('1045')) return '1045_STEEL';
    if (m.includes('7075')) return '7075_T6';
    if (m.includes('304') || m.includes('316')) return '304_SS';
    if (m.includes('TI')) return 'TI_6AL_4V';
    if (m.includes('PEEK')) return 'PEEK_POLY';
    if (m.includes('BORO') || m.includes('QUARTZ')) return 'BOROSILICATE';
    return '6061_T6';
  }

  function syncActiveCadPart() {
    const spec = window.LumenCadStage?.getActiveSpec?.();
    if (!spec) return;
    const pKey = resolveKey(spec.material);
    const card = CARDS[pKey];
    const stEl = document.getElementById('fource-md-status');
    if (stEl) {
      stEl.style.color = '#34d399';
      stEl.textContent = `${spec.part_id || 'CAD'} (${spec.material || pKey}) · E=${card.E} GPa · Sy=${card.Sy} MPa · C_F=${card.C_F} · SYNCED`;
    }
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('fource-md-cuc-32');
      ch.postMessage({
        kind: 'LUMEN_CAD_SPEC',
        preset_key: pKey,
        spec,
        passed: true,
        timestamp: new Date().toISOString(),
      });
      ch.close();
    }
  }

  // Re-sync whenever a new CAD part is synthesized or after kernel heartbeats
  const origRun = window.runTurnkeyCadGeneration;
  if (typeof origRun === 'function') {
    window.runTurnkeyCadGeneration = async function() {
      const res = await origRun.apply(this, arguments);
      syncActiveCadPart();
      return res;
    };
  }
  setInterval(syncActiveCadPart, 2600);
})();
