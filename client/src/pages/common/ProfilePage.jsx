import { useState } from 'react';
import { Camera, KeyRound, Save } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { PageHeader } from '../../components/common/UI';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useSocket();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    course: user?.course || '',
    semester: user?.semester || '',
    year: user?.year || '',
    section: user?.section || 'A',
    designation: user?.designation || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/auth/profile', profile);
      await refreshUser();
      addToast({ title: 'Profile Updated', type: 'success' });
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      await api.post('/auth/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      addToast({ title: 'Profile Picture Updated', type: 'success' });
    } catch (err) {
      addToast({ title: 'Upload Failed', message: err.response?.data?.message, type: 'error' });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      addToast({ title: 'Password Changed Successfully', type: 'success' });
    } catch (err) {
      addToast({ title: 'Password Change Failed', message: err.response?.data?.message, type: 'error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="My Profile" subtitle="Manage your personal information, avatar, and account password." />

      <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row items-center gap-6 shadow-sm">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-indigo-100 text-indigo-700 font-bold text-2xl flex items-center justify-center overflow-hidden">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
            ) : (
              user?.fullName?.charAt(0)?.toUpperCase()
            )}
          </div>
          <label className="absolute -bottom-1 -right-1 p-2 rounded-full bg-indigo-600 text-white cursor-pointer hover:bg-indigo-700 shadow">
            <Camera className="w-3.5 h-3.5" />
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </label>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{user?.fullName}</h2>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <div className="flex flex-wrap gap-2 mt-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold capitalize">
              Role: {user?.role}
            </span>
            {user?.studentId && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                Roll No: {user.studentId}
              </span>
            )}
            {user?.employeeId && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                Emp ID: {user.employeeId}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Edit Profile Details</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              value={profile.phoneNumber}
              onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {user?.role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                <input
                  value={profile.course}
                  onChange={(e) => setProfile({ ...profile, course: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
                <input
                  value={profile.semester}
                  onChange={(e) => setProfile({ ...profile, semester: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Save className="w-4 h-4" /> Save Profile
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-600" /> Change Password
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
