import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const SHA256_RE = /^[0-9a-f]{64}$/;
const REQUIRED_CHARTER_REFS = [
  "Article IX",
  "Article IX Section 9.5",
  "Article IX Section 9.8",
];
const HASH_ONLY_METHODS = new Set(["hash_only", "signature_only"]);
const NON_INDEPENDENT_METHODS = new Set([
  "hash_only",
  "signature_only",
  "internal_consistency_check",
  "not_verified",
]);
const SIMULATED_CLAIM_TYPES = new Set(["simulated", "modeled"]);
const ALLOWED_SIMULATED_EMPIRICAL_STATUS = new Set([
  "derived",
  "simulated",
  "synthetic",
  "unknown",
]);

function normalizeForHash(obj) {
  if (obj === null || typeof obj === "string" || typeof obj === "boolean") {
    return obj;
  }
  if (typeof obj === "number") {
    if (!Number.isFinite(obj)) {
      throw new Error("Non-finite numeric value cannot be hashed.");
    }
    return Math.round(obj * 1e6) / 1e6;
  }
  if (Array.isArray(obj)) {
    return obj.map(normalizeForHash);
  }
  if (typeof obj === "object") {
    const out = {};
    for (const key of Object.keys(obj).sort()) {
      out[key] = normalizeForHash(obj[key]);
    }
    return out;
  }
  throw new TypeError(`Unsupported canonical hash type: ${typeof obj}`);
}

