// Run: node --test src/services/evaluationResults.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastWeeks, summarize, summaryCsv, weekRange, weeklyTrend, type EvalQuestion, type EvalResponse } from './evaluationResults.ts';

const q = (id: string, question_type: EvalQuestion['question_type'], options: string[] | null = null): EvalQuestion => ({
  id, order_index: 0, question_text: id, question_type, options, scale_min: 1, scale_max: 5, is_active: true,
});
const r = (answers: [string, string | number][]): EvalResponse => ({
  program: 'D', study_year: 2, submitted_at: '2026-12-18T12:00:00Z',
  answers: answers.map(([question_id, answer_value]) => ({ question_id, answer_value })),
});

test('summarize: average and distribution, choice counts incl. zero, sorted texts', () => {
  const [scale, choice, text] = summarize(
    [q('s', 'scale'), q('c', 'single_choice', ['a', 'b']), q('t', 'text')],
    [r([['s', 4], ['c', 'a'], ['t', 'Öl']]), r([['s', 2], ['c', 'a'], ['t', ' Allt ']]), r([['s', 3]])],
  );
  assert.equal(scale.kind === 'scale' && scale.average, 3);
  assert.deepEqual(scale.kind === 'scale' && scale.distribution, [[1, 0], [2, 1], [3, 1], [4, 1], [5, 0]]);
  assert.deepEqual(choice.kind === 'single_choice' && choice.counts, [['a', 2], ['b', 0]]);
  assert.deepEqual(text.kind === 'text' && text.texts, ['Allt', 'Öl']);
  assert.equal(text.count, 2);
});

test('weekRange: Monday to Monday, also from a Sunday', () => {
  const { from, to } = weekRange(new Date(2026, 11, 20, 23, 0)); // Sunday 20 Dec
  assert.deepEqual([from, to], [new Date(2026, 11, 14), new Date(2026, 11, 21)]);
});

test('lastWeeks: consecutive weeks, oldest first, ending with the given week', () => {
  const weeks = lastWeeks(new Date(2026, 11, 16), 3);
  assert.deepEqual(weeks.map((w) => w.from), [new Date(2026, 10, 30), new Date(2026, 11, 7), new Date(2026, 11, 14)]);
  assert.deepEqual(weeks[2].to, new Date(2026, 11, 21));
});

test('weeklyTrend: averages per week, hidden below MIN_GROUP', () => {
  const at = (iso: string, v: number): EvalResponse => ({ ...r([['s', v]]), submitted_at: iso });
  const weeks = lastWeeks(new Date(2026, 11, 16), 2); // 7 Dec and 14 Dec weeks
  const responses = [
    ...[1, 2, 3, 4, 5].map((v) => at('2026-12-09T12:00:00Z', v)), // 5 answers, average 3
    ...[5, 5].map((v) => at('2026-12-15T12:00:00Z', v)), // 2 answers: too few
  ];
  const trend = weeklyTrend([q('s', 'scale'), q('t', 'text')], responses, weeks);
  assert.deepEqual(trend.counts, [5, 2]);
  assert.equal(trend.rows.length, 1);
  assert.deepEqual(trend.rows[0].averages, [3, null]);
});

test('summaryCsv: semicolons, decimal comma, quoted text, no per-response rows', () => {
  const summaries = summarize(
    [q('Skala', 'scale'), q('Fritext', 'text')],
    [r([['Skala', 4], ['Fritext', 'Bra; men "tung"']]), r([['Skala', 3]])],
  );
  const csv = summaryCsv(summaries, { week: '2026-12-14', program: 'D', year: '', responses: 2 });
  const lines = csv.trimEnd().split('\r\n');
  assert.deepEqual(lines.slice(0, 4), ['Vecka;2026-12-14', 'Program;D', 'Årskurs;Alla', 'Antal svar;2']);
  assert.ok(lines.includes('Skala;4;1'));
  assert.ok(lines.includes('Skala;Medel;3,5'));
  assert.ok(lines.includes('Fritext;"Bra; men ""tung""";'));
});
