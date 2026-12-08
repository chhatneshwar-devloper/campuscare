import { useEffect, useState } from 'react';
import { Megaphone, Pin, Trash2, Plus, Paperclip } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/common/UI';

const ANN_CATEGORIES = [
  'College Notice',
  'Examination Update',
  'Holiday Announcement',
  'Event Information',
  'Important Instruction',
  'Emergency Announcement',
];

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'College Notice',
    priority: 'Normal',
    expiryDate: '',
    isPinned: false,
    courses: '',
    semesters: '',
  });
  const [attachment, setAttachment] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/announcements');
      setAnnouncements(data.announcements || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('category', form.category);
    fd.append('priority', form.priority);
    fd.append('isPinned', String(form.isPinned));
    if (form.expiryDate) fd.append('expiryDate', form.expiryDate);
    fd.append(
      'targetAudience',
      JSON.stringify({
        courses: form.courses ? form.courses.split(',').map((s) => s.trim()) : [],
        semesters: form.semesters ? form.semesters.split(',').map((s) => s.trim()) : [],
      })
    );
    if (attachment) fd.append('attachment', attachment);

    await api.post('/services/announcements', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    addToast({ title: 'Announcement Published', type: 'success' });
    setShowForm(false);
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/services/announcements/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Announcements"
        subtitle="Official college notices, exam updates, holidays, and targeted circulars."
        actions={
          user?.role === 'admin' && (
            <button
              onClick={() => setShowForm((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> Publish Notice
            </button>
          )
        }
      />

      {showForm && user?.role === 'admin' && (
        <form onSubmit={handlePublish} className="bg-white rounded-2xl border border-slate-200 p-6 grid sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Announcement Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {ANN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {['Low', 'Normal', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input
            placeholder="Target Courses (comma separated, blank = all)"
            value={form.courses}
            onChange={(e) => setForm({ ...form, courses: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Target Semesters (e.g. 5, 6)"
            value={form.semesters}
            onChange={(e) => setForm({ ...form, semesters: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <textarea
            required
            rows={3}
            placeholder="Notice details..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                />
                Pin Notice
              </label>
              <input type="file" onChange={(e) => setAttachment(e.target.files?.[0] || null)} />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Publish
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : announcements.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements" description="There are no active announcements right now." />
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <div key={a._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {a.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                    {a.category}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    a.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {a.priority}
                  </span>
                </div>
                {user?.role === 'admin' && (
                  <button onClick={() => handleDelete(a._id)} className="text-rose-500 hover:text-rose-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{a.title}</h3>
              <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-line">{a.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Published {new Date(a.publishDate).toLocaleDateString()}</span>
                {a.attachmentUrl && (
                  <a href={a.attachmentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline">
                    <Paperclip className="w-3.5 h-3.5" /> {a.attachmentName || 'Attachment'}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
