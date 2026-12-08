import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">CampusCare</span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                Smart Grievance Portal
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 whitespace-nowrap">
            <Link to="/" className="hover:text-indigo-600 transition-colors">Home</Link>
            <Link to="/features" className="hover:text-indigo-600 transition-colors">Features</Link>
            <Link to="/about" className="hover:text-indigo-600 transition-colors">About</Link>
            <Link to="/campus-map" className="hover:text-indigo-600 transition-colors">Campus Map</Link>
            <Link to="/emergency" className="hover:text-rose-600 transition-colors">Emergency Help</Link>
          </nav>

          <div className="hidden lg:flex items-center gap-3 whitespace-nowrap">
            {user ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Student Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <Link to="/" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Home</Link>
            <Link to="/features" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Features</Link>
            <Link to="/about" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">About</Link>
            <Link to="/campus-map" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Campus Map</Link>
            <Link to="/emergency" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium text-rose-600">Emergency Help</Link>
            <div className="pt-2 flex gap-2">
              {user ? (
                <Link to={dashboardPath} onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Log in</Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Sign Up</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-400 py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              CampusCare
            </div>
            <p className="text-xs mt-1 text-slate-400">
              Smart Student Complaint & Campus Assistance Management System.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs">
            <Link to="/features" className="hover:text-white">Features</Link>
            <Link to="/about" className="hover:text-white">About & Privacy</Link>
            <Link to="/emergency" className="hover:text-white">Emergency Contacts</Link>
            <Link to="/login" className="hover:text-white">Portal Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
