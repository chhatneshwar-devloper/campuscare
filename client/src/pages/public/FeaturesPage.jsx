import {
  Sparkles,
  MapPin,
  Clock,
  Bell,
  PackageSearch,
  Megaphone,
  CalendarDays,
  BookOpen,
  Building2,
  UtensilsCrossed,
  Bus,
  Wrench,
  PhoneCall,
  BarChart3,
  CopyCheck,
} from 'lucide-react';

const FEATURES = [
  { title: '17+ Complaint Categories & Timeline', desc: 'Track Submitted, Assigned, In Progress, Resolved, Reopened, and Escalated stages visually.', icon: Clock },
  { title: 'AI Complaint Assistant (EN/HI)', desc: 'Convert rough Hindi or English notes into clear, professional complaints via Google Gemini.', icon: Sparkles },
  { title: 'Duplicate Complaint Detection', desc: 'Automatically surfaces similar active campus issues so students can join instead of duplicating.', icon: CopyCheck },
  { title: 'Interactive Campus Problem Map', desc: 'OpenStreetMap & Leaflet view showing reported public issues and building coordinates.', icon: MapPin },
  { title: 'Real-Time Socket.IO & Email Alerts', desc: 'Instant notification bell updates and Nodemailer alerts with user preferences.', icon: Bell },
  { title: 'Automated SLA & Escalation Engine', desc: 'Backend node-cron monitor sends reminders and escalates overdue complaints.', icon: Clock },
  { title: 'Lost & Found with Claim Moderation', desc: 'Post lost/found items, get automatic match notifications, and verify ownership claims.', icon: PackageSearch },
  { title: 'Targeted Campus Announcements', desc: 'Publish notices filtered by department, course, and semester with attachments.', icon: Megaphone },
  { title: 'Weekly Class Timetable', desc: 'Highlights current day & upcoming lectures tailored to course, semester, and section.', icon: CalendarDays },
  { title: 'Library Book Search & Circulation', desc: 'Live database availability, shelf location, and issued/due-date tracking.', icon: BookOpen },
  { title: 'Hostel & Mess Services', desc: 'Assigned room details, daily mess menu, food quality/hygiene ratings, and analytics.', icon: Building2 },
  { title: 'Mess Feedback Analytics', desc: 'Structured meal ratings for Breakfast, Lunch, Snacks, and Dinner.', icon: UtensilsCrossed },
  { title: 'Campus Bus Routes & Timings', desc: 'Verified bus numbers, pickup stops, and schedules managed by Transport Cell.', icon: Bus },
  { title: 'Maintenance Requests', desc: 'Dedicated repair workflow synced seamlessly with the central complaint system.', icon: Wrench },
  { title: 'Emergency Contacts Hub', desc: 'One-tap calling for security, medical, ambulance, warden, and anti-ragging helplines.', icon: PhoneCall },
  { title: 'Admin Analytics & CSV Reports', desc: 'Recharts dashboards, department metrics, audit logs, and one-click CSV export.', icon: BarChart3 },
];

export default function FeaturesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-10">
        <h1 className="text-3xl font-extrabold text-slate-900">Complete CampusCare Feature Suite</h1>
        <p className="text-slate-600 mt-2">
          Every module is backed by MongoDB models, role-protected REST APIs, and responsive UI views.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3.5">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
