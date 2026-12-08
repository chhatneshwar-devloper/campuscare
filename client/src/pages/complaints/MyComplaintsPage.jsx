import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FilePlus2, ClipboardList, Lock } from 'lucide-react';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../constants/domain';
import { EmptyState, LoadingSpinner, PageHeader, PriorityBadge, StatusBadge } from '../../components/common/UI';

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: { search, status, category, limit: 50 },
      });
      setComplaints(data.complaints || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [status, category]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchList();
  };

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle="View, filter, and track every complaint you have submitted or joined."
        actions={
          <Link
            to="/submit-complaint"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <FilePlus2 className="w-4 h-4" /> Submit Complaint
          </Link>
        }
      />

      {/* Filters */}
      <form onSubmit={handleSearch} className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 grid sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Tracking ID, title, or building..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">All Categories</option>
          {COMPLAINT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No complaints found"
          description="No complaints match your current filter criteria."
          action={
            <Link
              to="/submit-complaint"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Submit a Complaint
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3">
          {complaints.map((c) => (
            <Link
              key={c._id}
              to={`/complaints/${c._id}`}
              className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-indigo-600">{c.trackingId}</span>
                  {c.isAnonymous && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                      <Lock className="w-3 h-3" /> Anonymous
                    </span>
                  )}
                  {c.isOverdue && c.status !== 'Resolved' && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-semibold">
                      Overdue
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900">{c.title}</h3>
                <p className="text-xs text-slate-500">
                  {c.category} • {c.department?.name || 'Pending Dept'} • {c.building || 'Campus'} •{' '}
                  {new Date(c.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
