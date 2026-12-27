/* Local-only search across Lumen's browser archive.
   This module never sends archive contents to a model or network service. */
(function attachLumenKnowledgeSearch(root) {
  'use strict';

  const MAX_ENTRY_CHARS = 500000;
  const MAX_TOTAL_CHARS = 8000000;
  const MAX_RESULTS = 40;
  const SENSITIVE_KEYS = /(?:api.?key|token|password|secret|credential|authorization)/i;

  function flattenText(value, budget, depth = 0, seen = new WeakSet()) {
    if (budget.remaining <= 0 || depth > 7 || value === null || value === undefined) return;
    if (typeof value === 'string') {
      const part = value.slice(0, budget.remaining);
      budget.parts.push(part);
      budget.remaining -= part.length;
      return;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      const part = String(value);
      budget.parts.push(part);
      budget.remaining -= part.length;
      return;
    }
    if (typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      for (const item of value) {
        flattenText(item, budget, depth + 1, seen);
        if (budget.remaining <= 0) break;
      }
      return;
    }
    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE_KEYS.test(key)) continue;
      const keyText = key.slice(0, budget.remaining);
      budget.parts.push(keyText);
      budget.remaining -= keyText.length;
      if (budget.remaining <= 0) break;
      flattenText(item, budget, depth + 1, seen);
      if (budget.remaining <= 0) break;
    }
  }

  function makeEntry(id, type, title, value, status, updatedAt, action, actionId) {
    const budget = { parts: [], remaining: MAX_ENTRY_CHARS };
    flattenText(value, budget);
    const content = budget.parts.join('\n');
    return {
      id: String(id || type + ':' + title),
      type, title: String(title || 'Untitled record').slice(0, 180),
      content, status: String(status || 'LOCAL RECORD'),
      updatedAt: String(updatedAt || ''),
      action: action || null, actionId: actionId || null,
      truncated: budget.remaining <= 0
    };
  }

  function entriesFromRecord(record) {
    if (!record || typeof record !== 'object' || !record.data) return [];
    const data = record.data;
    const kind = String(record.kind || 'record');
    const updated = record.updated_at || data.updatedAt || '';
    if (kind === 'investigation_checkpoint') {
      return [makeEntry(record.id, 'Investigation', data.title, {
        title: data.title, question: data.question, conversation: data.conversation, events: data.events
      }, 'LOCAL CHECKPOINT · NOT VERIFIED', updated, 'investigation', data.id)];
    }
    if (kind === 'investigation_source') {
      const reviewed = typeof data.sanitizedText === 'string' && data.sanitizedText.length > 0;
      return [makeEntry(record.id, 'Source', data.name, {
        name: data.name, text: data.text, sanitizedText: data.sanitizedText
      }, reviewed ? 'SAFETY-REVIEWED · NOT FACTUALLY VERIFIED' : 'QUARANTINED · NOT AVAILABLE TO MODEL CONTEXT', updated)];
    }
    if (kind === 'source_reference') {
      return [makeEntry(record.id, 'Source reference', data.name || data.hash || record.id, data,
        data.evidence_status || 'REVIEW REQUIRED', updated)];
    }
    if (kind === 'monograph') {
      return [makeEntry(record.id, 'Manuscript', data.title || 'Active manuscript', data,
        'LOCAL DRAFT · NOT PUBLISHED', updated, 'manuscript')];
    }
    if (kind === 'almanac' && Array.isArray(data)) {
      return data.map((item, index) => makeEntry(
        item.framework_id || record.id + ':' + index,
        'Almanac', item.name || item.title || 'Almanac entry', item,
        item.evidence_status || item.gate || 'LOCAL RECORD', updated, 'almanac'
      ));
    }
    return [makeEntry(record.id, kind, data.name || data.title || record.id, data,
      data.evidence_status || 'LOCAL RECORD', updated)];
  }

  function searchRecords(records, query, extras = {}) {
    const normalized = String(query || '').trim().toLowerCase();
    if (normalized.length < 2) return { results: [], scanned: 0, truncated: false };
    const terms = [...new Set(normalized.match(/[\p{L}\p{N}_-]{2,}/gu) || [])];
    if (!terms.length) return { results: [], scanned: 0, truncated: false };
    const entries = [];
    let totalChars = 0;
    let truncated = false;
    const seen = new Set();
    const add = entry => {
      if (!entry || seen.has(entry.id)) return;
      seen.add(entry.id);
      if (totalChars >= MAX_TOTAL_CHARS) { truncated = true; return; }
      if (entry.content.length + entry.title.length > MAX_TOTAL_CHARS - totalChars) {
        const allowed = Math.max(0, MAX_TOTAL_CHARS - totalChars - entry.title.length);
        entry.content = entry.content.slice(0, allowed);
        entry.truncated = true;
        truncated = true;
      }
      totalChars += entry.content.length + entry.title.length;
      if (entry.truncated) truncated = true;
      entries.push(entry);
    };
    for (const record of Array.isArray(records) ? records : []) {
      if (totalChars >= MAX_TOTAL_CHARS) { truncated = true; break; }
      for (const entry of entriesFromRecord(record)) add(entry);
    }
    for (const [index, item] of (Array.isArray(extras.almanac) ? extras.almanac : []).entries()) {
      add(makeEntry(item.framework_id || 'almanac:' + index, 'Almanac',
        item.name || item.title || 'Almanac entry', item,
        item.evidence_status || item.gate || 'LOCAL RECORD', item.updatedAt, 'almanac'));
    }
    for (const [index, item] of (Array.isArray(extras.docIndex) ? extras.docIndex : []).entries()) {
      add(makeEntry(item.id || item.path || 'document:' + index, 'Indexed document',
        item.title || item.name || item.path || 'Indexed document', item,
        item.evidence_status || 'RETRIEVED · SOURCE REVIEW REQUIRED', item.updatedAt));
    }

    const results = [];
    for (const entry of entries) {
      const searchable = (entry.title + '\n' + entry.content).toLowerCase();
      const hits = terms.filter(term => searchable.includes(term));
      if (hits.length !== terms.length) continue;
      const phraseAt = searchable.indexOf(normalized);
      const firstAt = phraseAt >= 0 ? phraseAt : Math.min(...hits.map(term => searchable.indexOf(term)).filter(i => i >= 0));
      const contentOffset = Math.max(0, firstAt - entry.title.length - 1);
      const excerpt = entry.content.slice(Math.max(0, contentOffset - 90), Math.min(entry.content.length, contentOffset + 150)).replace(/\s+/g, ' ').trim();
      results.push({
        ...entry,
        excerpt: excerpt || entry.title,
        score: (phraseAt >= 0 ? 100 : 0) + hits.length * 10
      });
    }
    results.sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt));
    return { results: results.slice(0, MAX_RESULTS), scanned: entries.length, truncated };
  }

  root.LumenKnowledgeSearch = Object.freeze({ searchRecords });

  function mount() {
    const doc = root.document;
    const button = doc?.getElementById('lumen-search-archive');
    if (!button || doc.getElementById('lumen-knowledge-search')) return;
    const style = doc.createElement('style');
    style.textContent = `
      #lumen-knowledge-search{width:min(900px,94vw);max-width:900px;max-height:86vh;padding:20px;background:#07110d;color:#e2e8f0;border:1px solid rgba(52,211,153,.45);border-radius:12px;box-shadow:0 24px 80px #000b}
      #lumen-knowledge-search::backdrop{background:rgba(0,0,0,.78);backdrop-filter:blur(5px)}
      #lumen-knowledge-search h2{margin:0 0 6px;color:#6ee7b7;font:700 1rem var(--font-mono);letter-spacing:.08em}
      #lumen-knowledge-search p{color:#94a3b8;font-size:.78rem;line-height:1.5}
      .lks-search-row{display:flex;gap:8px;margin:14px 0}
      .lks-search-row input{flex:1;min-width:0;background:#020806;color:#e2e8f0;border:1px solid #315b49;border-radius:6px;padding:10px}
      .lks-search-status{min-height:1.4em;color:#94a3b8;font: .7rem var(--font-mono)}
      .lks-results{display:flex;flex-direction:column;gap:8px;max-height:54vh;overflow:auto;margin-top:10px}
      .lks-result{border:1px solid #244536;background:rgba(8,25,17,.8);border-radius:8px;padding:10px}
      .lks-meta{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;color:#6ee7b7;font:.64rem var(--font-mono)}
      .lks-result h3{font-size:.88rem;margin:5px 0;color:#e2e8f0}
      .lks-result .lks-status{font-size:.68rem;color:#fbbf24}
      .lks-result .lks-excerpt{font-size:.76rem;color:#cbd5e1;white-space:normal;overflow-wrap:anywhere}
      .lks-result button{margin-top:6px}
      .lks-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}
      @media(max-width:600px){.lks-search-row{flex-direction:column}.lks-footer{align-items:stretch;flex-direction:column}}
    `;
    doc.head.appendChild(style);
    const dialog = doc.createElement('dialog');
    dialog.id = 'lumen-knowledge-search';
    dialog.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <h2>LOCAL KNOWLEDGE SEARCH</h2>
        <button type="button" id="lks-close">Close</button>
      </div>
      <p>Search this browser's investigations, imported sources, Almanac, manuscripts, and indexed documents. This is exact local retrieval: no model call and no network request. Search results are retrieved records, not independently verified claims.</p>
      <div class="lks-search-row">
        <input id="lks-query" type="search" maxlength="160" placeholder="Search words or an exact phrase…" autocomplete="off">
        <button type="button" class="active" id="lks-search">Search archive</button>
      </div>
      <div class="lks-search-status" id="lks-status" role="status" aria-live="polite">Ready. Enter at least two characters.</div>
      <div class="lks-results" id="lks-results"></div>
      <div class="lks-footer"><span>LOCAL BROWSER ARCHIVE · READ ONLY</span><span id="lks-count"></span></div>
    `;
    doc.body.appendChild(dialog);
    const queryInput = dialog.querySelector('#lks-query');
    const status = dialog.querySelector('#lks-status');
    const resultsBox = dialog.querySelector('#lks-results');
    const count = dialog.querySelector('#lks-count');

    function render(results, summary) {
      resultsBox.replaceChildren();
      count.textContent = results.length + ' result' + (results.length === 1 ? '' : 's');
      for (const item of results) {
        const card = doc.createElement('article');
        card.className = 'lks-result';
        const meta = doc.createElement('div');
        meta.className = 'lks-meta';
        const type = doc.createElement('span');
        type.textContent = item.type;
        const date = doc.createElement('span');
        date.textContent = item.updatedAt ? item.updatedAt.slice(0, 10) : 'LOCAL';
        meta.append(type, date);
        const title = doc.createElement('h3');
        title.textContent = item.title;
        const state = doc.createElement('div');
        state.className = 'lks-status';
        state.textContent = item.status;
        const resultExcerpt = doc.createElement('p');
        resultExcerpt.className = 'lks-excerpt';
        resultExcerpt.textContent = item.excerpt;
        card.append(meta, title, state, resultExcerpt);
        // Keep the indexed record readable in place. An Almanac entry is
        // a catalog record, not necessarily the underlying source.
        const detail = doc.createElement('details');
        const summary = doc.createElement('summary');
        summary.textContent = 'Read indexed record';
        const note = doc.createElement('p');
        note.textContent = item.type === 'Almanac'
          ? 'Catalog entry only. This does not establish that the underlying source is available or verified.'
          : 'Indexed local content. Review status does not establish factual accuracy.';
        const body = doc.createElement('pre');
        body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:45vh;overflow:auto;font:inherit;line-height:1.5';
        body.textContent = item.content || 'No indexed content is available.';
        detail.append(summary, note, body);
        if (item.truncated) {
          const warning = doc.createElement('p');
          warning.textContent = 'This indexed record is partial; the search index has a size limit.';
          detail.appendChild(warning);
        }
        card.appendChild(detail);
        if (item.action === 'investigation' && item.actionId) {
          const open = doc.createElement('button');
          open.type = 'button';
          open.textContent = 'Open investigation';
          open.addEventListener('click', async () => {
            const ok = await root.LumenResearchDesk?.openInvestigation(item.actionId);
            if (ok) dialog.close();
            else status.textContent = 'Could not open that investigation. The current work was kept intact.';
          });
          card.appendChild(open);
        } else if (item.action === 'almanac') {
          const open = doc.createElement('button');
          open.type = 'button';
          open.textContent = 'Open Almanac';
          open.addEventListener('click', () => root.openAlmanacViewer?.());
          card.appendChild(open);
        } else if (item.action === 'manuscript') {
          const open = doc.createElement('button');
          open.type = 'button';
          open.textContent = 'Open manuscript';
          open.addEventListener('click', () => root.openLatestDossier?.());
          card.appendChild(open);
        }
        resultsBox.appendChild(card);
      }
      status.textContent = summary;
    }

    async function search() {
      const query = queryInput.value.trim();
      if (query.length < 2) {
        render([], 'Enter at least two characters.');
        return;
      }
      status.textContent = 'Searching local records…';
      try {
        const records = await root.LumenArchiveDB?.getAllRecords?.();
        if (!Array.isArray(records)) throw new Error('The local archive is unavailable.');
        const state = root.LUMEN_STATE || {};
        const result = searchRecords(records, query, { almanac: state.almanac, docIndex: state.docIndex });
        render(result.results, result.results.length
          ? 'Searched ' + result.scanned + ' local records. ' + (result.truncated ? 'Some large records were scanned partially.' : 'Search complete.')
          : 'No matches found in ' + result.scanned + ' local records.' + (result.truncated ? ' Large records were scanned partially.' : ''));
      } catch (error) {
        render([], 'Local search unavailable: ' + String(error.message || error));
      }
    }

    button.addEventListener('click', () => {
      dialog.showModal();
      queryInput.focus();
    });
    dialog.querySelector('#lks-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('#lks-search').addEventListener('click', search);
    queryInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') search();
    });
  }

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
