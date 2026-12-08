import { useEffect, useState } from 'react';
import { UserPlus, Shield, CheckCircle, Ban } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function AdminUsersPage() {
  const { addToast } = useSocket();
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'staff',
    employeeId: '',
    department: '',
    designation: '',
    phoneNumber: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, dRes] = await Promise.all([
        api.get('/admin/users', { params: { role: roleFilter || undefined } }),
        api.get('/admin/departments'),
      ]);
      setUsers(uRes.data.users || []);
      setDepartments(dRes.data.departments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      addToast({ title: 'Account Created', type: 'success' });
      setForm({
        fullName: '',
        email: '',
        password: '',
        role: 'staff',
        employeeId: '',
        department: '',
        designation: '',
        phoneNumber: '',
      });
      load();
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message, type: 'error' });
    }
  };

  const toggleActive = async (user) => {
    await api.patch(`/admin/users/${user._id}`, { isActive: !user.isActive });
    addToast({ title: user.isActive ? 'Account Deactivated' : 'Account Activated', type: 'info' });
    load();
  };

  const toggleSensitivePerm = async (user) => {
    await api.patch(`/admin/users/${user._id}`, {
      permissions: {
        ...user.permissions,
        canViewSensitiveComplaints: !user.permissions?.canViewSensitiveComplaints,
      },
    });
    addToast({ title: 'Permissions Updated', type: 'success' });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Students, Staff & Permissions"
        subtitle="Create department staff accounts, review student accounts, and configure access permissions."
      />

      {/* Create Staff/User Form */}
      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-indigo-600" /> Provision Staff / Admin Account
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Temporary Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="staff">Department Staff</option>
            <option value="admin">Administrator</option>
            <option value="student">Student</option>
          </select>
          <input
            placeholder="Employee / Student ID"
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </select>
          <input
            placeholder="Designation (e.g. Lab Engineer)"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            placeholder="Phone Number"
            value={form.phoneNumber}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Create Account
          </button>
        </div>
      </form>

      <div className="flex gap-2">
        {['', 'student', 'staff', 'admin'].map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize ${
              roleFilter === r ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {r || 'All Users'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">ID & Dept</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5 capitalize font-medium text-xs">{u.role}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {u.studentId || u.employeeId || '-'} • {u.department?.name || u.departmentName || '-'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    {u.role === 'staff' && (
                      <button
                        onClick={() => toggleSensitivePerm(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                          u.permissions?.canViewSensitiveComplaints
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {u.permissions?.canViewSensitiveComplaints ? 'Sensitive Access' : 'Grant Sensitive'}
                      </button>
                    )}
                    <button
                      onClick={() => toggleActive(u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        u.isActive ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {u.isActive ? <Ban className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
