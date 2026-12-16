import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/ListingsRepository';
import QuestionEditor from './QuestionEditor';
import {
  MIN_GROUP,
  summarize,
  weekRange,
  type EvalQuestion,
  type EvalResponse,
} from '../services/evaluationResults';

const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function EvaluationPanel() {
  const [questions, setQuestions] = useState<EvalQuestion[]>([]);
  const [responses, setResponses] = useState<EvalResponse[]>([]);
  const [day, setDay] = useState(toDateInput(new Date()));
  const [program, setProgram] = useState('');
  const [year, setYear] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  /** undefined = editor closed, null = new question. */
  const [editing, setEditing] = useState<EvalQuestion | null | undefined>(undefined);

  const { from, to } = useMemo(() => weekRange(new Date(`${day}T12:00`)), [day]);

  useEffect(() => {
    supabase
      .from('evaluation_questions')
      .select('*')
      .order('order_index')
      .then(({ data, error: e }) => (e ? setError(e.message) : setQuestions(data ?? [])));
  }, []);

  useEffect(() => {
    setLoading(true);
    supabase
      .from('evaluation_responses')
      .select('program, study_year, submitted_at, answers')
      .gte('submitted_at', from.toISOString())
      .lt('submitted_at', to.toISOString())
      .then(({ data, error: e }) => {
        if (e) setError(e.message);
        else setResponses(data ?? []);
        setLoading(false);
      });
  }, [from, to]);

  const toggleActive = async (q: EvalQuestion) => {
    const { error: e } = await supabase
      .from('evaluation_questions')
      .update({ is_active: !q.is_active })
      .eq('id', q.id);
    if (e) return alert(`Kunde inte ändra frågan: ${e.message}`);
    setQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, is_active: !x.is_active } : x)));
  };

  const programs = [...new Set(responses.map((r) => r.program))].sort();
  const years = [...new Set(responses.map((r) => r.study_year))].sort((a, b) => a - b);
  const selected = responses.filter(
    (r) => (!program || r.program === program) && (!year || r.study_year === Number(year)),
  );
  const summaries = summarize(questions, selected);
  const lastDay = new Date(to.getTime() - 86400_000);

  return (
    <div className="flex-1 p-12 bg-white max-w-6xl mx-auto shadow-sm my-4 border border-gray-100 rounded-lg text-gray-800 w-full h-fit">
      <h1 className="text-2xl font-bold mb-2 text-gray-900">Veckoutvärdering</h1>
      <p className="text-sm text-gray-500 mb-8">
        Svaren är anonyma. Resultat visas bara när minst {MIN_GROUP} har svarat i urvalet.
      </p>
      {error && <p className="mb-6 text-sm text-red-600">Fel: {error}</p>}

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Frågor</h2>
        {editing === undefined && (
          <button onClick={() => setEditing(null)} className="text-[#00ACFF] font-semibold text-sm hover:underline">
            + Ny fråga
          </button>
        )}
      </div>
      {editing !== undefined && (
        <QuestionEditor
          key={editing?.id ?? 'new'}
          question={editing}
          nextOrder={Math.max(0, ...questions.map((q) => q.order_index)) + 1}
          onCancel={() => setEditing(undefined)}
          onSaved={(saved) => {
            setQuestions((prev) =>
              [...prev.filter((q) => q.id !== saved.id), saved].sort((a, b) => a.order_index - b.order_index),
            );
            setEditing(undefined);
          }}
        />
      )}
      <table className="w-full text-left text-sm text-gray-600 mb-10">
        <tbody>
          {questions.map((q) => (
            <tr key={q.id} className="border-b border-gray-100">
              <td className="py-2 pr-4 text-gray-400">{q.order_index}</td>
              <td className="py-2 pr-4 text-gray-900">
                {q.question_text}
                <div className="text-xs text-gray-400">{q.question_text_en ?? 'Ingen engelsk översättning'}</div>
              </td>
              <td className="py-2 pr-4">{q.question_type}</td>
              <td className="py-2 text-right whitespace-nowrap">
                <button onClick={() => setEditing(q)} className="text-[#00ACFF] hover:underline font-semibold text-xs mr-3">
                  Redigera
                </button>
                <button
                  onClick={() => toggleActive(q)}
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${q.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                >
                  {q.is_active ? 'Aktiv' : 'Avstängd'}
                </button>
              </td>
            </tr>
          ))}
          {questions.length === 0 && (
            <tr><td className="py-4 text-gray-500">Inga frågor hittades.</td></tr>
          )}
        </tbody>
      </table>

      <h2 className="text-lg font-bold mb-3">Resultat</h2>
      <div className="flex flex-wrap gap-4 items-end mb-6 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-500">Vecka som innehåller</span>
          <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="border border-gray-300 rounded p-2" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-500">Program</span>
          <select value={program} onChange={(e) => setProgram(e.target.value)} className="border border-gray-300 rounded p-2 bg-white">
            <option value="">Alla</option>
            {programs.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-gray-500">Årskurs</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="border border-gray-300 rounded p-2 bg-white">
            <option value="">Alla</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <span className="text-gray-500 pb-2">
          {toDateInput(from)} – {toDateInput(lastDay)} · {selected.length} svar
        </span>
      </div>

      {loading ? (
        <p className="text-gray-500">Laddar svar...</p>
      ) : selected.length < MIN_GROUP ? (
        <p className="text-gray-500">
          För få svar ({selected.length}) för att visa resultat. Välj en annan vecka eller ett bredare urval.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {summaries.map((s) => (
            <section key={s.question.id}>
              <h3 className="font-semibold text-gray-900">{s.question.question_text}</h3>
              <p className="text-xs text-gray-500 mb-2">{s.count} svar</p>
              {s.kind === 'scale' && (
                <>
                  <p className="text-sm mb-2">Medel: <strong>{s.average?.toFixed(1) ?? '–'}</strong></p>
                  <Bars rows={s.distribution.map(([v, n]) => [String(v), n])} total={s.count} />
                </>
              )}
              {s.kind === 'single_choice' && <Bars rows={s.counts} total={s.count} />}
              {s.kind === 'text' && (
                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                  {s.texts.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Bars({ rows, total }: { rows: [string, number][]; total: number }) {
  return (
    <div className="flex flex-col gap-1 text-sm max-w-md">
      {rows.map(([label, n]) => (
        <div key={label} className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-gray-600">{label}</span>
          <div className="flex-1 bg-gray-100 rounded h-3">
            <div className="bg-[#00ACFF] h-3 rounded" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
          </div>
          <span className="w-8 text-right text-gray-500">{n}</span>
        </div>
      ))}
    </div>
  );
}
