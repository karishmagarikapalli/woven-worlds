import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTextiles, toggleComparison, validateContent } from '../core.js';

const fixtures = [
  { id: 'one', name: 'Ándes cloth', region: 'South America', place: 'Perú', family: 'animal', subtitle: 'A wool story', structure: 'Woven',
    summary: 'Highland making', history: { text: 'Spinning and weaving' }, environment: { adaptation: 'Local fleece' }, uses: [{ label: 'Layers', reason: 'Consider weight and finish' }] },
  { id: 'two', name: 'Indigo cloth', region: 'East Asia', place: 'Japan', family: 'plant', subtitle: 'Patterned yarn', structure: 'Cotton weave',
    summary: 'Resist dye', history: { text: 'Pattern before weaving' }, environment: { adaptation: 'Cotton yarn' }, uses: [{ label: 'Shirt', reason: 'Consider cloth density' }] },
  { id: 'three', name: 'Plain cloth', region: 'East Asia', place: 'Japan', family: 'animal', subtitle: 'Simple weave', structure: 'Wool weave',
    summary: 'Plain weave', history: { text: 'Hand making' }, environment: { adaptation: 'Spun fleece' }, uses: [{ label: 'Coat', reason: 'Consider drape' }] },
].map((textile, index) => ({
  ...textile,
  evolution: { text: 'Contemporary making' }, fact: { text: 'A living tradition' },
  identification: { text: 'Inspect the construction' },
  recognition: { text: index === 1 ? 'A heritage designation' : 'Museum documentation' },
  process: [{ title: 'Prepare yarn', text: 'Spin and weave' }],
  timeline: [{ label: 'Today', text: 'Changing practice' }],
  environment: { ...textile.environment, tradeoff: 'Processing varies' },
}));

test('discovery composes accent-insensitive search terms with both filters without mutating content', () => {
  assert.deepEqual(filterTextiles(fixtures, { query: '  ANDES peru  ', family: 'animal' }).map(item => item.id), ['one']);
  assert.deepEqual(filterTextiles(fixtures, { query: 'weav', region: 'East Asia', family: 'plant' }).map(item => item.id), ['two']);
  assert.deepEqual(filterTextiles(fixtures, { query: 'nothing matches', family: 'animal' }), []);
  assert.deepEqual(filterTextiles(fixtures, { query: 'heritage designation' }).map(item => item.id), ['two']);
  assert.equal(fixtures.length, 3);
});

test('comparison refuses a third choice, permits removal and rejects stale or invalid selections', () => {
  const available = ['one', 'two', 'three'];
  const first = toggleComparison([], 'one', available);
  const second = toggleComparison(first.ids, 'two', available);
  const rejected = toggleComparison(second.ids, 'three', available);
  assert.deepEqual(rejected.ids, ['one', 'two']);
  assert.match(rejected.message, /Remove one/);
  assert.deepEqual(toggleComparison(rejected.ids, 'one', available).ids, ['two']);
  assert.deepEqual(second.ids, ['one', 'two']);
  assert.throws(() => toggleComparison([], 'missing', available), RangeError);
  assert.throws(() => toggleComparison(['one', 'one'], 'two', available), RangeError);
});

test('content validation surfaces unsafe links, missing evidence and unlabelled recommendations', () => {
  const source = { id: 'test-source', title: 'Source', organization: 'Museum', note: 'Context', kind: 'museum', checked: '2026-11-30', url: 'https://museum.example/textile' };
  const cited = text => ({ text, sourceIds: ['test-source'] });
  const profile = {
    ...fixtures[0], coordinates: { x: 10, y: 20 }, colors: ['#abcdef', '#123456'],
    sourceIds: ['test-source'], history: cited('History'), fact: cited('Fact'), evolution: cited('Evolution'),
    recognition: cited('Recognition'), identification: cited('Construction clues, not authentication'),
    environment: { adaptation: 'Context', tradeoff: 'Limit', sourceIds: ['test-source'] },
    process: Array.from({ length: 4 }, () => ({ ...cited('Stage'), title: 'Making' })),
    timeline: Array.from({ length: 3 }, () => ({ ...cited('Event'), label: 'Period' })),
    uses: Array.from({ length: 2 }, () => ({ label: 'Possible use', reason: 'Editorial suggestion: inspect actual cloth.', sourceIds: ['test-source'] })),
  };
  assert.deepEqual(validateContent([profile], [source]), []);
  const broken = structuredClone(profile);
  broken.history.sourceIds = ['missing'];
  broken.uses[0].reason = 'A universal performance guarantee';
  broken.coordinates.x = -1;
  const errors = validateContent([broken], [{ ...source, url: 'javascript:alert(1)' }]);
  for (const phrase of ['credential-free HTTPS', 'unknown source missing', 'editorial suggestions', 'invalid coordinates']) {
    assert.ok(errors.some(error => error.includes(phrase)), phrase);
  }
});
