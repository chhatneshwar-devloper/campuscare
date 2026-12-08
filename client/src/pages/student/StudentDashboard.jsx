import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Loader,
  Sparkles,
  MapPin,
  SearchCheck,
  Bell,
  PhoneCall,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PriorityBadge, StatCard, StatusBadge } from '../../components/common/UI';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { notifications } = useSocket();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/complaints?limit=50')
      .then((res) => setComplaints(res.data.complaints || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your student dashboard..." />;

  const stats = {
    total: complaints.length,
    pending: complaints.filter((c) => ['Submitted', 'Pending', 'Under Review'].includes(c.status)).length,
    inProgress: complaints.filter((c) => ['Assigned', 'In Progress', 'Reopened', 'Escalated'].includes(c.status)).length,
    resolved: complaints.filter((c) => c.status === 'Resolved').length,
    rejected: complaints.filter((c) => c.status === 'Rejected').length,
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Student Profile Banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Student Dashboard
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              Welcome back, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="text-sm text-indigo-100 mt-1.5">
              {user?.course} • Semester {user?.semester} • Roll No:{' '}
              <span className="font-semibold text-white">{user?.studentId || 'N/A'}</span> •{' '}
              {user?.departmentName}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/submit-complaint"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-xs sm:text-sm hover:bg-indigo-50 transition-colors"
            >
              <FilePlus2 className="w-4 h-4" /> Submit Complaint
            </Link>
            <Link
              to="/ai-assistant"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/40 border border-white/25 text-white font-semibold text-xs sm:text-sm hover:bg-indigo-500/60 transition-colors"
            >
              <Sparkles className="w-4 h-4" /> AI Assistant
            </Link>
            <Link
              to="/emergency"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/90 text-white font-semibold text-xs sm:text-sm hover:bg-rose-600 transition-colors"
            >
              <PhoneCall className="w-4 h-4" /> Emergency
            </Link>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Complaints" value={stats.total} icon={ClipboardList} color="indigo" />
        <StatCard title="Pending" value={stats.pending} icon={Clock} color="amber" />
        <StatCard title="In Progress" value={stats.inProgress} icon={Loader} color="purple" />
        <StatCard title="Resolved" value={stats.resolved} icon={CheckCircle2} color="emerald" />
        <StatCard title="Rejected" value={stats.rejected} icon={XCircle} color="rose" />
      </div>

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-4 gap-3">
        {[
          { label: 'Track by ID', to: '/track-complaint', icon: SearchCheck, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'Campus Problem Map', to: '/campus-map', icon: MapPin, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'AI Complaint Helper', to: '/ai-assistant', icon: Sparkles, color: 'text-purple-600 bg-purple-50' },
          { label: 'Maintenance Request', to: '/maintenance', icon: ClipboardList, color: 'text-amber-600 bg-amber-50' },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.to}
              to={q.to}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className={`p-2.5 rounded-xl ${q.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-slate-800">{q.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Recent Activity & Recent Notifications */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Complaint Activity</h2>
            <Link to="/my-complaints" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          {complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              You have not submitted any complaints yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 5).map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="block px-5 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-indigo-600">{c.trackingId}</span>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{c.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.category} • {c.building || 'Campus'} • {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" /> Recent Notifications
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
              All
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <Link
                  key={n._id}
                  to={n.link || '/notifications'}
                  className="block px-5 py-3.5 hover:bg-slate-50"
                >
                  <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