function canonicalSha256(payload) {
  const normalized = normalizeForHash(payload);

  const pythonFloatPaths = new Set([
    "coherence_inputs.C_K",
    "coherence_inputs.C_T",
    "coherence_inputs.ctr_density",
    "coherence_inputs.tau_threshold",
    "derived_verification.group_lock_r",
    "derived_verification.C_ctr",
    "derived_verification.C_total",
    "derived_verification.E_total",
  ]);

  function comparePythonKeys(a, b) {
    const aa = Array.from(a, (ch) => ch.codePointAt(0));
    const bb = Array.from(b, (ch) => ch.codePointAt(0));
    for (let i = 0; i < Math.min(aa.length, bb.length); i++) {
      if (aa[i] !== bb[i]) return aa[i] - bb[i];
    }
    return aa.length - bb.length;
  }

  function stringifyPython(value, currentPath = "") {
    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      pythonFloatPaths.has(currentPath)
    ) {
      return Object.is(value, -0) ? "-0.0" : `${value}.0`;
    }
    if (Array.isArray(value)) {
      return `[${value
        .map((item, index) => stringifyPython(item, `${currentPath}[${index}]`))
        .join(",")}]`;
    }
    if (value !== null && typeof value === "object") {
      return `{${Object.keys(value)
        .sort(comparePythonKeys)
        .map(
          (key) =>
            `${JSON.stringify(key)}:${stringifyPython(
              value[key],
              currentPath ? `${currentPath}.${key}` : key
            )}`
        )
        .join(",")}}`;
    }
    return JSON.stringify(value);
  }

  const raw = stringifyPython(normalized);
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function verifyPhysicalConstraint(record) {
  const codes = [];
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return ["-ᛉ", "OBS-NUMERIC"];
  }
  if (record.schema_version !== "PHYSICAL_CONSTRAINT_V1") {
    codes.push("-ᛉ", "OBS-NUMERIC");
  }
  const { value, uncertainty, minimum, maximum, within_bounds } = record;
  if (!isFiniteNumber(value) || !isFiniteNumber(uncertainty) || uncertainty < 0) {
    return ["-ᛉ", "OBS-NUMERIC"];
  }
  if (minimum !== null && !isFiniteNumber(minimum)) {
    return ["-ᛉ", "OBS-NUMERIC"];
  }
  if (maximum !== null && !isFiniteNumber(maximum)) {
    return ["-ᛉ", "OBS-NUMERIC"];
  }
  if (minimum !== null && maximum !== null && minimum > maximum) {
    codes.push("-ᛉ", "OBS-NUMERIC");
  }
  let expectedWithin = true;
  if (minimum !== null && value < minimum) expectedWithin = false;
  if (maximum !== null && value > maximum) expectedWithin = false;

  if (!expectedWithin || within_bounds !== true) {
    codes.push("-ᛉ", "OBS-NUMERIC");
  }
  return [...new Set(codes)];
}
function verifyClaimLedger(payload) {
  const codes = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return ["CLAIM-LEDGER-INVALID"];
  }

  const chem = payload.chemical_identity;
  if (chem && typeof chem === "object") {
    if (
      chem.identity_resolution === "ambiguous" ||
      chem.identity_resolution === "unresolved" ||
      !chem.canonical_identifier
    ) {
      codes.push("CLAIM-IDENTITY-AMBIGUOUS");
    }
  }

  const reg = payload.regulatory_status;
  if (reg && typeof reg === "object") {
    if (
      reg.approval_status !== "verified" ||
      reg.independent_regulatory_confirmation !== true
    ) {
      codes.push("CLAIM-STATUS-NOT-ESTABLISHED");
    }
  }

  if (codes.length > 0) {
    return [...new Set(codes)];
  }

  if (payload.schema_version !== "CLAIM_LEDGER_V1") {
    codes.push("CLAIM-LEDGER-SCHEMA-MISMATCH");
  }
  if (payload.self_certification_prohibited !== true) {
    codes.push("CLAIM-SELF-CERTIFICATION");
  }

  const policy = payload.epistemic_policy;
  if (!policy || typeof policy !== "object") {
    codes.push("CLAIM-POLICY-MISSING");
  } else {
    const refs = new Set(policy.charter_reference || []);
    for (const reqRef of REQUIRED_CHARTER_REFS) {
      if (!refs.has(reqRef)) {
        codes.push("CLAIM-CHARTER-REF-MISSING");
      }
    }
    for (const flag of [
      "evidence_and_interpretation_separated",
      "hash_only_non_promotion",
      "independent_verification_required",
      "synthetic_evidence_must_be_labeled",
    ]) {
      if (policy[flag] !== true) {
        codes.push("CLAIM-POLICY-INVARIANT-VIOLATION");
      }
    }
  }

  const claims = payload.claims;
  if (!Array.isArray(claims) || claims.length === 0) {
    codes.push("CLAIM-LIST-EMPTY");
    return [...new Set(codes)];
  }

  for (const claim of claims) {
    if (!claim || typeof claim !== "object") {
      codes.push("CLAIM-ENTRY-INVALID");
      continue;
    }
    const {
      origin_system: origin,
      verifier_system: verifier,
      evidence_status: status,
      claim_type: claimType,
      verification,
      anti_promotion: anti,
    } = claim;

    if (!verification || typeof verification !== "object") {
      codes.push("CLAIM-VERIFICATION-MISSING");
      continue;
    }
    if (verifier !== verification.verifier_system) {
      codes.push("CLAIM-VERIFIER-MISMATCH");
    }

    const { method, independent } = verification;
    if (status === "independently_validated") {
      if (origin === verifier) {
        codes.push("CLAIM-SELF-CERTIFICATION");
      }
      if (independent !== true || NON_INDEPENDENT_METHODS.has(method)) {
        codes.push("CLAIM-INVALID-PROMOTION");
      }
    }

    if (HASH_ONLY_METHODS.has(method)) {
      if (status === "independently_validated" || independent !== false) {
        codes.push("CLAIM-HASH-ONLY-PROMOTION");
      }
      if (!anti || typeof anti !== "object" || !anti.promotion_block_reason) {
        codes.push("CLAIM-PROMOTION-REASON-MISSING");
      }
    }

    if (!anti || typeof anti !== "object") {
      codes.push("CLAIM-ANTI-PROMOTION-MISSING");
    } else {
      for (const reqFlag of [
        "hash_is_not_empirical_proof",
        "internal_consistency_is_not_independent_validation",
        "synthetic_output_not_primary_evidence",
        "observation_does_not_establish_causation",
        "technical_verification_does_not_establish_legitimacy",
      ]) {
        if (anti[reqFlag] !== true) {
          codes.push("CLAIM-ANTI-PROMOTION-VIOLATION");
        }
      }
    }

    if (SIMULATED_CLAIM_TYPES.has(claimType) && Array.isArray(claim.evidence)) {
      for (const ev of claim.evidence) {
        if (
          ev &&
          typeof ev === "object" &&
          !ALLOWED_SIMULATED_EMPIRICAL_STATUS.has(ev.empirical_status)
        ) {
          codes.push("CLAIM-SYNTHETIC-MISLABELED");
        }
      }
    }
  }

  return [...new Set(codes)];
}

