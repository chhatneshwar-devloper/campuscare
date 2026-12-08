import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Star } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function MessPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [fb, setFb] = useState({
    mealType: 'Lunch',
    foodQualityRating: 4,
    hygieneRating: 4,
    tasteRating: 4,
    suggestions: '',
  });

  const [menuForm, setMenuForm] = useState({
    day: 'Monday',
    mealType: 'Lunch',
    items: '',
    timings: '12:30 PM - 02:30 PM',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/services/mess');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFeedback = async (e) => {
    e.preventDefault();
    await api.post('/services/mess/feedback', fb);
    addToast({ title: 'Mess feedback submitted', type: 'success' });
    setFb({ ...fb, suggestions: '' });
    load();
  };

  const handleMenuSave = async (e) => {
    e.preventDefault();
    await api.put('/services/mess/menu', {
      ...menuForm,
      items: menuForm.items.split(',').map((s) => s.trim()).filter(Boolean),
    });
    addToast({ title: 'Mess menu updated', type: 'success' });
    load();
  };

  if (loading || !data) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mess Menu & Food Feedback"
        subtitle="Check daily mess menus, rate food quality & hygiene, and share suggestions."
        actions={
          <Link
            to="/submit-complaint"
            state={{ prefill: { category: 'Mess / Food Quality', title: 'Mess Quality Issue: ' } }}
            className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
          >
            Report Food Issue
          </Link>
        }
      />

      {/* Analytics Cards */}
      {data.analytics?.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {data.analytics.map((a) => (
            <div key={a._id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <p className="text-xs font-bold text-indigo-600 uppercase">{a._id}</p>
              <p className="text-xl font-bold text-slate-900 mt-1">
                {Number(a.avgQuality || 0).toFixed(1)} / 5
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Hygiene {Number(a.avgHygiene).toFixed(1)} • Taste {Number(a.avgTaste).toFixed(1)} ({a.count} votes)
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Menu Display */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-indigo-600" /> Mess Menu
          </h2>
          {data.menus?.length === 0 ? (
            <p className="text-xs text-slate-500">No mess menu entries configured yet.</p>
          ) : (
            <div className="space-y-3">
              {data.menus.map((m) => (
                <div key={m._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{m.day} • {m.mealType}</span>
                    <span className="text-indigo-600">{m.timings}</span>
                  </div>
                  <p className="text-slate-600 mt-1">{(m.items || []).join(', ')}</p>
                </div>
              ))}
            </div>
          )}

          {user?.role === 'admin' && (
            <form onSubmit={handleMenuSave} className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs">
              <select value={menuForm.day} onChange={(e) => setMenuForm({ ...menuForm, day: e.target.value })} className="px-3 py-2 rounded-xl border bg-white">
                {ALL_DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={menuForm.mealType} onChange={(e) => setMenuForm({ ...menuForm, mealType: e.target.value })} className="px-3 py-2 rounded-xl border bg-white">
                {MEAL_TYPES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <input required placeholder="Items (comma separated)" value={menuForm.items} onChange={(e) => setMenuForm({ ...menuForm, items: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border" />
              <input required placeholder="Timings" value={menuForm.timings} onChange={(e) => setMenuForm({ ...menuForm, timings: e.target.value })} className="px-3 py-2 rounded-xl border" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
                Save Menu Slot
              </button>
            </form>
          )}
        </div>

        {/* Daily Feedback Form */}
        <form onSubmit={handleFeedback} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500" /> Submit Daily Meal Feedback
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Meal</label>
              <select value={fb.mealType} onChange={(e) => setFb({ ...fb, mealType: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white">
                {MEAL_TYPES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            {[
              ['foodQualityRating', 'Food Quality (1-5)'],
              ['hygieneRating', 'Hygiene (1-5)'],
              ['tasteRating', 'Taste (1-5)'],
            ].map(([k, label]) => (
              <div key={k}>
                <label className="block font-semibold text-slate-700 mb-1">{label}</label>
                <select value={fb[k]} onChange={(e) => setFb({ ...fb, [k]: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border bg-white">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
            ))}
          </div>
          <textarea
            rows={3}
            placeholder="Any suggestions for menu or hygiene improvements?"
            value={fb.suggestions}
            onChange={(e) => setFb({ ...fb, suggestions: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
            Submit Mess Rating
          </button>
        </form>
      </div>
    </div>
  );
}
