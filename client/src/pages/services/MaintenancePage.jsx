import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { MAINTENANCE_TYPES, PRIORITIES } from '../../constants/domain';
import { EmptyState, LoadingSpinner, PageHeader, PriorityBadge, StatusBadge } from '../../components/common/UI';

export default function MaintenancePage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    equipmentType: MAINTENANCE_TYPES[0],
    title: '',
    description: '',
    building: '',
    floorRoom: '',
    priority: 'Medium',
    syncWithComplaintSystem: true,
  });
  const [images, setImages] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/maintenance');
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
    for (const f of images) fd.append('images', f);
    try {
      const { data } = await api.post('/services/maintenance', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast({
        title: 'Maintenance Request Created',
        message: data.linkedTrackingId ? `Synced ID: ${data.linkedTrackingId}` : '',
        type: 'success',
      });
      setShowForm(false);
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleUpdate = async (id, status) => {
    await api.patch(`/services/maintenance/${id}`, { status });
    addToast({ title: `Marked as ${status}`, type: 'success' });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Maintenance Requests"
        subtitle="Request repairs for fans, lights, furniture, projectors, lab computers, and water coolers."
        actions={
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> New Repair Request
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 grid sm:grid-cols-2 gap-4">
          <select value={form.equipmentType} onChange={(e) => setForm({ ...form, equipmentType: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            {MAINTENANCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 rounded-xl border text-sm bg-white">
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input required placeholder="Repair Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border text-sm" />
          <input required placeholder="Building / Block" value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <input placeholder="Floor / Room Number" value={form.floorRoom} onChange={(e) => setForm({ ...form, floorRoom: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
          <textarea required rows={3} placeholder="Describe the fault..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border text-sm" />
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            <input type="file" multiple accept="image/*" onChange={(e) => setImages(Array.from(e.target.files || []))} className="text-xs" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Submit Request
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <EmptyState icon={Wrench} title="No maintenance requests" description="Your equipment repair requests will appear here." />
      ) : (
        <div className="grid gap-4">
          {requests.map((r) => (
            <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600">{r.requestCode}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {r.equipmentType}
                  </span>
                  {r.linkedComplaint && (
                    <Link to={`/complaints/${r.linkedComplaint._id}`} className="text-[11px] font-mono text-purple-700 underline">
                      Linked: {r.linkedComplaint.trackingId}
                    </Link>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">{r.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{r.description}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {r.building} {r.floorRoom ? `• ${r.floorRoom}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <PriorityBadge priority={r.priority} />
                <StatusBadge status={r.status} />
                {(user?.role === 'staff' || user?.role === 'admin') && r.status !== 'Resolved' && (
                  <button
                    onClick={() => handleUpdate(r._id, 'Resolved')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
