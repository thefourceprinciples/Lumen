import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const storageSource = fs.readFileSync(path.join(root, "storage.js"), "utf8");
const secretsSource = fs.readFileSync(path.join(root, "secrets.js"), "utf8");
const knowledgeSource = fs.readFileSync(path.join(root, "knowledge_search.js"), "utf8");
const navigationSource = fs.readFileSync(path.join(root, "navigation.js"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const manifestSource = fs.readFileSync(path.join(root, "archetype-manifest.js"), "utf8");
const workspace = fs.readFileSync(path.join(root, "workspace.js"), "utf8");
const addon = fs.readFileSync(path.join(root, "lumen_addons.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sha256Source = fs.readFileSync(path.join(root, "sha256.js"), "utf8");

test("chat metadata is inserted as text, not interpolated into HTML", () => {
  assert.match(app, /metaNode\.textContent\s*=\s*String\(meta\s*\?\?\s*''\)/);
  assert.doesNotMatch(app, /div\.innerHTML\s*=\s*['"`]\s*<div class=["']msg-meta/);
});

test("ledger entries are created as text nodes", () => {
  assert.match(app, /line\.appendChild\(document\.createTextNode\(/);
  assert.doesNotMatch(app, /box\.innerHTML\s*\+=/);
});

test("checkpoint persistence reports failure to its callers", () => {
  assert.match(workspace, /async function saveCheckpoint[\s\S]*?return true;[\s\S]*?return false;/);
});

test("investigation switching aborts when checkpointing fails", () => {
  assert.match(workspace, /async function switchInvestigationSafely\(targetId\)[\s\S]*?const saved = await saveCheckpoint\('Checkpoint before switching investigations'[\s\S]*?if \(!saved\)[\s\S]*?return false;[\s\S]*?return await loadInvestigation\(targetId\)/);
  assert.match(workspace, /openInvestigation: switchInvestigationSafely/);
});

test("starting a new investigation aborts when checkpointing fails", () => {
  assert.match(workspace, /const saved = await saveCheckpoint\('Checkpoint before starting a new investigation'[\s\S]*?if \(!saved\)[\s\S]*?return;[\s\S]*?activeId = makeId\(\)/);
});

test("keyword labels cannot promote a record to a verified epistemic tier", () => {
  assert.ok(app.includes("function classifyEpistemicTier(_filenameOrText)"));
  assert.ok(app.includes("return 'PROSPECTIVE // BENCH-PENDING';"));
  assert.ok(!app.includes("return 'CANONICAL // CORE AXIOM';"));
  assert.ok(!app.includes("return 'VERIFIED // DETERMINISTIC';"));
});

test("an attached source never automatically becomes a primary witness", () => {
  assert.ok(addon.includes("provenance_class: 'SYNTHESIS_DERIVED'"));
  assert.ok(addon.includes("ratified_by_steward: false"));
  assert.ok(addon.includes("legacy_provenance_claim"));
  assert.ok(addon.includes("if (next.provenance_class === 'WITNESS_PRIMARY')"));
  assert.ok(addon.includes("legacy_ratification_record_claim"));
  assert.ok(!addon.includes("const hasWitness = Boolean("));
  assert.ok(app.includes("tier: 'RETRIEVED // SOURCE-IDENTIFIED'"));
  assert.ok(!app.includes("tier: 'VERIFIED // DETERMINISTIC'"));
});

test("model- and user-derived proposal values are rendered through DOM text/value APIs", () => {
  const start = addon.indexOf("window.openProposalModal = function()");
  const end = addon.indexOf("// Mount \"Propose & Dispatch\"", start);
  const proposalUi = addon.slice(start, end);
  assert.ok(proposalUi.includes("dlg.replaceChildren("));
  assert.ok(proposalUi.includes("label.textContent = String(field.label"));
  assert.ok(proposalUi.includes("input.value = String(field.value"));
  assert.ok(!proposalUi.includes("dlg.innerHTML"));
});

test("starter controls use text nodes and event listeners", () => {
  const start = addon.indexOf("function renderStarterPills");
  const end = addon.indexOf("function enableSatelliteButtons", start);
  const starterUi = addon.slice(start, end);
  assert.ok(starterUi.includes("button.textContent = String(item.label"));
  assert.ok(starterUi.includes("button.addEventListener"));
  assert.ok(!starterUi.includes("strip.innerHTML"));
});

test("provenance log details are inserted as text", () => {
  const start = indexHtml.indexOf("function logToGardenGate");
  const end = indexHtml.indexOf("async function verifyText", start);
  const logger = indexHtml.slice(start, end);
  assert.ok(logger.includes("document.createTextNode"));
  assert.ok(!logger.includes("ledger.innerHTML"));
});

test("CAD blueprint SVG escapes untrusted text fields before markup insertion", () => {
  const start = addon.indexOf("window.renderParametricCadBlueprint");
  const end = addon.indexOf("const titleEl = document.getElementById('dossier-title')", start);
  const blueprint = addon.slice(start, end);
  assert.ok(blueprint.includes("const escapeXmlText = value =>"));
  for (const field of ["viewTitle", "partId", "shapeType.toUpperCase()", "row3Value", "row4Value", "jobId", "String(partName)", "String(matName)", "String(hashStr)"]) {
    assert.ok(blueprint.includes("escapeXmlText(" + field));
  }
  assert.ok(blueprint.includes("ENGINEERING SCREENING CALLOUTS · NOT A CERTIFICATION"));
  assert.ok(!blueprint.includes("WITNESS_PRIMARY (O=1.00)"));
});
test("IndexedDB read failures are not represented as an empty archive", () => {
  const start = addon.indexOf("async function getAllRecords()");
  const end = addon.indexOf("async function syncStateToIndexedDB()", start);
  const reader = addon.slice(start, end);
  assert.ok(reader.includes("reject(lastStorageError)"));
  assert.ok(!reader.includes("catch (_)"));
  assert.ok(!reader.includes("return new Array()"));
});

test("archive synchronization reports individual write failures", () => {
  const start = addon.indexOf("async function syncStateToIndexedDB()");
  const end = addon.indexOf("async function hydrateFromIndexedDB()", start);
  const sync = addon.slice(start, end);
  assert.ok(sync.includes("const failures = []"));
  assert.ok(sync.includes("ok: failures.length === 0"));
});

test("archive hydration exposes an unavailable state instead of silently skipping", () => {
  const start = addon.indexOf("async function hydrateFromIndexedDB()");
  const end = addon.indexOf("function getStatus()", start);
  const hydrate = addon.slice(start, end);
  assert.ok(hydrate.includes("status: 'UNAVAILABLE'"));
  assert.ok(hydrate.includes("return { ok: false"));
});
test("external Fource-MD and Chronovisor broadcasts require bounded ToposGuard inspection", () => {
  assert.ok(addon.includes("function inspectExternalBridgePayload"));
  assert.ok(addon.includes("inspection.allowExecution !== true"));
  assert.ok(addon.includes("inspection.allowMemoryWrite !== true"));
  assert.ok(addon.includes("validateFourceMdPacket"));
  assert.ok(addon.includes("inspectExternalBridgePayload(msg.payload, 'fource_md_broadcast')"));
  assert.ok(addon.includes("inspectExternalBridgePayload(msg.payload, 'chronovisor_broadcast')"));
  assert.ok(addon.includes("st.attachedQuarantined = false"));
  assert.ok(addon.includes("UNVERIFIED FOURCE-MD SOURCE REFERENCE"));
  assert.ok(addon.includes("UNVERIFIED CHRONOVISOR SOURCE REFERENCE"));
});

test("quarantined prompts stop before command dispatch and provider execution", () => {
  const start = app.indexOf("window.sendMessage = async function()");
  const end = app.indexOf("window.resetToposBridge = function()", start);
  const send = app.slice(start, end);
  const quarantineStop = send.indexOf("if (promptQuarantined) return;");
  const pushDispatch = send.indexOf("await window.pushToGardenRepo()");
  const gardenDispatch = send.indexOf("const gardenCmd =");
  const providerDispatch = send.indexOf("await queryModel(fullSystem, buildConversationContext()");
  assert.ok(start >= 0 && quarantineStop > 0);
  assert.ok(quarantineStop < pushDispatch);
  assert.ok(quarantineStop < gardenDispatch);
  assert.ok(quarantineStop < providerDispatch);
});

test("quarantined attached sources stop before every sendMessage dispatch path", () => {
  const start = app.indexOf("window.sendMessage = async function()");
  const end = app.indexOf("window.resetToposBridge = function()", start);
  const send = app.slice(start, end);
  const attachedStop = send.indexOf("if (state.attachedQuarantined)");
  assert.ok(attachedStop > 0);
  assert.ok(attachedStop < send.indexOf("await window.pushToGardenRepo()"));
  assert.ok(attachedStop < send.indexOf("const gardenCmd ="));
  assert.ok(attachedStop < send.indexOf("await queryModel(fullSystem, buildConversationContext()"));
});

test("direct and intercepted CAD generation enforce ToposGuard quarantine", () => {
  const start = addon.indexOf("window.runTurnkeyCadGeneration = async function(userPrompt, options = {})");
  const end = addon.indexOf("const origSendMessage = window.sendMessage", start);
  const cad = addon.slice(start, end);
  const sendStart = addon.indexOf("window.sendMessage = async function()", end);
  const sendEnd = addon.indexOf("\\n    };", sendStart);
  const cadSend = addon.slice(sendStart, sendEnd);
  assert.ok(start >= 0 && end > start);
  assert.ok(cad.includes("st.attachedQuarantined"));
  assert.ok(cad.includes("inspection?.allowExecution !== true"));
  assert.ok(cadSend.includes("inspection?.allowExecution !== true"));
  assert.ok(cadSend.includes("runTurnkeyCadGeneration(text, { interfaceVerdict: inspection })"));
});

test("the shared model provider wrapper requires ToposGuard execution approval", () => {
  const start = addon.indexOf("window.queryModel = async function(systemPrompt, messages, options = {})");
  const end = addon.indexOf("const origAutoPlant", start);
  const wrapper = addon.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.ok(wrapper.includes("inspection?.allowExecution !== true"));
  assert.ok(wrapper.includes("st.attachedQuarantined"));
  assert.ok(wrapper.includes("origQueryModel.call(this, governedPrompt, messages, options)"));
});

test("resetting ToposGuard clears all attached source text and metadata", () => {
  const start = app.indexOf("window.resetToposBridge = function()");
  const end = app.indexOf("function updateVitalsUI", start);
  const reset = app.slice(start, end);
  assert.ok(reset.includes("state.attachedFullText = ''"));
  assert.ok(reset.includes("state.attachedContext = ''"));
  assert.ok(reset.includes("state.attachedFilename = ''"));
  assert.ok(reset.includes("state.attachedQuarantined = false"));
});

test("external bridge claims cannot replace the Lumen-computed source digest", () => {
  assert.ok(addon.includes("claimed_audit_root_hash: safeBridgeText(msg.audit_root_hash, 128)"));
  assert.ok(addon.includes("const hashStr = pkt.lumen_ingest_sha256 || 'UNSEALED-SCREENING-DRAFT'"));
  assert.ok(!addon.includes("st.attachedHash = msg.audit_root_hash || ''"));
});

test("Fource-MD fields used by the CAD renderer cannot contain raw markup delimiters", () => {
  assert.ok(addon.includes("function safeCadLabel(value, maxLength = 160)"));
  assert.ok(addon.includes("safeBridgeText(value, maxLength).replace(/[&<>]/g, ' ')"));
  assert.ok(addon.includes("job_id: safeCadLabel("));
  assert.ok(addon.includes("part_name: safeCadLabel("));
  assert.ok(addon.includes("name: safeCadLabel(materials.name"));
});

test("observatory layout has tablet and mobile grid modes, including roam overrides", () => {
  assert.ok(indexHtml.includes("@media (max-width: 1180px)"));
  assert.ok(indexHtml.includes("@media (max-width: 760px)"));
  assert.ok(indexHtml.includes("body.layout-roam main"));
  assert.ok(indexHtml.includes("grid-template-columns: minmax(0, 1fr)"));
  assert.ok(indexHtml.includes("main > #avatar-stage"));
  assert.ok(indexHtml.includes("main > .panel-right"));
  assert.ok(indexHtml.includes("main > .panel-left"));
});

test("file-size preflight happens before browser file text is loaded", () => {
  const start = workspace.indexOf("window.handleFileUpload = function(event)");
  const sizeCheck = workspace.indexOf("file.size > MAX_SOURCE_BYTES", start);
  const readFile = workspace.indexOf("file.text()", start);
  assert.ok(start >= 0 && sizeCheck > start && readFile > sizeCheck);
});

test("investigation backups validate checkpoint, source, and role schemas", () => {
  assert.ok(workspace.includes("function validateCheckpointRecord(input)"));
  assert.ok(workspace.includes("function validateBackupSource(input, checkpoint)"));
  assert.ok(workspace.includes("ALLOWED_ROLES.has(role)"));
  assert.ok(workspace.includes("conversation.length > 2000"));
  assert.ok(workspace.includes("chatHistory.length > 4"));
  assert.ok(workspace.includes("Checkpoint source identifier and digest must be supplied together."));
});

test("new backups carry a checkpoint integrity digest and re-quarantine sources", () => {
  assert.ok(workspace.includes("checkpoint_sha256: checkpointHash"));
  assert.ok(workspace.includes("sanitizedText: ''"));
  assert.ok(workspace.includes("quarantined: true"));
  assert.ok(workspace.includes("const actualHash = await digest(source.text)"));
});

test("restoring a checkpoint verifies its sanitized source digest and reports success", () => {
  const start = workspace.indexOf("async function loadInvestigation(id)");
  const end = workspace.indexOf("async function startNewInvestigation()", start);
  const loader = workspace.slice(start, end);
  assert.ok(loader.includes("await digest(nextSource.sanitizedText)"));
  assert.ok(loader.includes("return true;"));
  assert.ok(loader.includes("return false;"));
});

test("archive restoration does not convert read failures into an empty archive", () => {
  assert.ok(!workspace.includes("getRecords().catch(() => [])"));
  assert.ok(workspace.includes("setStatus('Archive unavailable: ' + error.message, 'error')"));
});

test("the observatory avatar and STL tools load only pinned local Three.js assets", () => {
  assert.ok(indexHtml.includes("./vendor/three-r134/three.min.js"));
  assert.ok(indexHtml.includes("./vendor/three-r134/STLLoader.js"));
  assert.ok(indexHtml.includes("./vendor/three-r134/STLExporter.js"));
  assert.ok(indexHtml.includes("await loadLocalScript('./avatar3d.js?v=284')"));
  assert.ok(!indexHtml.includes("cdnjs.cloudflare.com/ajax/libs/three.js"));
  assert.ok(!indexHtml.includes("cdn.jsdelivr.net/npm/three@0.134.0"));
});

test("vendored Three.js distribution includes its upstream MIT license", () => {
  const vendorLicense = fs.readFileSync(path.join(root, "vendor/three-r134/LICENSE"), "utf8");
  const vendorReadme = fs.readFileSync(path.join(root, "vendor/three-r134/README.md"), "utf8");
  assert.ok(vendorLicense.includes("The MIT License"));
  assert.ok(vendorReadme.includes("r134"));
  assert.ok(vendorReadme.includes("MIT"));
});

test("inline browser scripts in index.html remain syntactically valid", () => {
  const blocks = [...indexHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(blocks.length > 0);
  for (const block of blocks) {
    const source = block[1].trim();
    if (!source) continue;
    assert.doesNotThrow(() => new vm.Script(source));
  }
});
test("one canonical manifest defines exactly the ten existing Lumen archetypes", () => {
  const context = { window: {} };
  vm.runInNewContext(manifestSource, context);
  const manifest = context.window.LUMEN_ARCHETYPE_MANIFEST;
  const keys = ["base", "detective", "engineer", "oracle", "apothecary", "advocate", "architect", "strategist", "pedagogue", "scholar"];
  assert.equal(manifest.version, "1.0.0");
  assert.deepEqual(Object.keys(manifest.engine), keys);
  assert.deepEqual(Object.keys(manifest.profiles), keys);
  assert.deepEqual(Object.keys(manifest.labels), keys);
  for (const key of keys) {
    assert.ok(manifest.engine[key].prompt);
    assert.ok(Array.isArray(manifest.engine[key].passes));
    assert.ok(manifest.profiles[key].title);
    assert.ok(manifest.profiles[key].subtitle);
    assert.ok(Array.isArray(manifest.profiles[key].primaryButtons));
  }
});

test("application routing, workstation profiles, and selector labels consume the canonical manifest", () => {
  assert.ok(app.includes("window.LUMEN_ARCHETYPE_MANIFEST"));
  assert.ok(app.includes("const ARCHETYPES = ARCHETYPE_MANIFEST.engine"));
  assert.ok(app.includes("personaSelect.replaceChildren(options)"));
  assert.ok(!app.includes("const ARCHETYPES = {"));
  assert.ok(addon.includes("const ARCHETYPE_PROFILES = window.LUMEN_ARCHETYPE_MANIFEST.profiles"));
  assert.ok(!addon.includes("const ARCHETYPE_PROFILES = {"));
  assert.ok(indexHtml.indexOf('<script src="./archetype-manifest.js"></script>') < indexHtml.indexOf('<script src="./app.js?v=329">'));
});


test("offline SHA-256 fallback matches standard known vectors and Node crypto", () => {
  const context = { window: {}, TextEncoder, Uint8Array, DataView, Math };
  vm.runInNewContext(sha256Source, context);
  const sha256 = context.window.LumenSHA256Fallback;
  assert.equal(sha256(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const value of ["Lumen offline integrity", "The quick brown fox jumps over the lazy dog", "Lumen 🌱 — 世界", "x".repeat(10000)]) {
    const expected = createHash("sha256").update(value, "utf8").digest("hex");
    assert.equal(sha256(value), expected);
  }
});

test("browser and Research Desk SHA-256 callers use the local fallback instead of a fake digest", () => {
  assert.ok(indexHtml.includes('<script src="./sha256.js"></script>'));
  assert.ok(indexHtml.includes("window.LumenSHA256Fallback(value)"));
  assert.ok(!indexHtml.includes("local-non-https-context"));
  assert.ok(workspace.includes("window.LumenSHA256Fallback(text)"));
});


test("browser storage adapter recovers from malformed JSON and rejects invalid saved shapes", () => {
  const backing = new Map([
    ["BROKEN_JSON", "{not-json"],
    ["WRONG_SHAPE", JSON.stringify({ unexpected: true })],
    ["VALID_ARRAY", JSON.stringify([{ id: "record-1" }])]
  ]);
  const context = {
    window: { localStorage: {
      getItem: key => backing.has(key) ? backing.get(key) : null,
      setItem: (key, value) => backing.set(key, value),
      removeItem: key => backing.delete(key)
    } }
  };
  vm.runInNewContext(storageSource, context);
  const storage = context.window.LumenStorage;
  assert.deepEqual(storage.readJson("BROKEN_JSON", [], Array.isArray), []);
  assert.deepEqual(storage.readJson("WRONG_SHAPE", [], Array.isArray), []);
  assert.deepEqual(Array.from(storage.readJson("VALID_ARRAY", [], Array.isArray), item => item.id), ["record-1"]);
  assert.equal(storage.getWarnings().length, 2);
  assert.equal(backing.get("BROKEN_JSON"), "{not-json");
  const repaired = storage.set("BROKEN_JSON", "[]");
  assert.equal(repaired.persisted, true);
  assert.equal(backing.get("LUMEN_RECOVERY_BACKUP_V1_BROKEN_JSON"), "{not-json");
  assert.equal(backing.get("BROKEN_JSON"), "[]");
});

test("browser storage adapter remains usable in volatile mode when localStorage is unavailable", () => {
  const backing = new Map([["LUMEN_TEST", "stale-persisted-value"]]);
  const context = {
    window: { localStorage: {
      getItem: key => backing.get(key) ?? null,
      setItem: () => { throw new Error("quota exceeded"); },
      removeItem: key => backing.delete(key)
    } }
  };
  vm.runInNewContext(storageSource, context);
  const storage = context.window.LumenStorage;
  const result = storage.set("LUMEN_TEST", "session-only");
  assert.equal(result.ok, true);
  assert.equal(result.persisted, false);
  assert.equal(storage.get("LUMEN_TEST"), "session-only");
  storage.remove("LUMEN_TEST");
  assert.equal(storage.get("LUMEN_TEST"), null);
  assert.ok(storage.getWarnings().length >= 1);
});

test("application startup uses validated storage reads rather than unguarded JSON.parse(localStorage)", () => {
  assert.ok(app.includes("LUMEN_STORAGE.readJson('LUMEN_ALMANAC_SEEDS', [], Array.isArray)"));
  assert.ok(app.includes("LUMEN_STORAGE.readJson('LUMEN_DOC_INDEX_V1', [], Array.isArray)"));
  assert.ok(app.includes("LUMEN_STORAGE.readJson('LUMEN_BOOK_STATE', null"));
  assert.ok(!app.includes("JSON.parse(localStorage.getItem"));
  assert.ok(indexHtml.includes('<script src="./storage.js?v=1"></script>'));
  assert.ok(workspace.includes("window.LumenStorage.get('LUMEN_ACTIVE_INVESTIGATION')"));
  assert.ok(addon.includes("window.LumenStorage.get('HOSHI_LUMEN_HANDOFF_PAYLOAD')"));
  const startupIndex = app.indexOf("saveBookState();\nupdateVitalsUI();");
  const warningIndex = app.indexOf("LUMEN_STORAGE.getWarnings().forEach", startupIndex);
  assert.ok(startupIndex >= 0 && warningIndex > startupIndex);
  assert.ok(!app.includes("localStorage."));
});


test("browser credentials migrate from localStorage into memory and persistent copies are removed", () => {
  const backing = new Map([
    ["LUMEN_GEMINI_KEY", "legacy-model-key"],
    ["LUMEN_GITHUB_PAT", "legacy-github-token"]
  ]);
  const context = {
    window: { localStorage: {
      getItem: key => backing.get(key) ?? null,
      setItem: (key, value) => backing.set(key, value),
      removeItem: key => backing.delete(key)
    } }
  };
  vm.runInNewContext(secretsSource, context);
  const secrets = context.window.LumenSecrets;
  assert.equal(secrets.get("LUMEN_GEMINI_KEY"), "legacy-model-key");
  assert.equal(secrets.get("LUMEN_GITHUB_PAT"), "legacy-github-token");
  assert.equal(backing.has("LUMEN_GEMINI_KEY"), false);
  assert.equal(backing.has("LUMEN_GITHUB_PAT"), false);
});

test("new browser credentials remain memory-only", () => {
  let writes = 0;
  const context = {
    window: { localStorage: {
      getItem: () => null,
      setItem: () => { writes++; },
      removeItem: () => {}
    } }
  };
  vm.runInNewContext(secretsSource, context);
  const secrets = context.window.LumenSecrets;
  secrets.set("LUMEN_GEMINI_KEY", "session-key");
  assert.equal(secrets.get("LUMEN_GEMINI_KEY"), "session-key");
  assert.equal(writes, 0);
  secrets.remove("LUMEN_GEMINI_KEY");
  assert.equal(secrets.get("LUMEN_GEMINI_KEY"), null);
});

test("application credential paths use memory-only secrets rather than persistent storage", () => {
  assert.ok(app.includes("window.LumenSecrets.get('LUMEN_GEMINI_KEY')"));
  assert.ok(app.includes("window.LumenSecrets.set('LUMEN_GEMINI_KEY', val)"));
  assert.ok(app.includes("window.LumenSecrets.get('LUMEN_GITHUB_PAT')"));
  assert.ok(!app.includes("LumenStorage.get('LUMEN_GITHUB_PAT')"));
  assert.ok(!app.includes("LumenStorage.set('LUMEN_GITHUB_PAT'"));
  assert.ok(indexHtml.includes('<script src="./secrets.js?v=1"></script>'));
  assert.ok(indexHtml.includes("held in page memory for this session"));
});


test("local knowledge search indexes investigations, source records, Almanac, and monographs", () => {
  const context = { window: {} };
  vm.runInNewContext(knowledgeSource, context);
  const api = context.window.LumenKnowledgeSearch;
  const records = [
    { id: "INVESTIGATION_inv-1", kind: "investigation_checkpoint", data: {
      id: "inv-1", title: "Quartz habitat study", question: "How does quartz weather?",
      conversation: [{ role: "assistant", text: "Quartz fractures along predictable planes." }]
    } },
    { id: "SOURCE_abc", kind: "investigation_source", data: {
      id: "SOURCE_abc", name: "quartz-field-notes.md", text: "Quartz grains in coastal pools.",
      sha256: "a".repeat(64)
    } },
    { id: "WITNESS_123", kind: "source_reference", data: {
      text: "Quartz transport is a derived hypothesis.", evidence_status: "REVIEW_REQUIRED",
      token: "do-not-index-this-secret"
    } },
    { id: "ALMANAC_MASTER", kind: "almanac", data: [
      { framework_id: "FR-123", name: "Quartz Garden", one_line_invariant: "Quartz substrate retains heat." }
    ] },
    { id: "SCHOLAR_MONOGRAPH_ACTIVE", kind: "monograph", data: {
      title: "Mineral Systems", fullText: "Quartz is a common silicate mineral."
    } }
  ];
  const result = api.searchRecords(records, "quartz");
  assert.ok(result.results.length >= 5);
  assert.ok(result.results.some(item => item.type === "Investigation"));
  assert.ok(result.results.some(item => item.type === "Source"));
  assert.ok(result.results.some(item => item.type === "Almanac"));
  assert.ok(result.results.some(item => item.type === "Manuscript"));
  assert.ok(!api.searchRecords(records, "do-not-index-this-secret").results.length);
});

test("local knowledge search labels quarantined sources and uses bounded, literal search", () => {
  const context = { window: {} };
  vm.runInNewContext(knowledgeSource, context);
  const api = context.window.LumenKnowledgeSearch;
  const records = [{
    id: "SOURCE_unreviewed",
    kind: "investigation_source",
    data: { id: "SOURCE_unreviewed", name: "unreviewed.txt", text: "alpha <img src=x onerror=alert(1)> beta" }
  }];
  const result = api.searchRecords(records, "alpha");
  assert.equal(result.results[0].status, "QUARANTINED · NOT AVAILABLE TO MODEL CONTEXT");
  assert.ok(result.results[0].excerpt.includes("<img"));
  assert.ok(result.results[0].excerpt.length <= 240);
});

test("Research Desk exposes safe investigation switching for local search results", () => {
  assert.ok(workspace.includes("window.LumenResearchDesk = Object.freeze"));
  assert.ok(workspace.includes("openInvestigation: switchInvestigationSafely"));
  assert.ok(workspace.includes("id=\"lumen-search-archive\""));
  assert.ok(indexHtml.includes('<script src="./knowledge_search.js?v=1"></script>'));
  assert.ok(knowledgeSource.includes("resultExcerpt.textContent"));
});


test("Lumen exposes five destination launchers without replacing its observatory panels", () => {
  for (const destination of ["observatory", "knowledge", "research", "workbench", "governance"]) {
    assert.ok(indexHtml.includes('data-lumen-destination="' + destination + '"'));
  }
  assert.ok(indexHtml.includes('<main>'));
  assert.ok(indexHtml.includes('id="avatar-stage"'));
  assert.ok(indexHtml.includes('id="workstation-toolbox"'));
  assert.ok(indexHtml.includes('id="lumen-destination-nav"'));
  assert.ok(indexHtml.includes('<script src="./navigation.js?v=1"></script>'));
});

test("destination navigation routes to existing capabilities and preserves their safeguards", () => {
  assert.ok(navigationSource.includes("searchButton.click()"));
  assert.ok(navigationSource.includes("lumen-research-desk"));
  assert.ok(navigationSource.includes("root.toggleAllTools"));
  assert.ok(navigationSource.includes("root.LumenProvenanceHub"));
  assert.ok(navigationSource.includes("aria-current"));
});


test("Lumen Hoshi writes use an ephemeral bearer token for the GitHub Pages origin", () => {
  assert.ok(app.includes("function getHoshiApiHeaders()"));
  assert.ok(app.includes("window.location?.origin !== 'https://thefourceprinciples.github.io'"));
  assert.ok(app.includes("window.LumenSecrets.get('HOSHI_API_TOKEN')"));
  assert.ok(app.includes("window.LumenSecrets.set('HOSHI_API_TOKEN', token)"));
  assert.ok(app.includes("headers.Authorization = 'Bearer ' + token"));
  assert.ok(app.includes("headers: hoshiHeaders"));
  assert.ok(app.includes("window.LumenSecrets.remove('HOSHI_API_TOKEN')"));
  assert.ok(!app.includes("localStorage.setItem('HOSHI_API_TOKEN'"));
});
