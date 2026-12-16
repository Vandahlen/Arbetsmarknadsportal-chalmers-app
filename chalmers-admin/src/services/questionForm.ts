/**
 * Form state <-> evaluation_questions row for the dashboard's question
 * editor. Pure, so it runs under `node --test`.
 */
import type { EvalQuestion } from './evaluationResults.ts';

export interface QuestionDraft {
  order_index: string;
  question_type: EvalQuestion['question_type'];
  question_text: string;
  question_text_en: string;
  helper_text: string;
  helper_text_en: string;
  /** One option per line. */
  options: string;
  options_en: string;
  scale_min: string;
  scale_max: string;
}

export function draftFrom(q: EvalQuestion | null, nextOrder: number): QuestionDraft {
  return {
    order_index: String(q?.order_index ?? nextOrder),
    question_type: q?.question_type ?? 'scale',
    question_text: q?.question_text ?? '',
    question_text_en: q?.question_text_en ?? '',
    helper_text: q?.helper_text ?? '',
    helper_text_en: q?.helper_text_en ?? '',
    options: (q?.options ?? []).join('\n'),
    options_en: (q?.options_en ?? []).join('\n'),
    scale_min: String(q?.scale_min ?? 1),
    scale_max: String(q?.scale_max ?? 5),
  };
}

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const orNull = (s: string) => s.trim() || null;

/** The row to save, or a Swedish error message for the admin. */
export function toRow(d: QuestionDraft): { row: Record<string, unknown> } | { error: string } {
  const order = Number(d.order_index);
  if (!Number.isInteger(order)) return { error: 'Ordningen måste vara ett heltal.' };
  if (!d.question_text.trim()) return { error: 'Frågan behöver en svensk text.' };

  const base = {
    order_index: order,
    question_type: d.question_type,
    question_text: d.question_text.trim(),
    question_text_en: orNull(d.question_text_en),
    helper_text: orNull(d.helper_text),
    helper_text_en: orNull(d.helper_text_en),
    options: null as string[] | null,
    options_en: null as string[] | null,
    scale_min: null as number | null,
    scale_max: null as number | null,
  };

  if (d.question_type === 'single_choice') {
    const options = lines(d.options);
    const optionsEn = lines(d.options_en);
    if (options.length < 2) return { error: 'Ett flervalsalternativ behöver minst två alternativ.' };
    if (new Set(options).size !== options.length) return { error: 'Alternativen måste vara olika.' };
    if (optionsEn.length && optionsEn.length !== options.length) {
      return { error: 'De engelska alternativen måste vara lika många som de svenska, i samma ordning.' };
    }
    return { row: { ...base, options, options_en: optionsEn.length ? optionsEn : null } };
  }

  if (d.question_type === 'scale') {
    const min = Number(d.scale_min);
    const max = Number(d.scale_max);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min >= max || max - min > 10) {
      return { error: 'Skalan behöver heltal där min är mindre än max (högst 11 steg).' };
    }
    return { row: { ...base, scale_min: min, scale_max: max } };
  }

  return { row: base };
}
