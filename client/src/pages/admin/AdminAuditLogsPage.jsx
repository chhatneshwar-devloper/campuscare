import { useEffect, useState } from 'react';
import api from '../../services/api';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then((res) => setLogs(res.data.logs || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Security & Administrative Audit Logs"
        subtitle="Immutable trail of logins, complaint assignments, status changes, exports, and configuration edits."
      />
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {l.actorEmail} ({l.actorRole})
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-indigo-700">{l.action}</td>
                <td className="px-4 py-3 text-slate-600">{l.entityType}</td>
                <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
                  {JSON.stringify(l.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
