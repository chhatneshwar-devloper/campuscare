import { useEffect, useState } from 'react';
import { Building2, MapPin, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { PageHeader } from '../../components/common/UI';

export default function AdminCampusPage() {
  const { addToast } = useSocket();
  const [departments, setDepartments] = useState([]);
  const [locations, setLocations] = useState([]);

  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
    contactEmail: '',
    defaultSlaHours: 48,
  });

  const [locForm, setLocForm] = useState({
    name: '',
    code: '',
    type: 'Academic',
    building: '',
    description: '',
    lat: 28.545,
    lng: 77.1926,
  });

  const load = async () => {
    const [dRes, lRes] = await Promise.all([
      api.get('/admin/departments'),
      api.get('/admin/locations'),
    ]);
    setDepartments(dRes.data.departments || []);
    setLocations(lRes.data.locations || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddDept = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/departments', deptForm);
      addToast({ title: 'Department added', type: 'success' });
      setDeptForm({ name: '', code: '', description: '', contactEmail: '', defaultSlaHours: 48 });
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleAddLoc = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/locations', {
        ...locForm,
        coordinates: { lat: Number(locForm.lat), lng: Number(locForm.lng) },
      });
      addToast({ title: 'Campus Location added', type: 'success' });
      setLocForm({
        name: '',
        code: '',
        type: 'Academic',
        building: '',
        description: '',
        lat: 28.545,
        lng: 77.1926,
      });
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleDeleteLoc = async (id) => {
    await api.delete(`/admin/locations/${id}`);
    load();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Departments & Campus Map Locations"
        subtitle="Configure campus departments, default SLA hours, and building coordinates."
      />

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Departments */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" /> Departments
          </h2>
          <form onSubmit={handleAddDept} className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Department Name"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Code (e.g. CIVL)"
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
            />
            <input
              placeholder="Contact Email"
              value={deptForm.contactEmail}
              onChange={(e) => setDeptForm({ ...deptForm, contactEmail: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="SLA Hours"
              value={deptForm.defaultSlaHours}
              onChange={(e) => setDeptForm({ ...deptForm, defaultSlaHours: Number(e.target.value) })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Add Department
            </button>
          </form>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {departments.map((d) => (
              <div key={d._id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    {d.name} <span className="text-slate-400">({d.code})</span>
                  </p>
                  <p className="text-slate-500">{d.contactEmail || 'No email'}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                  SLA: {d.defaultSlaHours}h
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Campus Locations */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" /> Campus Buildings & Map Pins
          </h2>
          <form onSubmit={handleAddLoc} className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Building / Location Name"
              value={locForm.name}
              onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Code (e.g. BLK-C)"
              value={locForm.code}
              onChange={(e) => setLocForm({ ...locForm, code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
            />
            <input
              required
              placeholder="Building Name"
              value={locForm.building}
              onChange={(e) => setLocForm({ ...locForm, building: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={locForm.type}
              onChange={(e) => setLocForm({ ...locForm, type: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {['Academic', 'Hostel', 'Library', 'Sports', 'Utility', 'Transport', 'Admin', 'Medical'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.0001"
              placeholder="Latitude"
              value={locForm.lat}
              onChange={(e) => setLocForm({ ...locForm, lat: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              step="0.0001"
              placeholder="Longitude"
              value={locForm.lng}
              onChange={(e) => setLocForm({ ...locForm, lng: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              Add Map Building
            </button>
          </form>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {locations.map((l) => (
              <div key={l._id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    {l.name} ({l.code})
                  </p>
                  <p className="text-slate-500">
                    {l.type} • {l.coordinates?.lat}, {l.coordinates?.lng}
                  </p>
                </div>
                <button onClick={() => handleDeleteLoc(l._id)} className="text-rose-500 hover:text-rose-700 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
