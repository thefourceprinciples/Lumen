import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../garden_scene.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL, Date, console };
vm.runInNewContext(source, sandbox);
const adapter = sandbox.window.LumenGardenScene;

function bridge(overrides = {}) {
  return {
    contract: 'HOSHI_GARDEN_SCENE_BRIDGE_V1',
    authority: 'visualization_only',
    source: {
      system: 'hoshi-engine',
      mode: 'backend_live',
      record_scope: 'sqlite_garden_records',
      generated_at: '2026-12-31T00:00:00Z'
    },
    records: [
      {
        source_ref: { system: 'hoshi-engine', local_id: 'FR-001' },
        label: 'Coastal research',
        plot: 'ALMANAC::ZONE-200::RESEARCH::FR-001',
        lifecycle_stage: 'tree',
        invariant: 'Source-owned invariant.'
      },
      {
        source_ref: { system: 'hoshi-engine', local_id: 'FR-002' },
        label: 'Civic governance',
        plot: 'ALMANAC::ZONE-300::CIVIC::FR-002',
        lifecycle_stage: 'rooted',
        invariant: 'Second source-owned invariant.'
      }
    ],
    relationships: {
      availability: 'available',
      items: [{
        relationship_id: 'REL-001',
        source_local_id: 'FR-001',
        target_local_id: 'FR-002',
        relation_type: 'shared_witness',
        description: 'Both records reference a declared source.',
        review_state: 'unreviewed',
        evidence_refs: ['SRC-001'],
        provenance: { method: 'manual source comparison' }
      }]
    },
    limitations: ['Test fixture only.'],
    ...overrides
  };
}

test('Hoshi bridge adapter produces LKI_SCENE_V1 without promoting source records or relationships', () => {
  const scene = adapter.toLkiScene(bridge());
  assert.equal(scene.schema_version, 'LKI_SCENE_V1');
  assert.equal(scene.domain, 'lki_garden');
  assert.equal(scene.reality_status, 'institutional_representation');
  assert.equal(scene.domain_data.source_mode, 'backend_live');

  const records = scene.entities.filter(entity => entity.entity_type === 'research_artifact');
  const relationship = scene.entities.find(entity => entity.entity_type === 'relationship_anchor');
  assert.equal(records.length, 2);
  assert.ok(records.every(entity => entity.epistemic_status === 'institutional_record'));
  assert.ok(records.every(entity => entity.domain_data.source_system === 'hoshi-engine'));
  assert.ok(records.every(entity => !Object.hasOwn(entity.domain_data, 'lki_record_id')));

  assert.equal(relationship.domain_data.review_state, 'unreviewed');
  assert.equal(relationship.domain_data.source_relation_type, 'shared_witness');
  assert.equal(relationship.epistemic_status, 'unknown');
  assert.ok(scene.relations.every(edge => edge.epistemic_status === 'unknown' || edge.epistemic_status === 'documented'));
  assert.ok(scene.limitations.some(item => item.includes('not canonical LKI record identities')));
  assert.equal(adapter.validateLkiScene(scene), true);
});

test('Hoshi bridge adapter rejects duplicate records and unresolved relationship endpoints', () => {
  const duplicate = bridge();
  duplicate.records[1].source_ref.local_id = 'FR-001';
  assert.throws(() => adapter.normalize(duplicate), /Duplicate Hoshi Garden source identity/);

  const missingEndpoint = bridge();
  missingEndpoint.relationships.items[0].target_local_id = 'FR-999';
  assert.throws(() => adapter.normalize(missingEndpoint), /unresolved or invalid endpoint/);
});

test('unavailable Mycelium remains unknown rather than becoming an empty authoritative graph', () => {
  const snapshot = bridge({
    relationships: { availability: 'unavailable', items: null }
  });
  const scene = adapter.toLkiScene(snapshot);
  assert.equal(scene.domain_data.relationship_data_available, false);
  assert.equal(scene.entities.some(entity => entity.entity_type === 'relationship_anchor'), false);
  assert.ok(scene.limitations.some(item => item.includes('not evidence that no relationships exist')));
});
