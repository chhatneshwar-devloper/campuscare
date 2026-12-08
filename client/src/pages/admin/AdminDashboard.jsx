import { useEffect, useState } from 'react';
import {
  Users,
  UserCog,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Download,
  RefreshCw,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PageHeader, StatCard } from '../../components/common/UI';

const CHART_COLORS = ['#4f46e5', '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export default function AdminDashboard() {
  const { addToast } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningEscalation, setRunningEscalation] = useState(false);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/analytics');
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleExportCSV = async () => {
    try {
      const res = await api.get('/admin/reports/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'campuscare-complaints-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      addToast({ title: 'CSV Report Downloaded', type: 'success' });
    } catch {
      addToast({ title: 'Export Failed', type: 'error' });
    }
  };

  const handleRunEscalations = async () => {
    setRunningEscalation(true);
    try {
      const res = await api.post('/admin/escalations/run');
      addToast({
        title: 'SLA Sweep Completed',
        message: `Checked ${res.data.summary.overdueChecked} overdue, escalated ${res.data.summary.escalatedCount}.`,
        type: 'info',
      });
      await loadAnalytics();
    } catch {
      addToast({ title: 'Failed to run SLA sweep', type: 'error' });
    } finally {
      setRunningEscalation(false);
    }
  };

  if (loading || !data) return <LoadingSpinner label="Loading CampusCare Admin Analytics..." />;

  const { summary, charts, feedbackSummary } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrator Command Center"
        subtitle="System-wide complaint telemetry, department SLA metrics, and feedback analytics."
        actions={
          <>
            <button
              onClick={handleRunEscalations}
              disabled={runningEscalation}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100"
            >
              <RefreshCw className={`w-4 h-4 ${runningEscalation ? 'animate-spin' : ''}`} />
              Run SLA Escalation Check
            </button>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Download className="w-4 h-4" /> Export CSV Report
            </button>
          </>
        }
      />

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Registered Students" value={summary.totalStudents} icon={Users} color="indigo" />
        <StatCard title="Department Staff" value={summary.totalStaff} icon={UserCog} color="purple" />
        <StatCard title="Total Complaints" value={summary.totalComplaints} icon={ClipboardList} color="sky" />
        <StatCard
          title="Resolution Rate"
          value={`${summary.resolutionRate}%`}
          subtitle={`Avg ${summary.avgResolutionHours} hrs`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard title="Pending Review" value={summary.pendingComplaints} icon={Clock} color="amber" />
        <StatCard title="In Progress" value={summary.inProgressComplaints} icon={RefreshCw} color="purple" />
        <StatCard title="Overdue" value={summary.overdueComplaints} icon={AlertTriangle} color="rose" />
        <StatCard title="Escalated" value={summary.escalatedComplaints} icon={Flame} color="rose" />
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            Monthly Complaint Statistics & Pending vs Resolved
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={2} name="Total" />
                <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} name="Resolved" />
                <Line type="monotone" dataKey="pending" stroke="#f59e0b" strokeWidth={2} name="Pending" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Department-Wise Performance</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="resolved" fill="#10b981" radius={[6, 6, 0, 0]} name="Resolved" />
                <Bar dataKey="pending" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Category-Wise Complaints</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.categoryWise.slice(0, 7)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name }) => name.slice(0, 14)}
                >
                  {charts.categoryWise.slice(0, 7).map((_entry, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" /> Student Resolution Feedback Summary
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Aggregated ratings submitted by students after complaint resolution.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 my-6">
            <div className="p-4 rounded-2xl bg-slate-50">
              <p className="text-xs text-slate-500">Overall Rating</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {Number(feedbackSummary.avgOverall || 0).toFixed(1)} / 5
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50">
              <p className="text-xs text-slate-500">Resolution Quality</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {Number(feedbackSummary.avgQuality || 0).toFixed(1)} / 5
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50">
              <p className="text-xs text-slate-500">Staff Behaviour</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {Number(feedbackSummary.avgBehaviour || 0).toFixed(1)} / 5
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50">
              <p className="text-xs text-slate-500">Confirmed Solved</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {feedbackSummary.solvedCount || 0} / {feedbackSummary.totalFeedback || 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
