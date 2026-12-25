import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const workspace = fs.readFileSync(path.join(root, "workspace.js"), "utf8");
const addon = fs.readFileSync(path.join(root, "lumen_addons.js"), "utf8");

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
  assert.match(workspace, /const saved = await saveCheckpoint\('Checkpoint before switching investigations'[\s\S]*?if \(!saved\)[\s\S]*?return;[\s\S]*?await loadInvestigation\(targetId\)/);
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

test("CAD blueprint SVG escapes untrusted text fields before markup insertion", () => {
  const start = addon.indexOf("window.renderParametricCadBlueprint");
  const end = addon.indexOf("const titleEl = document.getElementById('dossier-title')", start);
  const blueprint = addon.slice(start, end);
  assert.ok(blueprint.includes("const escapeXmlText = value =>"));
  for (const field of ["viewTitle", "partId", "shapeType.toUpperCase()", "row3Value", "row4Value", "jobId", "partName", "matName", "hashStr"]) {
    assert.ok(blueprint.includes("escapeXmlText(" + field));
  }
  assert.ok(blueprint.includes("ENGINEERING SCREENING CALLOUTS · NOT A CERTIFICATION"));
});
