import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Sparkles,
  MapPin,
  Clock,
  Bell,
  Lock,
  ArrowRight,
  CheckCircle2,
  Building2,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/80 via-white to-slate-50 pt-16 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Assisted Smart Campus Grievance & Assistance System
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Resolve Campus Issues Faster with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                Complete Transparency
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 mt-5 leading-relaxed">
              CampusCare unifies student complaint tracking, AI-powered Hindi/English drafting,
              interactive campus problem maps, SLA escalation, and everyday campus services in one
              modern platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20"
              >
                Register as Student <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-all"
              >
                Sign In to Portal
              </Link>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-sm hover:bg-rose-100 transition-all"
              >
                Emergency Help
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Live Workflow Snapshot
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  From Report to Verified Resolution
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                SLA Tracked
              </span>
            </div>

            {[
              {
                step: '1. Describe in English or Hindi',
                desc: 'AI Assistant drafts structured complaints, suggests departments, and checks duplicates.',
                icon: Sparkles,
                color: 'text-purple-600 bg-purple-50',
              },
              {
                step: '2. Privacy-Protected Routing',
                desc: 'Anonymous toggle masks identity from staff views; harassment reports get extra access locks.',
                icon: Lock,
                color: 'text-indigo-600 bg-indigo-50',
              },
              {
                step: '3. Automated Deadlines & Escalations',
                desc: 'Backend SLA monitor notifies staff before deadlines and escalates overdue tickets.',
                icon: Clock,
                color: 'text-amber-600 bg-amber-50',
              },
              {
                step: '4. Resolution Proof & Student Rating',
                desc: 'Staff upload proof photos; students verify and rate or reopen unresolved cases.',
                icon: CheckCircle2,
                color: 'text-emerald-600 bg-emerald-50',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="flex items-start gap-3.5 p-3 rounded-2xl bg-slate-50/80">
                  <div className={`p-2.5 rounded-xl shrink-0 ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.step}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Built for Every Campus Stakeholder</h2>
          <p className="text-sm text-slate-600 mt-2">
            Dedicated dashboards and role-based permissions for Students, Department Staff, and Administrators.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: 'Student Assistance Hub',
              desc: 'Submit complaints, track real-time timelines, check timetables, library availability, hostel & mess services, transport routes, and lost & found.',
              icon: Building2,
            },
            {
              title: 'Department Staff Portal',
              desc: 'Focused queue of department & assigned tasks, internal vs student-facing notes, resolution proof uploads, and SLA deadline tracking.',
              icon: Bell,
            },
            {
              title: 'Admin Command Center',
              desc: 'Live analytics charts, staff & department management, escalation controls, campus map pin management, CSV reports, and audit logs.',
              icon: ShieldCheck,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 bg-indigo-600 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <MapPin className="w-8 h-8 text-indigo-200 shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold">Explore Live Campus Problem Map</h3>
              <p className="text-sm text-indigo-100 mt-1">
                See reported campus infrastructure issues on an interactive OpenStreetMap view (sensitive reports are always kept private).
              </p>
            </div>
          </div>
          <Link
            to="/campus-map"
            className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 shrink-0"
          >
            Open Campus Map
          </Link>
        </div>
      </section>
    </div>
  );
}
