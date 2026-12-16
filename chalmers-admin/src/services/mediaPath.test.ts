import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mediaPath } from './mediaPath.ts';

test('mediaPath: own bucket files only', () => {
  assert.equal(mediaPath('https://x.supabase.co/storage/v1/object/public/media/logos/a%20b.png'), 'logos/a b.png');
  assert.equal(mediaPath('https://x.supabase.co/storage/v1/object/public/media/covers/c.jpg?t=1'), 'covers/c.jpg');
  assert.equal(mediaPath('https://example.com/logo.png'), null);
  assert.equal(mediaPath(undefined), null);
});