function verifyDeltaStateV2(payload, canonicalPreimage = null) {
  const codes = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return ["-ᛉ", "OBS-NUMERIC"];
  }
  if ("numeric_fault" in payload || payload.fault_marker === "-ᛉ") {
    return ["-ᛉ", "OBS-NUMERIC"];
  }

  for (const key of [
    "delta_id",
    "doc_id",
    "inputs",
    "outputs",
    "coherence",
    "physical_constraints",
    "violations",
    "passed",
    "upstream_hashes",
    "state_hash",
  ]) {
    if (!(key in payload)) {
      codes.push("DELTA-SCHEMA-MISSING-FIELD");
    }
  }

  const coh = payload.coherence;
  if (!coh || typeof coh !== "object") {
    codes.push("-ᛉ", "OBS-NUMERIC");
  } else {
    for (const k of ["C_K", "C_T", "C_phi", "C_ctr", "C_total", "E_distortion"]) {
      if (!isFiniteNumber(coh[k])) {
        codes.push("-ᛉ", "OBS-NUMERIC");
      }
    }
  }

  if (Array.isArray(payload.physical_constraints)) {
    for (const item of payload.physical_constraints) {
      codes.push(...verifyPhysicalConstraint(item));
    }
  }

  if (typeof payload.state_hash !== "string" || !SHA256_RE.test(payload.state_hash)) {
    codes.push("DELTA-HASH-FORMAT-INVALID");
  }

  if (canonicalPreimage !== null && typeof canonicalPreimage === "object") {
    if (canonicalPreimage.schema_version !== "FOURCE_DELTA_STATE_V2") {
      codes.push("DELTA-PREIMAGE-SCHEMA-MISMATCH");
    }
    try {
      const recomputed = canonicalSha256(canonicalPreimage);
      if (recomputed !== payload.state_hash) {
        codes.push("DELTA-HASH-MISMATCH");
      }
   
      if (
        JSON.stringify(payload.inputs) !== JSON.stringify(canonicalPreimage.inputs) ||
        JSON.stringify(payload.outputs) !== JSON.stringify(canonicalPreimage.outputs) ||
        payload.delta_id !== canonicalPreimage.delta_id ||
        payload.doc_id !== canonicalPreimage.doc_id
      ) {
        codes.push("DELTA-HASH-MISMATCH");
      }

    } catch {
      codes.push("-ᛉ", "OBS-NUMERIC");
    }
  }

  return [...new Set(codes)];
}

function verifyConformanceVector(vector) {
  const domain = String(vector.domain || "");
  const payload = vector.payload || {};
  const preimage = vector.canonical_preimage ?? null;
  let codes = [];

  if (domain === "claim_ledger") {
    codes = verifyClaimLedger(payload);
  } else if (domain === "numeric_and_physical_constraints") {
    codes =
      "constraint_id" in payload
        ? verifyPhysicalConstraint(payload)
        : verifyDeltaStateV2(payload, preimage);
  } else if (domain === "peer_packet_provenance") {
    if (
      payload.replay_detected === true ||
      (Number.isInteger(payload.sequence_number) &&
        Number.isInteger(payload.received_sequence_number) &&
        payload.sequence_number <= payload.received_sequence_number)
    ) {
      codes.push("PEER-STALE-REPLAY");
    }
  } else if (domain === "peer_command_quarantine") {
    if (
      payload.sender_state === "quarantined" ||
      payload.explicit_release_authorization !== true
    ) {
      codes.push("CUC-SENDER-QUARANTINED");
    }
  } else if (domain === "cad_material_validation") {
    if (payload.material_registry_lookup !== "found" || !payload.material_revision) {
      codes.push("CAD-UNKNOWN-MATERIAL");
    }
  } else if (domain === "cad_assembly_completeness") {
    const req = payload.required_part_ids || [];
    const prov = payload.provided_part_ids || [];
    const missing = payload.missing_part_ids || [];
    if (
      missing.length > 0 ||
      new Set(prov).size !== new Set(req).size ||
      payload.revision_validation !== "complete"
    ) {
      codes.push("CAD-ASSEMBLY-MISSING-PART");
    }
  } else if (domain === "fource_delta_state") {
    codes = verifyDeltaStateV2(payload, preimage);
  } else {
    codes = ["LAYER-B-UNKNOWN-DOMAIN"];
  }

  return {
    id: vector.id,
    valid: codes.length === 0,
    obstruction_codes: codes,
  };
}


