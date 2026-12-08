import { useEffect, useState } from 'react';
import { CalendarDays, Clock, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DAYS_OF_WEEK } from '../../constants/domain';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/common/UI';

export default function TimetablePage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    course: 'B.Tech CSE',
    semester: '5',
    section: 'A',
    day: 'Monday',
    subjectName: '',
    subjectCode: '',
    teacherName: '',
    classroomNumber: '',
    startTime: '09:00',
    endTime: '10:00',
  });

  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services/timetables');
      setEntries(data.entries || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await api.post('/services/timetables', form);
    addToast({ title: 'Timetable entry added', type: 'success' });
    setForm({ ...form, subjectName: '', subjectCode: '', teacherName: '', classroomNumber: '' });
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/services/timetables/${id}`);
    load();
  };

  const todayClasses = entries.filter((e) => e.day === todayName);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Class Timetable"
        subtitle={
          user?.role === 'student'
            ? `${user.course} • Semester ${user.semester} • Section ${user.section || 'A'}`
            : 'Manage and view scheduled weekly classes.'
        }
      />

      {/* Upcoming Today Banner */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5">
        <h2 className="text-sm font-bold text-indigo-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600" /> Today ({todayName}) Schedule
        </h2>
        {todayClasses.length === 0 ? (
          <p className="text-xs text-indigo-700 mt-1">No scheduled classes for {todayName}.</p>
        ) : (
          <div className="grid sm:grid-cols-3 gap-3 mt-3">
            {todayClasses.map((c) => (
              <div key={c._id} className="bg-white rounded-xl p-3 border border-indigo-100 text-xs">
                <p className="font-bold text-indigo-700">{c.startTime} - {c.endTime}</p>
                <p className="font-semibold text-slate-900 mt-0.5">{c.subjectName}</p>
                <p className="text-slate-500">Room {c.classroomNumber} • {c.teacherName}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {user?.role === 'admin' && (
        <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-5 gap-3">
          <input required placeholder="Course (e.g. B.Tech CSE)" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Semester (e.g. 5)" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} className="px-3 py-2 rounded-xl border text-xs bg-white">
            {DAYS_OF_WEEK.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input required placeholder="Subject Name" value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Teacher Name" value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input required placeholder="Classroom" value={form.classroomNumber} onChange={(e) => setForm({ ...form, classroomNumber: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
          <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            <Plus className="w-4 h-4" /> Add Class Slot
          </button>
        </form>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : entries.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No timetable entries" description="Timetable slots for your course and semester will appear here." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DAYS_OF_WEEK.map((day) => {
            const dayItems = entries.filter((e) => e.day === day);
            const isToday = day === todayName;
            return (
              <div
                key={day}
                className={`bg-white rounded-2xl border p-5 shadow-sm ${
                  isToday ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900">{day}</h3>
                  {isToday && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      TODAY
                    </span>
                  )}
                </div>
                {dayItems.length === 0 ? (
                  <p className="text-xs text-slate-400">No classes scheduled.</p>
                ) : (
                  <div className="space-y-2.5">
                    {dayItems.map((slot) => (
                      <div key={slot._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between gap-2">
                        <div>
                          <p className="font-bold text-indigo-700">{slot.startTime} – {slot.endTime}</p>
                          <p className="font-semibold text-slate-900 mt-0.5">
                            {slot.subjectName} {slot.subjectCode ? `(${slot.subjectCode})` : ''}
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            Room {slot.classroomNumber} • {slot.teacherName}
                          </p>
                        </div>
                        {user?.role === 'admin' && (
                          <button onClick={() => handleDelete(slot._id)} className="text-rose-500 hover:text-rose-700 self-start">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
