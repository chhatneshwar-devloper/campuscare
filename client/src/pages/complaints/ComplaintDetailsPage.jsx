import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Building2,
  UserCheck,
  MessageSquarePlus,
  RotateCcw,
  Star,
  Sparkles,
  Lock,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { COMPLAINT_STATUSES, PRIORITIES } from '../../constants/domain';
import { LoadingSpinner, PriorityBadge, StatusBadge } from '../../components/common/UI';

const TIMELINE_STEPS = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useSocket();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment state
  const [comment, setComment] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Staff/Admin update state
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [estimatedResolutionAt, setEstimatedResolutionAt] = useState('');
  const [proofFiles, setProofFiles] = useState([]);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignPriority, setAssignPriority] = useState('');

  // Reopen & Feedback state
  const [reopenReason, setReopenReason] = useState('');
  const [fb, setFb] = useState({
    overallRating: 5,
    resolutionQuality: 5,
    staffBehaviour: 5,
    timeSatisfaction: 5,
    wasSolved: true,
    writtenFeedback: '',
  });
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadComplaint = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setComplaint(data.complaint);
      setHistory(data.history || []);
      setFeedbackList(data.feedback || []);
      setNewStatus(data.complaint.status);
      setAssignPriority(data.complaint.priority);
      setAssignStaffId(data.complaint.assignedStaff?._id || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaint();
    if (user?.role === 'admin') {
      api.get('/admin/users?role=staff').then((res) => setStaffList(res.data.users || [])).catch(() => {});
    }
  }, [id, user?.role]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/complaints/${complaint._id}/notes`, {
        note: comment,
        isInternal: isInternalNote,
      });
      setComment('');
      addToast({ title: 'Message added', type: 'success' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('status', newStatus);
      formData.append('note', statusNote);
      if (estimatedResolutionAt) formData.append('estimatedResolutionAt', estimatedResolutionAt);
      for (const f of proofFiles) formData.append('proof', f);

      await api.patch(`/complaints/${complaint._id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatusNote('');
      setProofFiles([]);
      addToast({ title: 'Status updated', type: 'success' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Update failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    setSubmitting(true);
    try {
      await api.patch(`/complaints/${complaint._id}/assign`, {
        staffId: assignStaffId || undefined,
        priority: assignPriority,
      });
      addToast({ title: 'Assignment updated', type: 'success' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptTask = async () => {
    setSubmitting(true);
    try {
      await api.patch(`/complaints/${complaint._id}/assign`, {
        staffId: user._id,
        note: 'Staff member accepted the complaint task.',
      });
      addToast({ title: 'Task accepted', type: 'success' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopen = async () => {
    setSubmitting(true);
    try {
      await api.post(`/complaints/${complaint._id}/reopen`, { reason: reopenReason });
      setReopenReason('');
      addToast({ title: 'Complaint Reopened', type: 'warning' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/complaints/${complaint._id}/feedback`, fb);
      addToast({ title: 'Feedback submitted!', type: 'success' });
      await loadComplaint();
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateAISummary = async () => {
    setAiSummaryLoading(true);
    try {
      const { data } = await api.post('/ai/summarize', { complaintId: complaint._id });
      setComplaint((prev) => ({ ...prev, aiSummary: data.summary }));
      addToast({ title: 'Summary generated', type: 'success' });
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message, type: 'error' });
    } finally {
      setAiSummaryLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading complaint details..." />;
  if (error || !complaint) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800 text-sm">
        {error || 'Complaint not found.'}
      </div>
    );
  }

  const isStaffOrAdmin = user?.role === 'staff' || user?.role === 'admin';
  const hasFeedbackForCycle = feedbackList.some(
    (item) => item.resolutionCycle === complaint.resolutionCycle
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">
              {complaint.trackingId}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {complaint.isAnonymous && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                <Lock className="w-3 h-3" /> Anonymous
              </span>
            )}
            {complaint.isOverdue && complaint.status !== 'Resolved' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                <AlertTriangle className="w-3 h-3" /> Overdue (L{complaint.escalationLevel})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            SLA Deadline: <strong>{new Date(complaint.deadlineAt).toLocaleString()}</strong>
          </p>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mt-3">{complaint.title}</h1>
        <p className="text-sm text-slate-700 mt-3 whitespace-pre-line leading-relaxed">
          {complaint.description}
        </p>

        {complaint.privacyNotice && (
          <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            {complaint.privacyNotice}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100 text-xs">
          <div>
            <p className="text-slate-400 font-medium">Category</p>
            <p className="font-semibold text-slate-800 mt-0.5">{complaint.category}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> Department & Location
            </p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {complaint.department?.name || 'Pending'} • {complaint.building || 'Campus'}{' '}
              {complaint.floorRoom ? `(${complaint.floorRoom})` : ''}
            </p>
          </div>
          <div>
            <p className="text-slate-400 font-medium flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5" /> Assigned Staff
            </p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {complaint.assignedStaff?.fullName || 'Not assigned yet'}
            </p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">Reporter</p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {complaint.reporter?.fullName || 'Student'}
            </p>
          </div>
        </div>

        {/* Visual Progress Stepper */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="grid grid-cols-4 gap-2">
            {TIMELINE_STEPS.map((step, idx) => {
              const stepIdx = TIMELINE_STEPS.indexOf(complaint.status);
              const reached =
                complaint.status === 'Resolved' ||
                (stepIdx >= 0 && idx <= stepIdx) ||
                (idx === 0 && Boolean(complaint.status));
              return (
                <div key={step} className="text-center">
                  <div
                    className={`h-2 rounded-full mb-1.5 ${
                      reached ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  />
                  <span className={`text-[11px] font-semibold ${reached ? 'text-indigo-700' : 'text-slate-400'}`}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Uploaded Media & Resolution Proof */}
        {(complaint.media?.length > 0 || complaint.resolutionProof?.length > 0) && (
          <div className="mt-6 pt-5 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
            {complaint.media?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Attached Evidence</p>
                <div className="flex flex-wrap gap-2">
                  {complaint.media.map((m, i) => (
                    <a
                      key={i}
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                    >
                      {m.originalName || `Attachment ${i + 1}`}
                    </a>
                  ))}
                </div>
              </div>
            )}
            {complaint.resolutionProof?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-2">Resolution Proof</p>
                <div className="flex flex-wrap gap-2">
                  {complaint.resolutionProof.map((m, i) => (
                    <a
                      key={i}
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      {m.originalName || `Proof ${i + 1}`}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Staff/Admin AI Summary & Action Controls */}
      {isStaffOrAdmin && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Update Status & Resolution</h2>
              <button
                type="button"
                onClick={handleGenerateAISummary}
                disabled={aiSummaryLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100"
              >
                {aiSummaryLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                AI Summary
              </button>
            </div>

            {complaint.aiSummary && (
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
                <strong>AI Staff Summary:</strong> {complaint.aiSummary}
              </div>
            )}

            <form onSubmit={handleStatusUpdate} className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Resolution Time</label>
                  <input
                    type="datetime-local"
                    value={estimatedResolutionAt}
                    onChange={(e) => setEstimatedResolutionAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student-Facing Resolution / Update Note
                </label>
                <textarea
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Describe action taken..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Upload Resolution Proof (Optional)
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setProofFiles(Array.from(e.target.files || []))}
                  className="text-xs text-slate-600"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                Save Status Update
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Task Assignment & Priority</h2>
            {user?.role === 'staff' && (
              <button
                type="button"
                onClick={handleAcceptTask}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                Accept & Assign to Myself
              </button>
            )}
            {user?.role === 'admin' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Staff Member</label>
                  <select
                    value={assignStaffId}
                    onChange={(e) => setAssignStaffId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Unassigned</option>
                    {staffList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.fullName} ({s.departmentName || 'Staff'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleAssign}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Apply Assignment
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Student Reopen & Feedback */}
      {user?.role === 'student' && complaint.status === 'Resolved' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {!hasFeedbackForCycle ? (
            <form onSubmit={handleFeedbackSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500" /> Resolution Feedback
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  ['overallRating', 'Overall Rating (1-5)'],
                  ['resolutionQuality', 'Resolution Quality (1-5)'],
                  ['staffBehaviour', 'Staff Behaviour (1-5)'],
                  ['timeSatisfaction', 'Time Satisfaction (1-5)'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold text-slate-700 mb-1">{label}</label>
                    <select
                      value={fb[key]}
                      onChange={(e) => setFb({ ...fb, [key]: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} Stars</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-slate-700">Was your problem actually solved?</span>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="radio"
                    checked={fb.wasSolved === true}
                    onChange={() => setFb({ ...fb, wasSolved: true })}
                  />
                  Yes
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="radio"
                    checked={fb.wasSolved === false}
                    onChange={() => setFb({ ...fb, wasSolved: false })}
                  />
                  No
                </label>
              </div>
              <textarea
                rows={2}
                value={fb.writtenFeedback}
                onChange={(e) => setFb({ ...fb, writtenFeedback: e.target.value })}
                placeholder="Share written feedback..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                Submit Feedback
              </button>
            </form>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-sm text-emerald-800 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-bold">Feedback Recorded</p>
                <p className="text-xs mt-0.5">Thank you for rating this resolution.</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-orange-600" /> Problem Not Resolved?
            </h2>
            <p className="text-xs text-slate-600">
              If the issue persists, you can reopen this complaint with an explanation.
            </p>
            <textarea
              rows={2}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Explain why the issue is still unresolved..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={handleReopen}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
            >
              Reopen Complaint
            </button>
          </div>
        </div>
      )}

      {/* Timeline & Communication */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-600" /> Status History & Communication
        </h2>

        <div className="space-y-4">
          {history.map((h) => (
            <div
              key={h._id}
              className={`p-4 rounded-2xl border ${
                h.isInternal ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">
                  {h.action.replace(/_/g, ' ')} {h.isInternal && '(Internal Staff Note)'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {new Date(h.createdAt).toLocaleString()}
                </span>
              </div>
              {h.note && <p className="text-sm text-slate-700 mt-1">{h.note}</p>}
              <p className="text-[11px] text-slate-500 mt-1">By: {h.actorLabel}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddNote} className="pt-4 border-t border-slate-100 space-y-3">
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add additional information or reply..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {isStaffOrAdmin ? (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isInternalNote}
                  onChange={(e) => setIsInternalNote(e.target.checked)}
                />
                Save as internal staff-only note (hidden from student)
              </label>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              <MessageSquarePlus className="w-4 h-4" /> Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