test("Layer B and Layer C governance contracts are registered and parse cleanly", () => {
  const claimSchema = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, "schemas", "claim_ledger.v1.schema.json"),
      "utf8"
    )
  );

  const deltaSchema = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, "schemas", "fource_delta_state.v2.schema.json"),
      "utf8"
    )
  );

  const mandateSchema = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, "schemas", "research_mandate.v1.schema.json"),
      "utf8"
    )
  );

  const gov = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, ".well-known", "governance.json"),
      "utf8"
    )
  );

  const card = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, ".well-known", "agent-card.json"),
      "utf8"
    )
  );

  // Layer B schema identity and parsing.
  assert.equal(claimSchema.title, "CLAIM_LEDGER_V1");
  assert.equal(deltaSchema.title, "FOURCE_DELTA_STATE_V2");
  assert.equal(
    JSON.stringify(deltaSchema).includes("$data"),
    false,
    "Delta schema must not rely on non-standard $data validation."
  );

  // Layer C Research Mandate schema identity and dialect.
  assert.equal(mandateSchema.title, "RESEARCH_MANDATE_V1");
  assert.equal(
    mandateSchema.$schema,
    "https://json-schema.org/draft/2020-12/schema",
    "Research Mandate schema must declare Draft 2020-12."
  );

  // Public governance and agent-card versions.
  assert.equal(gov.schema_version, "1.3.0");
  assert.equal(card.schema_version, "1.0.0");

  // Explicit Layer C registration.
  assert.ok(
    gov.layer_c_contracts &&
      typeof gov.layer_c_contracts === "object",
    "Governance document must expose layer_c_contracts."
  );

  assert.equal(
    gov.layer_c_contracts.research_mandate,
    "schemas/research_mandate.v1.schema.json",
    "Research Mandate schema must be registered in Layer C governance."
  );

  assert.equal(
    gov.layer_c_contracts.self_certification_prohibited,
    true,
    "Layer C governance must prohibit self-certification."
  );

  // Confirm the mandate schema retains the required C1 invariants.
  assert.equal(
    mandateSchema.properties.schema_version.const,
    "RESEARCH_MANDATE_V1"
  );

  assert.equal(
    mandateSchema.properties.epistemic_boundary.properties
      .self_certification_prohibited.const,
    true
  );

  assert.equal(
    mandateSchema.properties.epistemic_boundary.properties
      .maximum_claim_status.const,
    "provisionally_supported"
  );

  assert.equal(
    mandateSchema.properties.epistemic_boundary.properties
      .claim_ledger_schema.const,
    "CLAIM_LEDGER_V1"
  );

  assert.equal(
    mandateSchema.properties.human_controls.properties
      .human_authorization_required.const,
    true
  );

  assert.equal(
    mandateSchema.properties.human_controls.properties
      .immediate_halt_required.const,
    true
  );

  assert.equal(
    mandateSchema.properties.human_controls.properties
      .human_release_required.const,
    true
  );

  // Required Charter Article IX references must remain represented.
  const charterReferences =
    mandateSchema.properties.charter_alignment.properties
      .charter_reference.items.enum;

  for (const requiredReference of REQUIRED_CHARTER_REFS) {
    assert.ok(
      charterReferences.includes(requiredReference),
      `Research Mandate schema is missing ${requiredReference}.`
    );
  }
});

test("Layer B cross-repository conformance suite (LB-001..LB-010)", () => {
  const fixturePath = path.join(
    REPO_ROOT,
    "tests",
    "fixtures",
    "layer_b_conformance_fixtures.json"
  );
  const suite = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  assert.equal(suite.vectors.length, suite.suite_expectations.vector_count);

  let validCount = 0;
  let invalidCount = 0;

  for (const vector of suite.vectors) {
    const res = verifyConformanceVector(vector);
    assert.equal(
      res.valid,
      vector.expected_valid,
      `Vector ${vector.id} (${vector.name}) validity mismatch: got ${res.valid}, expected ${vector.expected_valid} (codes=${JSON.stringify(res.obstruction_codes)})`
    );
    assert.deepEqual(
      res.obstruction_codes,
      vector.expected_obstruction_codes,
      `Vector ${vector.id} (${vector.name}) obstruction codes mismatch`
    );
    if (res.valid) validCount++;
    else invalidCount++;
  }

  assert.equal(validCount, suite.suite_expectations.expected_valid_count);
  assert.equal(invalidCount, suite.suite_expectations.expected_invalid_count);
});

test("Layer B delta state SHA-256 tamper detection", () => {
  const fixturePath = path.join(
    REPO_ROOT,
    "tests",
    "fixtures",
    "layer_b_conformance_fixtures.json"
  );
  const suite = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  const lb010 = suite.vectors.find((v) => v.id === "LB-010");
  const tampered = { ...lb010.payload, outputs: { result: "tampered" } };
  const codes = verifyDeltaStateV2(tampered, lb010.canonical_preimage);
  assert.ok(codes.includes("DELTA-HASH-MISMATCH"));
});
