import { useEffect, useState } from 'react';
import { ListingsRepository, type ListingData } from '../services/ListingsRepository';
import { listingState, type ListingState } from '../services/listingStatus';

const STATE_LABEL: Record<ListingState, { text: string; className: string; title: string }> = {
  live: { text: 'Publicerad', className: 'bg-green-100 text-green-700', title: 'Visas i appen' },
  expired: {
    text: 'Utgången',
    className: 'bg-gray-200 text-gray-700',
    title: 'Publicerad men visas inte i appen: sista ansökningsdag eller eventets slut har passerat',
  },
  draft: { text: 'Utkast', className: 'bg-yellow-100 text-yellow-700', title: 'Visas inte i appen' },
};

interface ArchiveListProps {
  onEdit: (listing: ListingData) => void;
}

export default function ArchiveList({ onEdit }: ArchiveListProps) {
  const [listings, setListings] = useState<ListingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState<'' | ListingState>('');

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const data = await ListingsRepository.getAll();
      setListings(data);
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Är du säker på att du vill radera denna annons permanent?")) {
      try {
        await ListingsRepository.delete(id);
        setListings(prev => prev.filter(item => item.id !== id));
      } catch (error) {
        console.error("Failed to delete", error);
        alert("Kunde inte radera annonsen.");
      }
    }
  };

  const withState = listings.map((item) => ({ item, state: listingState(item) }));
  const shown = withState.filter(({ state }) => !show || state === show);
  const expiredCount = withState.filter(({ state }) => state === 'expired').length;

  if (loading) return <div className="p-12 text-center text-gray-500 w-full mt-20">Laddar arkiv...</div>;

  return (
    <div className="flex-1 p-12 bg-white max-w-6xl mx-auto shadow-sm my-4 border border-gray-100 rounded-lg text-gray-800 w-full h-fit">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Arkiv (Alla annonser)</h1>
          {expiredCount > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {expiredCount} publicerade annonser har gått ut och visas inte längre i appen.
            </p>
          )}
        </div>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold text-gray-500">Visa</span>
          <select value={show} onChange={(e) => setShow(e.target.value as '' | ListingState)} className="border border-gray-300 rounded p-2 bg-white">
            <option value="">Alla</option>
            <option value="live">Publicerade (syns i appen)</option>
            <option value="expired">Utgångna</option>
            <option value="draft">Utkast</option>
          </select>
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-gray-50 text-gray-500 uppercase font-semibold text-xs border-b">
            <tr>
              <th className="px-6 py-4">Titel</th>
              <th className="px-6 py-4">Typ</th>
              <th className="px-6 py-4">Organisatör</th>
              <th className="px-6 py-4">Sista dag</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Åtgärder</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ item, state }) => (
              <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{item.titleSv}</td>
                <td className="px-6 py-4 capitalize">{item.type}</td>
                <td className="px-6 py-4">{item.company}</td>
                <td className="px-6 py-4 whitespace-nowrap">{item.applicationDeadline?.slice(0, 10) || '–'}</td>
                <td className="px-6 py-4">
                  <span title={STATE_LABEL[state].title} className={`px-2 py-1 rounded-full text-xs font-semibold ${STATE_LABEL[state].className}`}>
                    {STATE_LABEL[state].text}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => onEdit(item)} className="text-[#00ACFF] hover:underline mr-4 font-semibold">Redigera</button>
                  <button onClick={() => item.id && handleDelete(item.id)} className="text-red-500 hover:underline font-semibold">Radera</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-gray-500">Inga annonser hittades.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}