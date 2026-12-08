import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Loader2, ArrowRight, CopyCheck, ShieldCheck, Info } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { PageHeader, StatusBadge } from '../../components/common/UI';

export default function AIAssistantPage() {
  const navigate = useNavigate();
  const { addToast } = useSocket();
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('en');
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [duplicates, setDuplicates] = useState([]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!consent) {
      addToast({ title: 'Consent required', message: 'Please check the AI consent box.', type: 'warning' });
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/ai/complaint-assistant', {
        prompt,
        language,
        consent,
      });
      setResult(data);

      const dupRes = await api.post('/ai/duplicate-check', {
        title: data.suggestedTitle,
        description: data.improvedDescription,
        category: data.suggestedCategory,
      });
      setDuplicates(dupRes.data.matches || []);
    } catch (err) {
      addToast({
        title: 'AI Assistant Error',
        message: err.response?.data?.message || 'Unable to process request.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUseDraft = () => {
    navigate('/submit-complaint', {
      state: {
        prefill: {
          title: result.suggestedTitle,
          description: result.improvedDescription,
          category: result.suggestedCategory,
          priority: result.suggestedPriority,
        },
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="AI Complaint Assistant"
        subtitle="Describe your campus problem naturally in English or Hindi. AI helps categorize, polish, and check duplicates."
      />

      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-xs text-indigo-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Privacy & Responsible AI Disclosure</p>
          <p className="mt-0.5 text-indigo-800">
            Email addresses and phone numbers are automatically redacted before AI processing. AI suggestions
            are always reviewable by you and never automatically reject any complaint.
          </p>
        </div>
      </div>

      <form onSubmit={handleAnalyze} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="text-xs font-semibold text-slate-700">
            Describe Your Issue (English or Hindi)
          </label>
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
            {[
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिंदी (Hindi)' },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  language === l.code ? 'bg-white shadow text-indigo-700' : 'text-slate-600'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={4}
          required
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            language === 'hi'
              ? 'उदाहरण: ब्लॉक A के दूसरे फ्लोर पर पीने के पानी का कूलर दो दिन से खराब है और पानी गरम आ रहा है...'
              : 'Example: The drinking water cooler on Block A 2nd floor has been leaking and warm for 2 days...'
          }
          className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="w-4 h-4 accent-indigo-600"
          />
          I consent to process my anonymized complaint draft to generate categorization and writing suggestions.
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Analyze & Draft Complaint
        </button>
      </form>

      {result && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">AI Draft & Recommendations</h2>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                result.isLiveAI ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {result.isLiveAI ? 'Powered by Google Gemini' : 'Local Fallback Mode (Set GEMINI_API_KEY)'}
            </span>
          </div>

          {result.notice && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>{result.notice}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <p className="text-slate-500">Suggested Category</p>
              <p className="font-bold text-slate-900 mt-1">{result.suggestedCategory}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <p className="text-slate-500">Recommended Department</p>
              <p className="font-bold text-slate-900 mt-1">{result.suggestedDepartment}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50">
              <p className="text-slate-500">Suggested Priority</p>
              <p className="font-bold text-slate-900 mt-1">{result.suggestedPriority}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">Suggested Title</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{result.suggestedTitle}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Polished Description</p>
              <p className="text-sm text-slate-700 mt-0.5 whitespace-pre-line bg-slate-50 p-4 rounded-2xl border border-slate-100">
                {result.improvedDescription}
              </p>
            </div>
            {result.guidance && (
              <div className="p-3.5 rounded-2xl bg-indigo-50 text-xs text-indigo-900">
                <strong>Guidance:</strong> {result.guidance}
              </div>
            )}
          </div>

          {duplicates.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5 mb-2">
                <CopyCheck className="w-4 h-4" /> Potential Similar Active Complaints
              </p>
              <div className="space-y-2">
                {duplicates.map((d) => (
                  <div
                    key={d._id}
                    className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-indigo-700">{d.trackingId}</span> —{' '}
                      <span className="font-medium text-slate-800">{d.title}</span>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleUseDraft}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Use This Draft in Complaint Form <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
