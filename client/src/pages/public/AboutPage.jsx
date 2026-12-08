import { Lock, ShieldAlert, CheckCircle2, Database } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">About CampusCare</h1>
        <p className="text-slate-600 mt-3 leading-relaxed">
          CampusCare is a full-stack Smart Student Complaint & Campus Assistance Management System
          designed to replace scattered emails, paper registers, and unmonitored grievance boxes with
          a structured, accountable, and responsive digital platform.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Anonymous Complaint Privacy Policy</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            When a student toggles <strong>Anonymous Complaint</strong>, their name, roll number, and
            email are masked from ordinary staff views and never exposed in public or map endpoints.
            However, because CampusCare requires authenticated login to prevent spam and enable tracking,
            authorized administrators retain restricted audit access for legal or safety compliance.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Sensitive Grievance Protection</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Reports categorized under <strong>Ragging / Harassment</strong>, <strong>Security Issues</strong>,
            or <strong>Faculty-Related Issues</strong> are automatically flagged as sensitive, excluded
            from the public Campus Problem Map, and restricted strictly to authorized Grievance Cell
            personnel and Administrators.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Responsible AI Usage</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            The AI Complaint Assistant helps students write clearer complaints in English or Hindi,
            suggests categories, and detects duplicates. Personal email and phone patterns are redacted
            before external AI processing, consent is requested, and AI never auto-rejects complaints.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Verified Real-Time Persistence</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            All complaints, status timelines, SLA deadlines, library availability, bus schedules,
            and campus services are backed by MongoDB collections, REST APIs, and Socket.IO events.
          </p>
        </div>
      </div>
    </div>
  );
}
