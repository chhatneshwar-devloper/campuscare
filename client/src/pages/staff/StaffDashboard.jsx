import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Clock, AlertTriangle, CheckCircle2, Search, UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { COMPLAINT_STATUSES } from '../../constants/domain';
import { EmptyState, LoadingSpinner, PageHeader, PriorityBadge, StatCard, StatusBadge } from '../../components/common/UI';

export default function StaffDashboard() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [assignedToMe, setAssignedToMe] = useState(false);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: {
          search,
          status,
          assignedToMe: assignedToMe ? 'true' : undefined,
          limit: 50,
        },
      });
      setComplaints(data.complaints || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [status, assignedToMe]);

  const handleAccept = async (complaintId) => {
    try {
      await api.patch(`/complaints/${complaintId}/assign`, {
        staffId: user._id,
        note: 'Accepted by department staff.',
      });
      addToast({ title: 'Task accepted', type: 'success' });
      loadComplaints();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const pendingCount = complaints.filter((c) => !['Resolved', 'Rejected'].includes(c.status)).length;
  const overdueCount = complaints.filter((c) => c.isOverdue && c.status !== 'Resolved').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const myAssignedCount = complaints.filter((c) => c.assignedStaff?._id === user?._id).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department Staff Workspace"
        subtitle={`Department: ${user?.departmentName || 'Assigned Tasks'} • ${user?.designation || 'Staff Member'}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Queue" value={pendingCount} icon={Clock} color="indigo" />
        <StatCard title="Assigned to Me" value={myAssignedCount} icon={UserCheck} color="purple" />
        <StatCard title="Overdue Tasks" value={overdueCount} icon={AlertTriangle} color="rose" />
        <StatCard title="Resolved" value={resolvedCount} icon={CheckCircle2} color="emerald" />
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadComplaints();
        }}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-4 gap-3 items-center"
      >
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assigned/department complaints..."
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
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={assignedToMe}
            onChange={(e) => setAssignedToMe(e.target.checked)}
            className="w-4 h-4 accent-indigo-600"
          />
          Only Assigned to Me
        </label>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No complaints in queue"
          description="There are no department or assigned complaints matching your filter."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Tracking ID</th>
                  <th className="px-5 py-3.5">Complaint</th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">SLA Deadline</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-indigo-600">
                      {c.trackingId}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.category} • {c.building || 'Campus'} • Reporter: {c.reporter?.fullName}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className={c.isOverdue && c.status !== 'Resolved' ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                        {new Date(c.deadlineAt).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      {!c.assignedStaff && (
                        <button
                          onClick={() => handleAccept(c._id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                        >
                          Accept
                        </button>
                      )}
                      <Link
                        to={`/complaints/${c._id}`}
                        className="inline-block px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        Manage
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
