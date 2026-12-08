import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Clock, Info, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function TransportPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [routes, setRoutes] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    busNumber: '',
    routeName: '',
    driverName: '',
    driverPhone: '',
    stopsText: 'Main Square | 07:45 AM | Clock Tower',
    scheduleNotes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/transport/routes');
      setRoutes(data.routes || []);
      setNotice(data.trackingNotice || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const stops = form.stopsText.split('\n').map((line) => {
      const [name, pickupTime, landmark] = line.split('|').map((s) => s.trim());
      return { name: name || 'Stop', pickupTime: pickupTime || '08:00 AM', landmark: landmark || '' };
    });
    await api.post('/services/transport/routes', {
      busNumber: form.busNumber,
      routeName: form.routeName,
      driverName: form.driverName,
      driverPhone: form.driverPhone,
      scheduleNotes: form.scheduleNotes,
      stops,
    });
    addToast({ title: 'Bus route added', type: 'success' });
    setForm({ busNumber: '', routeName: '', driverName: '', driverPhone: '', stopsText: '', scheduleNotes: '' });
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/services/transport/routes/${id}`);
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bus & Transport Services"
        subtitle="Verified campus shuttle routes, pickup locations, and scheduled timings."
        actions={
          <Link
            to="/submit-complaint"
            state={{ prefill: { category: 'Transport / Bus Problems', title: 'Transport Issue: ' } }}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Report Bus / Driver Feedback
          </Link>
        }
      />

      {notice && (
        <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
          <Info className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {user?.role === 'admin' && (
        <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-2 gap-3 text-xs">
          <input required placeholder="Bus Number (e.g. BUS-07)" value={form.busNumber} onChange={(e) => setForm({ ...form, busNumber: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <input required placeholder="Route Name" value={form.routeName} onChange={(e) => setForm({ ...form, routeName: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <input required placeholder="Driver Name" value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <input required placeholder="Driver Phone" value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <textarea
            rows={2}
            placeholder="Stops (one per line: Stop Name | Pickup Time | Landmark)"
            value={form.stopsText}
            onChange={(e) => setForm({ ...form, stopsText: e.target.value })}
            className="sm:col-span-2 px-3 py-2 rounded-xl border"
          />
          <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold">
            <Plus className="w-4 h-4" /> Save Bus Route
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {routes.map((r) => (
          <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-mono font-bold text-indigo-600">{r.busNumber}</span>
                  <h3 className="text-base font-bold text-slate-900">{r.routeName}</h3>
                </div>
              </div>
              {user?.role === 'admin' && (
                <button onClick={() => handleDelete(r._id)} className="text-rose-500 hover:text-rose-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600">
              Driver: <strong>{r.driverName}</strong> ({r.driverPhone})
            </p>
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              {(r.stops || []).map((s, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl">
                  <span>
                    <strong>{s.name}</strong> {s.landmark ? `(${s.landmark})` : ''}
                  </span>
                  <span className="font-mono font-semibold text-indigo-700 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {s.pickupTime}
                  </span>
                </div>
              ))}
            </div>
            {r.scheduleNotes && <p className="text-[11px] text-slate-500">{r.scheduleNotes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
