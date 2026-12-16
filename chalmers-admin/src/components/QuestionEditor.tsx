import { useState } from 'react';
import { supabase } from '../services/ListingsRepository';
import type { EvalQuestion } from '../services/evaluationResults';
import { draftFrom, toRow, type QuestionDraft } from '../services/questionForm';

interface Props {
  /** null = new question. */
  question: EvalQuestion | null;
  nextOrder: number;
  onSaved: (saved: EvalQuestion) => void;
  onCancel: () => void;
}

const input = 'w-full border border-gray-300 rounded p-2 text-sm bg-white';

export default function QuestionEditor({ question, nextOrder, onSaved, onCancel }: Props) {
  const [draft, setDraft] = useState<QuestionDraft>(() => draftFrom(question, nextOrder));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof QuestionDraft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = async () => {
    const result = toRow(draft);
    if ('error' in result) return setError(result.error);
    setSaving(true);
    const query = question
      ? supabase.from('evaluation_questions').update(result.row).eq('id', question.id)
      : supabase.from('evaluation_questions').insert([{ ...result.row, is_active: false }]);
    const { data, error: e } = await query.select().single();
    setSaving(false);
    if (e) return setError(`Kunde inte spara: ${e.message}`);
    onSaved(data as EvalQuestion);
  };

  const field = (label: string, el: React.ReactNode) => (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-gray-500">{label}</span>
      {el}
    </label>
  );

  return (
    <div className="border border-gray-200 rounded-lg p-6 mb-10 bg-gray-50 flex flex-col gap-4 text-sm">
      <h3 className="font-bold text-gray-900">{question ? 'Redigera fråga' : 'Ny fråga'}</h3>
      {question && (
        <p className="text-xs text-amber-700">
          Svar som redan lämnats räknas mot den nya texten och de nya alternativen. Byt hellre till en ny
          fråga (och stäng av den gamla) om innebörden ändras.
        </p>
      )}
      {!question && <p className="text-xs text-gray-500">Nya frågor sparas avstängda. Slå på dem i listan när de är klara.</p>}

      <div className="grid grid-cols-2 gap-4">
        {field('Ordning', <input type="number" className={input} value={draft.order_index} onChange={set('order_index')} />)}
        {field('Typ', (
          <select className={input} value={draft.question_type} onChange={set('question_type')}>
            <option value="scale">Skala</option>
            <option value="single_choice">Flerval (ett svar)</option>
            <option value="text">Fritext</option>
          </select>
        ))}
        {field('Fråga (svenska) *', <textarea className={input} rows={2} value={draft.question_text} onChange={set('question_text')} />)}
        {field('Fråga (engelska)', <textarea className={input} rows={2} value={draft.question_text_en} onChange={set('question_text_en')} />)}
        {field('Hjälptext (svenska)', <input className={input} value={draft.helper_text} onChange={set('helper_text')} />)}
        {field('Hjälptext (engelska)', <input className={input} value={draft.helper_text_en} onChange={set('helper_text_en')} />)}

        {draft.question_type === 'scale' && (
          <>
            {field('Skala från', <input type="number" className={input} value={draft.scale_min} onChange={set('scale_min')} />)}
            {field('Skala till', <input type="number" className={input} value={draft.scale_max} onChange={set('scale_max')} />)}
          </>
        )}
        {draft.question_type === 'single_choice' && (
          <>
            {field('Alternativ (svenska), ett per rad *', <textarea className={input} rows={4} value={draft.options} onChange={set('options')} />)}
            {field('Alternativ (engelska), samma ordning', <textarea className={input} rows={4} value={draft.options_en} onChange={set('options_en')} />)}
          </>
        )}
      </div>

      {error && <p className="text-red-600">{error}</p>}
      <div className="flex gap-3">
        <button onClick={save} disabled={saving} className="bg-[#00ACFF] text-white font-semibold rounded px-4 py-2 disabled:opacity-50">
          {saving ? 'Sparar...' : 'Spara'}
        </button>
        <button onClick={onCancel} className="text-gray-600 hover:underline">Avbryt</button>
      </div>
    </div>
  );
}
