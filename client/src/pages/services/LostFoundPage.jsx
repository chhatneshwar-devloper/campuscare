import { useEffect, useState } from 'react';
import { PackageSearch, Plus, Search, ShieldCheck, Check, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/common/UI';

const CATEGORIES = ['Electronics', 'ID / Documents', 'Books / Stationery', 'Wallet / Keys', 'Clothing', 'Accessories', 'Other'];

export default function LostFoundPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    type: 'lost',
    itemName: '',
    description: '',
    category: 'Electronics',
    location: '',
    itemDate: new Date().toISOString().slice(0, 10),
    contactMethod: 'Security Desk',
  });
  const [imageFile, setImageFile] = useState(null);

  const [claimItem, setClaimItem] = useState(null);
  const [claimForm, setClaimForm] = useState({ message: '', verificationDetail: '' });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/lost-found', {
        params: {
          type: typeFilter || undefined,
          category: categoryFilter || undefined,
          search: search || undefined,
        },
      });
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [typeFilter, categoryFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (imageFile) fd.append('image', imageFile);
    try {
      await api.post('/services/lost-found', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast({ title: 'Item Posted', type: 'success' });
      setShowForm(false);
      setImageFile(null);
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/services/lost-found/${claimItem._id}/claims`, claimForm);
      addToast({ title: 'Claim submitted for verification', type: 'success' });
      setClaimItem(null);
      setClaimForm({ message: '', verificationDetail: '' });
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleClaimAction = async (itemId, claimId, claimAction) => {
    await api.patch(`/services/lost-found/${itemId}`, { claimId, claimAction });
    addToast({ title: `Claim ${claimAction}`, type: 'info' });
    load();
  };

  const handleStatusChange = async (itemId, status) => {
    await api.patch(`/services/lost-found/${itemId}`, { status });
    addToast({ title: `Marked as ${status}`, type: 'success' });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Lost & Found"
        subtitle="Report lost belongings or help return found items safely through verified claims."
        actions={
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> Post Lost / Found Item
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 grid sm:grid-cols-2 gap-4 shadow-sm">
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="lost">Lost Item</option>
            <option value="found">Found Item</option>
          </select>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            required
            placeholder="Item Name (e.g. Black Casio Calculator)"
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            placeholder="Location (e.g. Library 1st Floor)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="date"
            value={form.itemDate}
            onChange={(e) => setForm({ ...form, itemDate: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.contactMethod}
            onChange={(e) => setForm({ ...form, contactMethod: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="Security Desk">Handover at Security Desk</option>
            <option value="Student Welfare Office">Student Welfare Office</option>
            <option value="Platform Relay">Platform Claim Verification</option>
          </select>
          <textarea
            required
            rows={2}
            placeholder="Describe distinguishing marks (avoid exposing sensitive ID numbers publicly)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="text-xs" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Publish Item
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <form
        onSubmit={(e) => { e.preventDefault(); load(); }}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-4 gap-3"
      >
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lost or found items..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="">Lost & Found</option>
          <option value="lost">Lost Only</option>
          <option value="found">Found Only</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState icon={PackageSearch} title="No items found" description="No lost or found posts match your search." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const isOwnerOrAdmin = item.postedBy?._id === user?._id || user?.role === 'admin';
            return (
              <div key={item._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                      item.type === 'lost' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {item.type}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      {item.status}
                    </span>
                  </div>
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.itemName} className="w-full h-36 object-cover rounded-xl" />
                  )}
                  <h3 className="text-base font-bold text-slate-900">{item.itemName}</h3>
                  <p className="text-xs text-slate-600">{item.description}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.category} • {item.location} • {new Date(item.itemDate).toLocaleDateString()}
                  </p>
                  <p className="text-[11px] text-indigo-600 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verification via {item.contactMethod}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {item.status === 'Open' && item.postedBy?._id !== user?._id && (
                    <button
                      onClick={() => setClaimItem(item)}
                      className="w-full py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                    >
                      Submit Claim / Found Info
                    </button>
                  )}

                  {isOwnerOrAdmin && item.status !== 'Returned' && (
                    <button
                      onClick={() => handleStatusChange(item._id, 'Returned')}
                      className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                    >
                      Mark as Returned
                    </button>
                  )}

                  {isOwnerOrAdmin && item.claims?.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-700">Claims ({item.claims.length}):</p>
                      {item.claims.map((cl) => (
                        <div key={cl._id} className="p-2 rounded-xl bg-slate-50 text-[11px] space-y-1">
                          <p className="font-semibold">{cl.claimant?.fullName || 'Student'} ({cl.status})</p>
                          <p className="text-slate-600">Proof: {cl.verificationDetail}</p>
                          {cl.status === 'pending' && (
                            <div className="flex gap-1.5 pt-1">
                              <button
                                onClick={() => handleClaimAction(item._id, cl._id, 'approved')}
                                className="px-2 py-1 rounded bg-emerald-600 text-white inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                              <button
                                onClick={() => handleClaimAction(item._id, cl._id, 'rejected')}
                                className="px-2 py-1 rounded bg-rose-600 text-white inline-flex items-center gap-1"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {claimItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleClaimSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Claim "{claimItem.itemName}"</h3>
            <p className="text-xs text-slate-500">
              Provide proof of ownership or specific identifying details to verify your claim.
            </p>
            <input
              required
              placeholder="Short message"
              value={claimForm.message}
              onChange={(e) => setClaimForm({ ...claimForm, message: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Verification detail (e.g. serial number, sticker, contents inside)"
              value={claimForm.verificationDetail}
              onChange={(e) => setClaimForm({ ...claimForm, verificationDetail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setClaimItem(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                Submit Claim
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
