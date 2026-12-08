import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Lock, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../constants/domain';
import { LoadingSpinner, PageHeader, PriorityBadge, StatusBadge } from '../../components/common/UI';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: {
          search,
          status,
          category,
          overdue: overdueOnly ? 'true' : undefined,
          limit: 100,
        },
      });
      setComplaints(data.complaints || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status, category, overdueOnly]);

  return (
    <div>
      <PageHeader
        title="All Campus Complaints"
        subtitle="Review, assign staff, change priority, and manage escalations across all departments."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 grid sm:grid-cols-5 gap-3 items-center"
      >
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, building..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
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
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 cursor-pointer">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            className="w-4 h-4 accent-rose-600"
          />
          Overdue Only
        </label>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Complaint & Reporter</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Assigned Staff</th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-indigo-600">
                      {c.trackingId}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900">{c.title}</span>
                        {c.isAnonymous && <Lock className="w-3.5 h-3.5 text-slate-500" title="Anonymous" />}
                        {c.isOverdue && c.status !== 'Resolved' && (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" title="Overdue" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {c.category} • {c.reporter?.fullName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-700">{c.department?.name || 'Unassigned'}</td>
                    <td className="px-5 py-4 text-xs text-slate-700">
                      {c.assignedStaff?.fullName || <span className="text-amber-600 font-medium">Unassigned</span>}
                    </td>
                    <td className="px-5 py-4">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/complaints/${c._id}`}
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
