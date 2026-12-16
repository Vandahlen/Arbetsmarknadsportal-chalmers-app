// Run: node --test src/services/listingStatus.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listingState } from './listingStatus.ts';

test('listingState mirrors the app feed filter', () => {
  const now = new Date(2026, 11, 16, 15, 0); // 16 Dec 15:00 local
  assert.equal(listingState({ status: 'draft', applicationDeadline: '2027-01-01' }, now), 'draft');
  assert.equal(listingState({ status: 'published' }, now), 'live');
  assert.equal(listingState({ status: 'published', applicationDeadline: '2026-12-16' }, now), 'live'); // deadline day itself
  assert.equal(listingState({ status: 'published', applicationDeadline: '2026-12-15' }, now), 'expired');
  assert.equal(listingState({ status: 'published', eventEnd: new Date(2026, 11, 16, 14, 0).toISOString() }, now), 'expired');
  assert.equal(listingState({ status: 'published', eventEnd: new Date(2026, 11, 16, 16, 0).toISOString() }, now), 'live');
});
