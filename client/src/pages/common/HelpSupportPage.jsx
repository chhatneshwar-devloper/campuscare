import { Link } from 'react-router-dom';
import { HelpCircle, Sparkles, PhoneCall, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/UI';

export default function HelpSupportPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Help & Support"
        subtitle="Guidance on submitting, tracking, and escalating campus complaints."
      />

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <HelpCircle className="w-6 h-6 text-indigo-600" />
          <h3 className="font-bold text-slate-900">How SLA Deadlines & Escalations Work</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every complaint receives a priority-based SLA deadline (Critical: 6h, High: 24h, Medium: 72h, Low: 120h).
            If a ticket passes its deadline unresolved, CampusCare automatically flags it overdue and escalates it to administrators.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <h3 className="font-bold text-slate-900">Anonymous & Sensitive Reporting</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Toggle Anonymous on the complaint form to hide your identity from ordinary staff views.
            Harassment/Ragging complaints are hidden from public maps and restricted to Grievance Cell officials.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900">Need help drafting your complaint?</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Try the AI Complaint Assistant in English or Hindi, or view Emergency Contacts for urgent issues.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/ai-assistant"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4" /> AI Assistant
          </Link>
          <Link
            to="/emergency"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold"
          >
            <PhoneCall className="w-4 h-4" /> Emergency Contacts
          </Link>
        </div>
      </div>
    </div>
  );
}
