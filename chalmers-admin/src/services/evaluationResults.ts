/**
 * Pure helpers for the weekly evaluation results page: no Supabase here,
 * so they run under `node --test`.
 */

export interface EvalQuestion {
  id: string;
  order_index: number;
  question_text: string;
  question_text_en?: string | null;
  question_type: 'scale' | 'single_choice' | 'text';
  options: string[] | null;
  scale_min: number | null;
  scale_max: number | null;
  helper_text?: string | null;
  helper_text_en?: string | null;
  options_en?: string[] | null;
  is_active: boolean;
}

export interface EvalResponse {
  program: string;
  study_year: number;
  submitted_at: string;
  answers: { question_id: string; answer_value: string | number }[];
}

/**
 * Fewer responses than this and nothing is shown: with a handful of
 * students in a programme year, results (free text above all) could
 * point at a person.
 */
export const MIN_GROUP = 5;

export type QuestionSummary =
  | { question: EvalQuestion; kind: 'scale'; count: number; average: number | null; distribution: [number, number][] }
  | { question: EvalQuestion; kind: 'single_choice'; count: number; counts: [string, number][] }
  | { question: EvalQuestion; kind: 'text'; count: number; texts: string[] };

/** Monday 00:00 to the next Monday 00:00 (local time) of the week containing `date`. */
export function weekRange(date: Date): { from: Date; to: Date } {
  const from = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  const to = new Date(from);
  to.setDate(to.getDate() + 7);
  return { from, to };
}

export function summarize(questions: EvalQuestion[], responses: EvalResponse[]): QuestionSummary[] {
  return questions.map((question) => {
    const values = responses.flatMap((r) =>
      r.answers.filter((a) => a.question_id === question.id).map((a) => a.answer_value),
    );
    const count = values.length;
    if (question.question_type === 'scale') {
      const nums = values.map(Number).filter((n) => Number.isFinite(n));
      const min = question.scale_min ?? 1;
      const max = question.scale_max ?? 5;
      const distribution: [number, number][] = [];
      for (let v = min; v <= max; v++) distribution.push([v, nums.filter((n) => n === v).length]);
      const average = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      return { question, kind: 'scale', count, average, distribution };
    }
    if (question.question_type === 'single_choice') {
      const counts = new Map<string, number>((question.options ?? []).map((o) => [o, 0]));
      for (const v of values) counts.set(String(v), (counts.get(String(v)) ?? 0) + 1);
      return { question, kind: 'single_choice', count, counts: [...counts] };
    }
    // Sorted, not in submission order, so texts can't be lined up with
    // each other across questions or with when they were sent.
    const texts = values.map((v) => String(v).trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'sv'));
    return { question, kind: 'text', count, texts };
  });
}

/** The `n` weeks ending with the week containing `date`, oldest first. */
export function lastWeeks(date: Date, n: number): { from: Date; to: Date }[] {
  const { from } = weekRange(date);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(from);
    d.setDate(d.getDate() - 7 * (n - 1 - i));
    return weekRange(d);
  });
}

export interface Trend {
  /** Responses per week. */
  counts: number[];
  /** Per scale question, its weekly average; null where the week has fewer than MIN_GROUP responses. */
  rows: { question: EvalQuestion; averages: (number | null)[] }[];
}

export function weeklyTrend(
  questions: EvalQuestion[],
  responses: EvalResponse[],
  weeks: { from: Date; to: Date }[],
): Trend {
  const perWeek = weeks.map(({ from, to }) =>
    responses.filter((r) => {
      const t = new Date(r.submitted_at).getTime();
      return t >= from.getTime() && t < to.getTime();
    }),
  );
  const scale = questions.filter((q) => q.question_type === 'scale');
  return {
    counts: perWeek.map((w) => w.length),
    rows: scale.map((question) => ({
      question,
      averages: perWeek.map((w) => {
        if (w.length < MIN_GROUP) return null;
        const [s] = summarize([question], w);
        return s.kind === 'scale' ? s.average : null;
      }),
    })),
  };
}

/**
 * The week's summary as CSV for Excel in Swedish: `;` between fields,
 * decimal comma. Aggregates only, never one row per response: a row per
 * response would line up one student's answers across questions.
 */
export function summaryCsv(
  summaries: QuestionSummary[],
  meta: { week: string; program: string; year: string; responses: number },
): string {
  const cell = (v: string | number) => {
    const s = typeof v === 'number' ? String(v).replace('.', ',') : v;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows: (string | number)[][] = [
    ['Vecka', meta.week],
    ['Program', meta.program || 'Alla'],
    ['Årskurs', meta.year || 'Alla'],
    ['Antal svar', meta.responses],
    [],
    ['Fråga', 'Svar', 'Antal'],
  ];
  for (const s of summaries) {
    const text = s.question.question_text;
    if (s.kind === 'scale') {
      for (const [v, n] of s.distribution) rows.push([text, v, n]);
      rows.push([text, 'Medel', s.average === null ? '' : Number(s.average.toFixed(2))]);
    } else if (s.kind === 'single_choice') {
      for (const [option, n] of s.counts) rows.push([text, option, n]);
    } else {
      for (const t of s.texts) rows.push([text, t, '']);
    }
  }
  return rows.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}
