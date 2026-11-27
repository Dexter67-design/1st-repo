import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlySeries, filterAndPaginate, getDisplayName, makeNiceTicks, REPORT_STATUS_COUNT_KEYS, REPORT_STATUS_VALUES } from './constants.js';

const fixedNow = new Date(2026, 10, 20);

test('monthly series represents no-data explicitly', () => {
  assert.deepEqual(buildMonthlySeries([], fixedNow), []);
});

test('monthly series zero-fills a single month across the trailing year', () => {
  const result = buildMonthlySeries([{ month: '2026-11', total_submitted: 1, resolved: 0 }], fixedNow);
  assert.equal(result.length, 12);
  assert.equal(result.filter((month) => month.total_submitted > 0).length, 1);
  assert.equal(result.at(-1).total_submitted, 1);
  assert.equal(result.at(-2).total_submitted, 0);
});

test('monthly series aggregates normal returned month rows and labels years', () => {
  const result = buildMonthlySeries([
    { month: '2026-09', total_submitted: '4', resolved: '2', unresolved: '2' },
    { month: '2026-11', total_submitted: 6, resolved: 5, unresolved: 1 }
  ], fixedNow);
  assert.equal(result.find((month) => month.monthKey === '2026-09').total_submitted, 4);
  assert.match(result.at(-1).month, /26/);
});

test('monthly series keeps large counts numeric without truncation', () => {
  const result = buildMonthlySeries([{ month: '2026-11', total_submitted: '1250000', resolved: '1000000' }], fixedNow);
  assert.equal(result.at(-1).total_submitted, 1250000);
});

test('client-side table filtering and pagination handle empty, singleton, ordinary, and large lists', () => {
  assert.equal(filterAndPaginate([], '', ['name']).filteredCount, 0);
  assert.deepEqual(filterAndPaginate([{ name: 'One' }], '', ['name']).rows.map((x) => x.name), ['One']);
  const ordinary = filterAndPaginate([{ name: 'Room 1' }, { name: 'Room 2' }, { name: 'Hall' }], 'room', ['name'], 2, 1);
  assert.deepEqual(ordinary.rows.map((x) => x.name), ['Room 2']);
  const large = Array.from({ length: 10025 }, (_, id) => ({ id, name: `User ${id}` }));
  const last = filterAndPaginate(large, '', ['name'], 1003, 10);
  assert.equal(last.rows.length, 5);
  assert.equal(last.filteredCount, 10025);
});

test('nice ticks cover sparse, ordinary, and large values without awkward maxima', () => {
  assert.deepEqual(makeNiceTicks(0), [0, 1]);
  assert.deepEqual(makeNiceTicks(1), [0, 0.5, 1]);
  assert.deepEqual(makeNiceTicks(15), [0, 5, 10, 15]);
  assert.equal(makeNiceTicks(1250000).at(-1), 1500000);
});

test('placeholder display names are omitted from the greeting', () => {
  assert.equal(getDisplayName('System'), '');
  assert.equal(getDisplayName('  '), '');
  assert.equal(getDisplayName('Jamie Lee'), 'Jamie');
});


test('report status labels and API count keys stay canonical', () => {
  assert.deepEqual(REPORT_STATUS_VALUES, ['Reported', 'Ongoing', 'Resolved']);
  assert.deepEqual(REPORT_STATUS_COUNT_KEYS, { Reported: 'reported_count', Ongoing: 'ongoing_count', Resolved: 'resolved_count' });
});
