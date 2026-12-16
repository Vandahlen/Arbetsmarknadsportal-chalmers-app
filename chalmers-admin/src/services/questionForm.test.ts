import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftFrom, toRow } from './questionForm.ts';

test('toRow: choice options per line, English optional but same count', () => {
  const d = { ...draftFrom(null, 6), question_type: 'single_choice' as const, question_text: ' Hur? ', options: 'Ja\n\n Nej ' };
  assert.deepEqual(toRow(d), {
    row: {
      order_index: 6, question_type: 'single_choice', question_text: 'Hur?', question_text_en: null,
      helper_text: null, helper_text_en: null, options: ['Ja', 'Nej'], options_en: null, scale_min: null, scale_max: null,
    },
  });
  assert.ok('error' in toRow({ ...d, options_en: 'Yes' }));
  assert.ok('error' in toRow({ ...d, options: 'Ja' }));
  assert.ok('error' in toRow({ ...d, options: 'Ja\nJa' }));
});

test('toRow: scale bounds and required Swedish text', () => {
  const d = { ...draftFrom(null, 1), question_text: 'Hur mår du?' };
  const ok = toRow(d);
  assert.ok('row' in ok && ok.row.scale_min === 1 && ok.row.scale_max === 5 && ok.row.options === null);
  assert.ok('error' in toRow({ ...d, scale_min: '5', scale_max: '5' }));
  assert.ok('error' in toRow({ ...d, question_text: '  ' }));
  assert.ok('error' in toRow({ ...d, order_index: 'x' }));
});

test('draftFrom round-trips an existing question', () => {
  const q = {
    id: 'q', order_index: 3, question_text: 'Timmar?', question_type: 'single_choice' as const,
    options: ['0–5', 'Mer'], options_en: ['0–5', 'More'], scale_min: null, scale_max: null, is_active: true,
  };
  const r = toRow(draftFrom(q, 9));
  assert.ok('row' in r && r.row.order_index === 3);
  assert.deepEqual('row' in r && r.row.options_en, ['0–5', 'More']);
});
