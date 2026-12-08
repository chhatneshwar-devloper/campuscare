import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  SearchCheck,
  Sparkles,
  MapPin,
  PackageSearch,
  Megaphone,
  CalendarDays,
  BookOpen,
  Building2,
  UtensilsCrossed,
  Bus,
  Wrench,
  PhoneCall,
  Bell,
  UserCircle,
  HelpCircle,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Users,
  BarChart3,
  FileText,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/submit-complaint', label: 'Submit Complaint', icon: FilePlus2 },
  { to: '/my-complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/track-complaint', label: 'Track Complaint', icon: SearchCheck },
  { to: '/ai-assistant', label: 'AI Complaint Assistant', icon: Sparkles },
  { to: '/campus-map', label: 'Campus Problem Map', icon: MapPin },
  { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch },
  { to: '/announcements', label: 'Campus Announcements', icon: Megaphone },
  { to: '/timetable', label: 'Class Timetable', icon: CalendarDays },
  { to: '/library', label: 'Library Services', icon: BookOpen },
  { to: '/hostel', label: 'Hostel Services', icon: Building2 },
  { to: '/mess', label: 'Mess Feedback', icon: UtensilsCrossed },
  { to: '/transport', label: 'Bus Services', icon: Bus },
  { to: '/maintenance', label: 'Maintenance Requests', icon: Wrench },
  { to: '/emergency', label: 'Emergency Contacts', icon: PhoneCall },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
];

const STAFF_NAV = [
  { to: '/staff', label: 'Staff Workspace', icon: LayoutDashboard, end: true },
  { to: '/campus-map', label: 'Campus Problem Map', icon: MapPin },
  { to: '/maintenance', label: 'Maintenance Queue', icon: Wrench },
  { to: '/library', label: 'Library Circulation', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin Analytics', icon: BarChart3, end: true },
  { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList },
  { to: '/admin/users', label: 'Users & Staff', icon: Users },
  { to: '/admin/campus', label: 'Campus & Services', icon: Building2 },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
  { to: '/campus-map', label: 'Campus Map', icon: MapPin },
  { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/timetable', label: 'Timetables', icon: CalendarDays },
  { to: '/library', label: 'Library Admin', icon: BookOpen },
  { to: '/mess', label: 'Mess & Menu', icon: UtensilsCrossed },
  { to: '/transport', label: 'Transport Routes', icon: Bus },
  { to: '/emergency', label: 'Emergency Contacts', icon: PhoneCall },
  { to: '/settings', label: 'Settings & SLA', icon: Settings },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const navItems =
    user?.role === 'admin' ? ADMIN_NAV : user?.role === 'staff' ? STAFF_NAV : STUDENT_NAV;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '270px' }}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight block leading-none">CampusCare</span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-indigo-600">
                {user?.role} Portal
              </span>
            </div>
          </Link>
          <button
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-600 text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 shrink-0">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-slate-50 mb-2">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0 overflow-hidden">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
              ) : (
                user?.fullName?.charAt(0)?.toUpperCase() || 'U'
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-slate-500">
                {user?.departmentName || user?.designation || 'CampusCare Digital Assistance'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'student' && (
              <Link
                to="/submit-complaint"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                <FilePlus2 className="w-4 h-4" />
                New Complaint
              </Link>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Notifications</span>
                    <button
                      onClick={() => markAllRead()}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          onClick={async () => {
                            if (!n.isRead) await markAsRead(n._id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`p-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                            !n.isRead ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-indigo-600 bg-slate-50 hover:bg-slate-100 border-t border-slate-100"
                  >
                    View All Notifications
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/settings"
              className="p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
