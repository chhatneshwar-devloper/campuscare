import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function LibraryPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Computer Science',
    shelfLocation: '',
    totalCopies: 5,
    availableCopies: 5,
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/library/books', {
        params: { search: search || undefined, availableOnly: availableOnly ? 'true' : undefined },
      });
      setBooks(data.books || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [availableOnly]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      await api.post('/services/library/books', newBook);
      addToast({ title: 'Book added to catalog', type: 'success' });
      setNewBook({ title: '', author: '', isbn: '', category: 'Computer Science', shelfLocation: '', totalCopies: 5, availableCopies: 5 });
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'staff';
  const myIssued = books.flatMap((b) =>
    (b.issuedRecords || [])
      .filter((r) => r.status !== 'returned')
      .map((r) => ({ ...r, bookTitle: b.title, isbn: b.isbn }))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Services"
        subtitle="Search verified Central Library catalog records, availability, and issued books."
        actions={
          <Link
            to="/submit-complaint"
            state={{ prefill: { category: 'Library Problems', title: 'Library Service Issue: ' } }}
            className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
          >
            Report Library Issue
          </Link>
        }
      />

      {myIssued.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5">
          <h2 className="text-sm font-bold text-indigo-900 mb-2">Currently Issued Books</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {myIssued.map((rec) => (
              <div key={rec._id} className="bg-white rounded-xl p-3 border border-indigo-100 text-xs">
                <p className="font-bold text-slate-900">{rec.bookTitle}</p>
                <p className="text-slate-500 mt-0.5">
                  ISBN: {rec.isbn} • Due Date: <strong>{new Date(rec.dueDate).toLocaleDateString()}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {isStaffOrAdmin && (
        <form onSubmit={handleAddBook} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-4 gap-3">
          <input required placeholder="Book Title" value={newBook.title} onChange={(e) => setNewBook({ ...newBook, title: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Author" value={newBook.author} onChange={(e) => setNewBook({ ...newBook, author: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="ISBN" value={newBook.isbn} onChange={(e) => setNewBook({ ...newBook, isbn: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Shelf (e.g. CS-05)" value={newBook.shelfLocation} onChange={(e) => setNewBook({ ...newBook, shelfLocation: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Category" value={newBook.category} onChange={(e) => setNewBook({ ...newBook, category: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input type="number" min={1} placeholder="Total Copies" value={newBook.totalCopies} onChange={(e) => setNewBook({ ...newBook, totalCopies: Number(e.target.value), availableCopies: Number(e.target.value) })} className="px-3 py-2 rounded-xl border text-xs" />
          <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            <Plus className="w-4 h-4" /> Add Book Record
          </button>
        </form>
      )}

      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, ISBN, or category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} />
          Available Only
        </label>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
          Search
        </button>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : books.length === 0 ? (
        <EmptyState icon={BookOpen} title="No matching books" description="Try another title, author, or ISBN." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.map((b) => (
            <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                  {b.category}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  b.availableCopies > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}>
                  {b.availableCopies > 0 ? `${b.availableCopies}/${b.totalCopies} Available` : 'Out of Stock'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{b.title}</h3>
              <p className="text-xs text-slate-600">By {b.author}</p>
              <p className="text-[11px] text-slate-500">ISBN: {b.isbn} • Shelf: {b.shelfLocation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
