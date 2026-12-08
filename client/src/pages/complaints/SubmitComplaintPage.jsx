import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FilePlus2,
  Sparkles,
  AlertTriangle,
  Loader2,
  Upload,
  Lock,
  CopyCheck,
  MapPin,
} from 'lucide-react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES, PRIORITIES } from '../../constants/domain';
import { useSocket } from '../../context/SocketContext';
import { PageHeader, StatusBadge } from '../../components/common/UI';

// Fix default Leaflet marker icon in Vite bundles
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const schema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(15, 'Description must be at least 15 characters'),
  category: z.string().min(1, 'Category is required'),
  subcategory: z.string().optional(),
  department: z.string().optional(),
  building: z.string().optional(),
  floorRoom: z.string().optional(),
  locationText: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  isAnonymous: z.boolean().optional(),
});

function LocationPickerMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return position ? <Marker position={[position.lat, position.lng]} /> : null;
}

export default function SubmitComplaintPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useSocket();
  const prefill = location.state?.prefill || null;

  const [departments, setDepartments] = useState([]);
  const [files, setFiles] = useState([]);
  const [coordinates, setCoordinates] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [checkingDupes, setCheckingDupes] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: prefill?.title || '',
      description: prefill?.description || '',
      category: prefill?.category || COMPLAINT_CATEGORIES[0],
      priority: prefill?.priority || 'Medium',
      isAnonymous: false,
    },
  });

  const watchedTitle = watch('title');
  const watchedDesc = watch('description');
  const watchedCategory = watch('category');
  const watchedBuilding = watch('building');
  const watchedAnon = watch('isAnonymous');

  useEffect(() => {
    api.get('/admin/departments').then((res) => setDepartments(res.data.departments || [])).catch(() => {});
  }, []);

  const runDuplicateCheck = async () => {
    if (!watchedTitle && !watchedDesc) return;
    setCheckingDupes(true);
    try {
      const { data } = await api.post('/ai/duplicate-check', {
        title: watchedTitle,
        description: watchedDesc,
        category: watchedCategory,
        building: watchedBuilding,
      });
      setDuplicates(data.matches || []);
    } catch {
      // ignore
    } finally {
      setCheckingDupes(false);
    }
  };

  const handleQuickAIDraft = async () => {
    const rawText = watchedDesc || watchedTitle;
    if (!rawText || rawText.trim().length < 5) {
      addToast({ title: 'Enter a brief problem note first', type: 'warning' });
      return;
    }
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/complaint-assistant', {
        prompt: rawText,
        language: 'en',
        consent: true,
      });
      if (data.suggestedTitle) setValue('title', data.suggestedTitle);
      if (data.improvedDescription) setValue('description', data.improvedDescription);
      if (data.suggestedCategory) setValue('category', data.suggestedCategory);
      if (data.suggestedPriority) setValue('priority', data.suggestedPriority);
      addToast({
        title: data.isLiveAI ? 'AI Draft Ready' : 'Smart Assistant Draft Ready (Fallback)',
        message: 'Review the suggested fields before submitting.',
        type: 'success',
      });
    } catch (err) {
      addToast({ title: 'AI Assistant Error', message: err.response?.data?.message, type: 'error' });
    } finally {
      setAiLoading(false);
    }
  };

  const handleJoinExisting = async (complaintId) => {
    try {
      const { data } = await api.post(`/complaints/${complaintId}/support`);
      addToast({
        title: 'Joined Existing Complaint',
        message: `You will now receive updates for ${data.trackingId}.`,
        type: 'success',
      });
      navigate(`/complaints/${complaintId}`);
    } catch (err) {
      addToast({
        title: 'Could not join complaint',
        message: err.response?.data?.message || 'Error',
        type: 'error',
      });
    }
  };

  const onSubmit = async (values) => {
    setError('');
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== null) formData.append(k, String(v));
      });
      if (coordinates) {
        formData.append('coordinates', JSON.stringify(coordinates));
      }
      for (const file of files) {
        formData.append('media', file);
      }

      const { data } = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      addToast({
        title: 'Complaint Submitted!',
        message: `Tracking ID: ${data.complaint.trackingId}`,
        type: 'success',
      });
      navigate(`/complaints/${data.complaint._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader
        title="Submit a Complaint"
        subtitle="Provide accurate details and location so the concerned campus team can resolve it quickly."
        actions={
          <button
            type="button"
            onClick={handleQuickAIDraft}
            disabled={aiLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Improve Draft with AI
          </button>
        }
      />

      {error && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Duplicate Detection Banner */}
      {duplicates.length > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <CopyCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-amber-900">
                Similar Active Complaints Found ({duplicates.length})
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                You can join an existing complaint to receive updates instead of creating a duplicate, or continue if your issue is distinct.
              </p>
              <div className="mt-3 space-y-2">
                {duplicates.map((d) => (
                  <div
                    key={d._id}
                    className="bg-white rounded-xl border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-indigo-600">{d.trackingId}</span>
                        <StatusBadge status={d.status} />
                        <span className="text-[11px] text-slate-500">
                          {Math.round(d.similarity * 100)}% match
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 mt-1">{d.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoinExisting(d._id)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 shrink-0"
                    >
                      Join Existing
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Complaint Title *</label>
            <input
              {...register('title')}
              onBlur={runDuplicateCheck}
              placeholder="e.g. Wi-Fi Router Not Working in Block A Lab 2"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {errors.title && <p className="text-xs text-rose-600 mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category *</label>
            <select
              {...register('category')}
              onChange={(e) => {
                setValue('category', e.target.value);
                runDuplicateCheck();
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subcategory (Optional)</label>
            <input
              {...register('subcategory')}
              placeholder="e.g. Water Cooler, Fan, Switchboard"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Department (Auto-routed if blank)</label>
            <select
              {...register('department')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="">Auto-route based on category</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority Level *</label>
            <select
              {...register('priority')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Building / Block</label>
            <input
              {...register('building')}
              onBlur={runDuplicateCheck}
              placeholder="e.g. Block A, Central Library, Aryabhatta Hostel"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Floor / Room Number</label>
            <input
              {...register('floorRoom')}
              placeholder="e.g. 2nd Floor / Room 204"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Specific Location Landmark</label>
            <input
              {...register('locationText')}
              placeholder="e.g. Near East Staircase Water Dispenser"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Detailed Description *</label>
              <button
                type="button"
                onClick={runDuplicateCheck}
                className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
              >
                {checkingDupes ? <Loader2 className="w-3 h-3 animate-spin" /> : <CopyCheck className="w-3 h-3" />}
                Check Similar Complaints
              </button>
            </div>
            <textarea
              rows={5}
              {...register('description')}
              onBlur={runDuplicateCheck}
              placeholder="Describe the issue clearly, when it started, and how it impacts students..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {errors.description && <p className="text-xs text-rose-600 mt-1">{errors.description.message}</p>}
          </div>
        </div>

        {/* Map Location Picker */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-indigo-600" /> Pin Location on Campus Map (Optional)
            </label>
            {coordinates && (
              <button
                type="button"
                onClick={() => setCoordinates(null)}
                className="text-xs text-rose-600 hover:underline"
              >
                Clear Pin ({coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)})
              </button>
            )}
          </div>
          <div className="h-52 rounded-2xl overflow-hidden border border-slate-200">
            <MapContainer center={[28.545, 77.1926]} zoom={16} className="h-full w-full">
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationPickerMarker position={coordinates} setPosition={setCoordinates} />
            </MapContainer>
          </div>
        </div>

        {/* Media Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Upload Images or Short Videos (Max 5 files, 15MB each)
          </label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-5 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
            <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
            <span className="text-xs font-medium text-slate-700">
              Click to select JPG, PNG, WEBP, MP4, WEBM, or PDF files
            </span>
            <input
              type="file"
              multiple
              accept="image/*,video/mp4,video/webm,application/pdf"
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
            />
          </label>
          {files.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {files.map((f, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700">
                  {f.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Anonymous Toggle */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-900">Submit Anonymously</span>
            </div>
            <input
              type="checkbox"
              {...register('isAnonymous')}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>
          <p className="text-xs text-slate-600">
            {watchedAnon
              ? 'Your name, roll number, and email will be hidden from standard staff views and excluded from the public campus map. Authorized administrators retain restricted access for accountability and safety compliance.'
              : 'Enable this to hide your identity from ordinary staff views. Note: CampusCare authenticates accounts to prevent abuse, so this provides staff-level anonymity rather than absolute anonymity.'}
          </p>
        </div>

        {watchedCategory === 'Ragging / Harassment' && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Sensitive Complaint Protection Active</p>
              <p className="mt-0.5">
                Ragging / Harassment reports are never displayed on the public Campus Map and are restricted to authorized Anti-Ragging & Grievance Cell officials and Administrators.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus2 className="w-4 h-4" />}
            Submit Complaint
          </button>
        </div>
      </form>
    </div>
  );
}
