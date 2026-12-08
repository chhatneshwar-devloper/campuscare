import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchCheck, Loader2, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { PageHeader } from '../../components/common/UI';

export default function TrackComplaintPage() {
  const [trackingId, setTrackingId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackingId.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/complaints/${encodeURIComponent(trackingId.trim())}`);
      navigate(`/complaints/${data.complaint._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Complaint not found or you do not have permission to view this tracking ID.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader
        title="Track Complaint"
        subtitle="Enter your unique CampusCare Tracking ID (e.g. CC-2026-0001) to view real-time progress."
      />

      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchCheck className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
            <input
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="Enter Tracking ID (e.g. CC-2026-0001)"
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm uppercase font-mono outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Track Status
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
