import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../garden_scene.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL, Date, console };
vm.runInNewContext(source, sandbox);
const adapter = sandbox.window.LumenGardenScene;

function snapshot(entries) {
  return { updated_at: '2026-12-30T20:00:00Z', entries };
}

test('Hoshi adapter preserves source status and maps records to the documented Plots', () => {
  const scene = adapter.buildScene(snapshot([
    {
      id: 'ALM-1001',
      source: 'hoshi-autonomous',
      topic: 'Research specimen',
      status: 'VERIFIED',
      timestamp: '2026-12-29T10:00:00Z',
      sha256: 'a'.repeat(64),
      synthesis: 'A derived research synthesis.',
      witnesses: [{ catalog: 'OpenAlex-T1', title: 'Witness record', url: 'https://example.org/witness' }]
    },
    {
      id: 'ALM-1002',
      source: 'civic-sweep',
      topic: 'Civic specimen',
      status: 'QUARANTINED',
      synthesis: 'A quarantined synthesis.',
      witnesses: []
    },
    {
      id: 'ALM-1003',
      topic: 'Missing source defaults through Hoshi mapping',
      status: 'VERIFIED',
      synthesis: 'A record without a source field.',
      witnesses: []
    }
  ]), '2026-12-30T21:00:00Z');

  assert.equal(scene.domain, 'lki_garden');
  assert.equal(scene.reality_status, 'institutional_representation');
  assert.equal(scene.domain_data.source_record_count, 3);

  const records = scene.entities.filter(item => item.entity_type === 'research_artifact');
  const research = records.find(item => item.domain_data.source_record_id === 'ALM-1001');
  const civic = records.find(item => item.domain_data.source_record_id === 'ALM-1002');
  const missing = records.find(item => item.domain_data.source_record_id === 'ALM-1003');

  assert.equal(research.domain_data.plot_id, 'ZONE-200');
  assert.equal(research.domain_data.source_status, 'VERIFIED');
  assert.equal(research.domain_data.garden_stage_projection, 'rooted');
  assert.equal(research.epistemic_status, 'institutional_record');
  assert.equal(research.uncertainty.level, 'not_assessed');
  assert.equal(research.domain_data.witnesses[0].catalog, 'OpenAlex-T1');

  assert.equal(civic.domain_data.plot_id, 'ZONE-300');
  assert.equal(civic.domain_data.source_status, 'QUARANTINED');
  assert.equal(civic.domain_data.garden_stage_projection, 'quarantined');

  assert.equal(missing.domain_data.source_field_missing, true);
  assert.equal(missing.domain_data.source, 'hoshi-autonomous');
  assert.equal(adapter.validateScene(scene), true);
});

test('Hoshi adapter rejects duplicate IDs and malformed witness collections', () => {
  const duplicate = snapshot([
    { id: 'ALM-1', topic: 'One', status: 'VERIFIED', synthesis: '', witnesses: [] },
    { id: 'ALM-1', topic: 'Two', status: 'VERIFIED', synthesis: '', witnesses: [] }
  ]);
  assert.throws(() => adapter.buildScene(duplicate), /duplicate Hoshi Almanac record identity/);

  const malformed = snapshot([
    { id: 'ALM-2', topic: 'Bad witness', status: 'VERIFIED', synthesis: '', witnesses: [null] }
  ]);
  assert.throws(() => adapter.buildScene(malformed), /Invalid witness list/);
});

test('every projected entity and relationship resolves to source provenance', () => {
  const scene = adapter.buildScene(snapshot([
    { id: 'ALM-9', topic: 'Provenance test', status: 'VERIFIED', synthesis: '', witnesses: [] }
  ]));
  const artifacts = new Set(scene.provenance.map(item => item.artifact_id));
  for (const entity of scene.entities) {
    assert.ok(entity.provenance_refs.length > 0);
    for (const ref of entity.provenance_refs) assert.ok(artifacts.has(ref));
  }
  for (const relation of scene.relations) {
    assert.ok(scene.entities.some(item => item.entity_id === relation.from_entity));
    assert.ok(scene.entities.some(item => item.entity_id === relation.to_entity));
    for (const ref of relation.provenance_refs) assert.ok(artifacts.has(ref));
  }
  assert.ok(scene.limitations.some(item => item.includes('Mycelial graph edges')));
});
