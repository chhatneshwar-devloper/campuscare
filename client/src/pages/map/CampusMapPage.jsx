import { useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Building2, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES } from '../../constants/domain';
import { LoadingSpinner, PageHeader, StatusBadge } from '../../components/common/UI';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function CampusMapPage() {
  const [locations, setLocations] = useState([]);
  const [issues, setIssues] = useState([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMap = async () => {
    setLoading(true);
    try {
      const [locRes, issueRes] = await Promise.all([
        api.get('/admin/locations'),
        api.get('/complaints/map', { params: { category: category || undefined } }),
      ]);
      setLocations(locRes.data.locations || []);
      setIssues(issueRes.data.issues || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMap();
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-0 py-4 space-y-6">
      <PageHeader
        title="Campus Problem Map"
        subtitle="Interactive OpenStreetMap view of campus buildings and non-sensitive reported issues."
        actions={
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.filter(
              (c) => !['Ragging / Harassment', 'Security Issues', 'Faculty-Related Issues'].includes(c)
            ).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        }
      />

      <div className="bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-700 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0" />
        <span>
          Privacy Guard: Anonymous complaints and sensitive reports (Ragging/Harassment, Security, Faculty)
          are automatically excluded from the public map.
        </span>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading campus map..." />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm h-[520px]">
            <MapContainer center={[28.545, 77.1926]} zoom={16} className="h-full w-full">
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {locations.map((loc) => (
                <Marker key={loc._id} position={[loc.coordinates.lat, loc.coordinates.lng]}>
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">{loc.name}</p>
                      <p className="text-slate-600">{loc.type} • {loc.code}</p>
                      <p className="mt-1">{loc.description}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {issues.map((issue) => (
                <CircleMarker
                  key={issue._id}
                  center={[issue.coordinates.lat, issue.coordinates.lng]}
                  radius={10}
                  pathOptions={{
                    color: issue.status === 'Resolved' ? '#10b981' : '#ef4444',
                    fillColor: issue.status === 'Resolved' ? '#10b981' : '#ef4444',
                    fillOpacity: 0.65,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 max-w-xs">
                      <p className="font-mono font-bold text-indigo-700">{issue.trackingId}</p>
                      <p className="font-bold text-slate-900">{issue.title}</p>
                      <p className="text-slate-600">{issue.category} • {issue.status}</p>
                      <p className="text-slate-500">{issue.building} {issue.floorRoom}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex flex-col max-h-[520px]">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <MapPin className="w-4 h-4 text-rose-600" /> Reported Issues ({issues.length})
            </h2>
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {issues.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No mapped issues for this filter.</p>
              ) : (
                issues.map((i) => (
                  <div key={i._id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-indigo-600">{i.trackingId}</span>
                      <StatusBadge status={i.status} />
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{i.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {i.category} • {i.building || 'Campus'}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Configured Buildings ({locations.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {locations.map((l) => (
                  <span key={l._id} className="px-2 py-0.5 rounded-lg bg-slate-100 text-[11px] text-slate-700">
                    {l.code}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
