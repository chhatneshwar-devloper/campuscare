import { useEffect, useState } from 'react';
import { Settings, Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { PageHeader } from '../../components/common/UI';

export default function SettingsPage() {
  const { user, integrations, refreshUser } = useAuth();
  const { addToast } = useSocket();

  const [prefs, setPrefs] = useState({
    emailUpdates: user?.notificationPreferences?.emailUpdates ?? true,
    emailAnnouncements: user?.notificationPreferences?.emailAnnouncements ?? true,
    emailDeadlines: user?.notificationPreferences?.emailDeadlines ?? true,
  });

  const [systemSettings, setSystemSettings] = useState(null);

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/admin/settings').then((res) => setSystemSettings(res.data.settings)).catch(() => {});
    }
  }, [user?.role]);

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    await api.patch('/auth/profile', { notificationPreferences: prefs });
    await refreshUser();
    addToast({ title: 'Notification Preferences Saved', type: 'success' });
  };

  const handleSaveSystem = async (e) => {
    e.preventDefault();
    await api.patch('/admin/settings', systemSettings);
    addToast({ title: 'System Settings & SLA Rules Updated', type: 'success' });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Settings & Integrations"
        subtitle="Manage your notification preferences and review active external integration status."
      />

      {/* User Email Preferences */}
      <form onSubmit={handleSavePrefs} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Email Notification Preferences</h2>
        <div className="space-y-3 text-sm">
          {[
            ['emailUpdates', 'Complaint status updates & staff replies'],
            ['emailAnnouncements', 'Campus announcements & examination notices'],
            ['emailDeadlines', 'SLA deadline reminders & escalations'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 cursor-pointer">
              <span className="text-slate-700 font-medium">{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
          ))}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Save className="w-4 h-4" /> Save Preferences
        </button>
      </form>

      {/* Integration Status (Honest Reporting) */}
      {integrations && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">External Service Integration Status</h2>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            {Object.entries(integrations).map(([name, info]) => (
              <div key={name} className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold uppercase text-slate-800">{name}</span>
                  {info.configured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                </div>
                <p className="font-semibold text-slate-700">Mode: {info.mode}</p>
                <p className="text-slate-500 mt-1">{info.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin System & SLA Settings */}
      {user?.role === 'admin' && systemSettings && (
        <form onSubmit={handleSaveSystem} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-600" /> Website & SLA Escalation Configuration
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Institution Name</label>
              <input
                value={systemSettings.institutionName}
                onChange={(e) => setSystemSettings({ ...systemSettings, institutionName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Courses (comma separated)</label>
              <input
                value={(systemSettings.courses || []).join(', ')}
                onChange={(e) =>
                  setSystemSettings({
                    ...systemSettings,
                    courses: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            {['Critical', 'High', 'Medium', 'Low'].map((prio) => (
              <div key={prio}>
                <label className="block font-semibold text-slate-700 mb-1">{prio} Priority SLA (Hours)</label>
                <input
                  type="number"
                  min={1}
                  value={systemSettings.slaHoursByPriority?.[prio] || 24}
                  onChange={(e) =>
                    setSystemSettings({
                      ...systemSettings,
                      slaHoursByPriority: {
                        ...systemSettings.slaHoursByPriority,
                        [prio]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Save Admin Configuration
          </button>
        </form>
      )}
    </div>
  );
}
