import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Phone, BedDouble } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function HostelPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/services/hostels')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel Services"
        subtitle="View your assigned hostel details, warden contacts, and raise hostel-specific requests."
        actions={
          <Link
            to="/submit-complaint"
            state={{ prefill: { category: 'Hostel Problems', title: 'Hostel Issue: ' } }}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Submit Hostel Complaint
          </Link>
        }
      />

      {user?.role === 'student' ? (
        !data?.hostel ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
            {data?.message || 'No hostel is assigned to your student profile.'}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                <Building2 className="w-5 h-5" /> {data.hostel.name} ({data.hostel.code})
              </div>
              <p className="text-xs text-slate-500">{data.hostel.type} Hostel • {data.hostel.address}</p>
              <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                <p><strong>Warden:</strong> {data.hostel.wardenName}</p>
                <p className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" /> {data.hostel.wardenPhone}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {(data.hostel.facilities || []).map((f) => (
                  <span key={f} className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] text-slate-700">
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-purple-600 font-bold text-sm">
                <BedDouble className="w-5 h-5" /> Assigned Room Details
              </div>
              {data.room ? (
                <div className="text-xs space-y-2">
                  <p className="text-lg font-bold text-slate-900">Room {data.room.roomNumber}</p>
                  <p className="text-slate-600">Floor: {data.room.floor} • Capacity: {data.room.capacity}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.room.amenities || []).map((a) => (
                      <span key={a} className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[11px]">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Room allocation details are pending.</p>
              )}
            </div>
          </div>
        )
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {(data?.hostels || []).map((h) => (
            <div key={h._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">{h.name} ({h.code})</h3>
              <p className="text-xs text-slate-500 mt-1">
                {h.type} • Warden: {h.wardenName} ({h.wardenPhone})
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Quick Hostel Service Categories */}
      <div className="grid sm:grid-cols-4 gap-3">
        {['Drinking Water', 'Electricity Problems', 'Washroom / Sanitation', 'Security Issues'].map((cat) => (
          <Link
            key={cat}
            to="/submit-complaint"
            state={{ prefill: { category: cat, title: `Hostel ${cat}: ` } }}
            className="bg-white rounded-2xl border border-slate-200 p-4 text-center text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:text-indigo-700"
          >
            Report {cat}
          </Link>
        ))}
      </div>
    </div>
  );
}
