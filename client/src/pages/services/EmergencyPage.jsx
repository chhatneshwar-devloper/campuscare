import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function EmergencyPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [contacts, setContacts] = useState([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    category: 'Campus Security',
    phone: '',
    location: '',
    availability: '24/7',
    instructions: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/emergency');
      setContacts(data.contacts || []);
      setDisclaimer(data.disclaimer || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await api.post('/services/emergency', form);
    addToast({ title: 'Emergency contact added', type: 'success' });
    setForm({ title: '', category: 'Campus Security', phone: '', location: '', availability: '24/7', instructions: '' });
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/services/emergency/${id}`);
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-0 py-4 space-y-6">
      <PageHeader
        title="Emergency Help & Campus Contacts"
        subtitle="Verified rapid-response campus helplines for security, medical, anti-ragging, and hostel emergencies."
        actions={
          user && (
            <Link
              to="/submit-complaint"
              state={{ prefill: { category: 'Security Issues', priority: 'Critical', title: 'Urgent Safety Issue: ' } }}
              className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
            >
              Report Urgent Safety Issue
            </Link>
          )
        }
      />

      {/* Critical Warning Disclaimer */}
      <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-rose-900">
        <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <p className="font-bold text-sm">Important Emergency Disclaimer</p>
          <p className="mt-0.5">
            {disclaimer ||
              'CampusCare is NOT a replacement for national emergency services. In life-threatening emergencies, immediately call 112 (National Emergency), 100 (Police), or 108 (Ambulance).'}
          </p>
        </div>
      </div>

      {user?.role === 'admin' && (
        <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-3 gap-3 text-xs">
          <input required placeholder="Contact Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border bg-white">
            {['Campus Security', 'Medical Room', 'Ambulance', 'Hostel Warden', 'Anti-Ragging Committee', 'Student Grievance Cell', 'Administration Office'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <input placeholder="Instructions" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="px-3 py-2 rounded-xl border" />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
            <Plus className="w-4 h-4" /> Add Contact
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {contacts.map((c) => (
          <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold">
                  {c.category}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-emerald-700">{c.availability}</span>
                  {user?.role === 'admin' && (
                    <button onClick={() => handleDelete(c._id)} className="text-rose-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <h3 className="text-base font-bold text-slate-900">{c.title}</h3>
              {c.location && <p className="text-xs text-slate-500">Location: {c.location}</p>}
              {c.instructions && <p className="text-xs text-slate-600 leading-relaxed">{c.instructions}</p>}
            </div>

            <a
              href={`tel:${c.phone}`}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
            >
              <PhoneCall className="w-4 h-4" /> Tap to Call: {c.phone}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
