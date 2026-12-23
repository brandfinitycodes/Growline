import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowDown, Layers, Users, BookOpen, Activity, Target,
  CheckSquare, Calendar, Sun, Bell, MessageCircle, CheckCircle2, Circle,
  AlertCircle, FileText, Flag, Search, XCircle, ShieldCheck, Menu, X
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

const INITIAL_DEMO_TASKS = [
  {
    id: 't1',
    time: '09:30 AM',
    title: 'Follow up with Priya Verma (Meeting stage)',
    assignee: 'Assigned to you',
    tag: 'Follow-up',
    tagClass: 'text-amber-600 bg-amber-500/15',
    borderClass: 'border-l-amber-500',
    iconColor: '#f59e0b',
    done: false
  },
  {
    id: 't2',
    time: '11:00 AM',
    title: 'Complete New Joiner Playbook PDF',
    assignee: 'Learn Library • Page 1–6',
    tag: 'Training',
    tagClass: 'text-emerald-600 bg-emerald-500/15',
    borderClass: 'border-l-emerald-500',
    iconColor: '#10b981',
    done: true
  },
  {
    id: 't3',
    time: '02:00 PM',
    title: 'Weekend Product Demo Prep',
    assignee: 'Rahul + Downline (5 members)',
    tag: 'Downline Task',
    tagClass: 'text-blue-500 bg-blue-500/15',
    borderClass: 'border-l-blue-600',
    iconColor: '#2563eb',
    done: false
  },
  {
    id: 't4',
    time: '05:30 PM',
    title: 'Share Saturday Meeting Flyer on WhatsApp',
    assignee: 'Official Feed • Ready',
    tag: 'Flyer',
    tagClass: 'text-violet-500 bg-violet-500/15',
    borderClass: 'border-l-violet-600',
    iconColor: '#7c3aed',
    done: false
  }
];

const WEEKLY_BARS = [
  { day: 'Mon', val: 48 },
  { day: 'Tue', val: 72 },
  { day: 'Wed', val: 64 },
  { day: 'Thu', val: 88 },
  { day: 'Fri', val: 94 },
  { day: 'Sat', val: 78 },
  { day: 'Sun', val: 56 }
];

const COMPARISONS = [
  {
    borderClass: 'border-t-blue-600',
    color: '#2563eb',
    problem: 'Meeting flyers and training PDFs disappear in noisy WhatsApp groups.',
    solution: 'A dedicated Official Feed and folder-based Learn Library with a mobile PDF viewer.'
  },
  {
    borderClass: 'border-t-sky-600',
    color: '#0284c7',
    problem: 'Leaders discover too late when new members stop learning and go silent.',
    solution: 'Live 0–100 Activity Scores and automatic 14-day Silent Member alerts with WhatsApp outreach.'
  },
  {
    borderClass: 'border-t-emerald-500',
    color: '#10b981',
    problem: 'Downline attribution breaks down inside manual spreadsheets.',
    solution: 'Personal invite links and Leader sponsor placement auto-map every recruit to the right upline.'
  },
  {
    borderClass: 'border-t-amber-500',
    color: '#f59e0b',
    problem: 'Warm prospects go cold because nobody remembered to follow up.',
    solution: 'Built-in Prospect Pipeline, overdue reminders, and an Activity Calendar keep every lead moving.'
  }
];

const Landing = () => {
  const [previewTab, setPreviewTab] = useState('my-day');
  const [demoTasks, setDemoTasks] = useState(INITIAL_DEMO_TASKS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleDemoTask = (id) => {
    setDemoTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const completedDemoCount = demoTasks.filter((t) => t.done).length;

  const sideBtnClass = (tab) =>
    `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[0.82rem] font-semibold text-left transition-colors ${previewTab === tab
      ? 'bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600'
      : 'text-slate-400 light:text-slate-600 hover:bg-slate-800/70 light:hover:bg-slate-100 hover:text-slate-50 light:hover:text-slate-900'
    }`;

  const topTabClass = (tab) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${previewTab === tab
      ? 'bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600'
      : 'text-slate-400 light:text-slate-600 hover:bg-slate-800/70 light:hover:bg-slate-100 hover:text-slate-50 light:hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col font-display bg-[#0b1120] text-slate-50 light:bg-white light:text-slate-900">
      {/* Minimal Sticky Navbar */}
      <nav className="sticky top-0 z-40 bg-[#0b1120] border-b border-slate-800 light:bg-white light:border-slate-200">
        <div className="max-w-[1180px] mx-auto px-5 py-3.5 md:px-8 md:py-4 flex items-center justify-between gap-4">
          <Link to="/" className="text-[1.25rem] font-extrabold tracking-tight text-slate-50 light:text-slate-900">
            Growline
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-400 light:text-slate-600">
            <a href="#features" className="hover:text-white light:hover:text-slate-900 transition-colors">Features</a>
            <a href="#advantages" className="hover:text-white light:hover:text-slate-900 transition-colors">Advantages</a>
            <a href="#why-workflow" className="hover:text-white light:hover:text-slate-900 transition-colors">Why Growline</a>
            <a href="#roles" className="hover:text-white light:hover:text-slate-900 transition-colors">Get Started</a>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2">
              <ThemeToggle />
              <Link
                to="/login"
                className="text-sm font-semibold text-slate-400 light:text-slate-600 px-3 py-2 rounded-full hover:text-white hover:bg-slate-800 light:hover:text-slate-900 light:hover:bg-slate-100 transition-colors"
              >
                Log in
              </Link>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center justify-center px-4.5 py-2 rounded-full border-[1.5px] border-slate-50 light:border-slate-900 text-xs sm:text-sm font-bold whitespace-nowrap hover:bg-blue-600 hover:border-blue-600 hover:text-white transition-colors"
            >
              Join Free
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-800 light:border-slate-200 text-slate-50 light:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Hamburger Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 light:border-slate-200 bg-[#0b1120] light:bg-white px-5 py-4 flex flex-col gap-1">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-300 light:text-slate-700 hover:bg-slate-800 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 transition-colors"
            >
              Features
            </a>
            <a
              href="#advantages"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-300 light:text-slate-700 hover:bg-slate-800 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 transition-colors"
            >
              Advantages
            </a>
            <a
              href="#why-workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-300 light:text-slate-700 hover:bg-slate-800 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 transition-colors"
            >
              Why Growline
            </a>
            <a
              href="#roles"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-300 light:text-slate-700 hover:bg-slate-800 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 transition-colors"
            >
              Get Started
            </a>

            <div className="my-2 border-t border-slate-800 light:border-slate-200" />

            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-300 light:text-slate-700 hover:bg-slate-800 light:hover:bg-slate-100 hover:text-white light:hover:text-slate-900 transition-colors"
            >
              Log in
            </Link>

            <div className="px-3 pt-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-400 light:text-slate-600">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        )}
      </nav>

      <main>
        {/* HERO — Spacious, Editorial & Interactive */}
        <section className="relative lp-dot-grid px-5 pt-14 pb-12 md:px-8 md:pt-22 md:pb-18 border-b border-slate-800 light:border-slate-200">
          <div className="max-w-[1120px] mx-auto text-center">

            <h1 className="text-[clamp(2.25rem,6vw,4.5rem)] font-extrabold leading-[1.07] tracking-[-0.04em] max-w-[860px] mx-auto mb-5.5">
              Run Your Field Team
              <br />
              With Real{' '}
              <span className="relative inline-block text-blue-400 light:text-blue-600 whitespace-nowrap">
                Momentum.
                <svg
                  viewBox="0 0 260 18"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute -left-[2%] -bottom-[0.14em] w-[104%] h-[0.22em] text-blue-600 pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 13.5C68 3.5 178 2.5 257 12"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <div className="flex flex-wrap justify-center items-center gap-3.5 my-14">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[0.96rem] font-bold px-7 py-3.5 rounded-full shadow-[0_10px_24px_rgba(37,99,235,0.28)] transition-all hover:-translate-y-px"
              >
                <span>Start Free Workspace</span>
                <span className="w-[22px] h-[22px] rounded-full bg-white/20 inline-flex items-center justify-center">
                  <ArrowRight size={13} />
                </span>
              </Link>
              <a
                href="#live-preview"
                className="inline-flex items-center justify-center gap-2 bg-[#17233d] light:bg-white border border-slate-700 light:border-slate-300 text-[0.94rem] font-semibold px-6.5 py-3.5 rounded-full hover:border-blue-600 hover:bg-blue-500/10 light:hover:bg-blue-50 transition-colors"
              >
                Try live preview <ArrowDown size={15} />
              </a>
            </div>

            {/* Interactive Product Showcase Window */}
            <div id="live-preview" className="relative max-w-[1080px] mx-auto mt-5 text-left">
              <div className="bg-[#17233d] light:bg-white border border-slate-700 light:border-slate-300 rounded-[1.35rem] overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.45)] light:shadow-[0_26px_64px_rgba(15,23,42,0.12)]">
                {/* Browser/App Chrome */}
                <div className="flex items-center justify-between px-4.5 py-2.5 bg-[#111a2e] light:bg-slate-50 border-b border-slate-800 light:border-slate-200 gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="hidden md:inline-block font-mono text-[0.74rem] text-slate-400 light:text-slate-600 bg-[#17233d] light:bg-white border border-slate-800 light:border-slate-200 rounded-full px-3.5 py-0.5">
                    app.workflow.hub / apex-champions
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-emerald-500">
                    <span className="w-[7px] h-[7px] rounded-full bg-emerald-500" /> Live Preview
                  </div>
                </div>

                {/* Inner Workspace Shell */}
                <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] min-h-[410px]">
                  {/* Mockup Left Sidebar */}
                  <aside className="hidden md:flex flex-col p-5 bg-[#111a2e] light:bg-slate-50 border-r border-slate-800 light:border-slate-200 gap-1.5">
                    <div className="flex items-center gap-2.5 mb-3.5">
                      <div className="w-[34px] h-[34px] rounded-full bg-blue-600 text-white font-bold text-xs inline-flex items-center justify-center shrink-0">
                        HY
                      </div>
                      <div className="min-w-0">
                        <div className="text-[0.84rem] font-bold">Apex Leader</div>
                        <div className="text-[0.7rem] text-slate-400 light:text-slate-500">Workspace Owner</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 light:text-slate-500 bg-[#17233d] light:bg-white border border-slate-800 light:border-slate-200 rounded-lg px-2.5 py-2 mb-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Search size={13} /> Quick find
                      </span>
                      <span className="font-mono text-[0.66rem] px-1.5 py-0.5 rounded bg-[#111a2e] light:bg-slate-100 border border-slate-800 light:border-slate-200">
                        ⌘K
                      </span>
                    </div>

                    <button type="button" onClick={() => setPreviewTab('my-day')} className={sideBtnClass('my-day')}>
                      <span className="inline-flex items-center gap-2"><Sun size={15} /> My Day</span>
                      <span className="text-[0.7rem] font-bold">{completedDemoCount}/{demoTasks.length}</span>
                    </button>

                    <button type="button" onClick={() => setPreviewTab('progress')} className={sideBtnClass('progress')}>
                      <span className="inline-flex items-center gap-2"><Activity size={15} /> Team Progress</span>
                    </button>

                    <button type="button" onClick={() => setPreviewTab('calendar')} className={sideBtnClass('calendar')}>
                      <span className="inline-flex items-center gap-2"><Calendar size={15} /> Calendar</span>
                    </button>

                    <button type="button" onClick={() => setPreviewTab('learn')} className={sideBtnClass('learn')}>
                      <span className="inline-flex items-center gap-2"><BookOpen size={15} /> Learn PDFs</span>
                    </button>

                    <div className="mt-3.5 pt-3.5 border-t border-slate-800 light:border-slate-200">
                      <div className="text-[0.68rem] font-bold uppercase tracking-wider text-slate-400 light:text-slate-500 px-3 mb-2">
                        Workspace
                      </div>
                      <div className="text-[0.8rem] font-bold px-3 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-[2px] bg-blue-600" />
                        Apex Champions
                      </div>
                      <div className="ml-4.5 pl-3 border-l-[1.5px] border-slate-700 light:border-slate-300 flex flex-col gap-1 mt-1.5 text-xs text-slate-400 light:text-slate-500">
                        <span>Team Roster (24)</span>
                        <span>Prospects CRM</span>
                        <span>Official Flyers</span>
                        <span>Announcements</span>
                      </div>
                    </div>
                  </aside>

                  {/* Mockup Right Content */}
                  <div className="p-5 md:px-8 md:py-7 flex flex-col gap-4.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-400 light:text-slate-500 mb-0.5">
                          Workspace / {previewTab === 'my-day' ? 'My Day' : previewTab === 'progress' ? 'Team Progress' : previewTab === 'calendar' ? 'Calendar' : 'Learn Library'}
                        </div>
                        <h3 className="text-[1.3rem] font-extrabold tracking-tight m-0">Apex Champions Hub</h3>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center" aria-hidden="true">
                          <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-[0.68rem] font-bold inline-flex items-center justify-center border-2 border-[#17233d] light:border-white">R</span>
                          <span className="w-7 h-7 rounded-full bg-sky-600 text-white text-[0.68rem] font-bold inline-flex items-center justify-center border-2 border-[#17233d] light:border-white -ml-2">A</span>
                          <span className="w-7 h-7 rounded-full bg-emerald-500 text-white text-[0.68rem] font-bold inline-flex items-center justify-center border-2 border-[#17233d] light:border-white -ml-2">V</span>
                          <span className="w-7 h-7 rounded-full bg-amber-500 text-white text-[0.68rem] font-bold inline-flex items-center justify-center border-2 border-[#17233d] light:border-white -ml-2">P</span>
                          <span className="w-7 h-7 rounded-full bg-slate-700 text-white text-[0.68rem] font-bold inline-flex items-center justify-center border-2 border-[#17233d] light:border-white -ml-2">+20</span>
                        </div>
                        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600 border border-slate-700 light:border-blue-200">
                          + Invite
                        </span>
                      </div>
                    </div>

                    {/* Interactive Switcher Tabs */}
                    <div className="flex items-center gap-1.5 border-b border-slate-800 light:border-slate-200 pb-2.5 overflow-x-auto">
                      <button type="button" onClick={() => setPreviewTab('my-day')} className={topTabClass('my-day')}>
                        <Sun size={14} /> My Day
                      </button>
                      <button type="button" onClick={() => setPreviewTab('progress')} className={topTabClass('progress')}>
                        <Activity size={14} /> Progress
                      </button>
                      <button type="button" onClick={() => setPreviewTab('calendar')} className={topTabClass('calendar')}>
                        <Calendar size={14} /> Calendar
                      </button>
                      <button type="button" onClick={() => setPreviewTab('learn')} className={topTabClass('learn')}>
                        <BookOpen size={14} /> Learn PDFs
                      </button>
                    </div>

                    {/* TAB 1: Interactive My Day Timeline */}
                    {previewTab === 'my-day' && (
                      <div className="flex flex-col gap-2.5">
                        <div className="flex justify-between items-center text-xs text-slate-400 light:text-slate-600 mb-0.5">
                          <span>Click any task below to test checking it off</span>
                          <strong className="text-blue-400 light:text-blue-600">
                            {completedDemoCount} of {demoTasks.length} completed
                          </strong>
                        </div>
                        {demoTasks.map((task) => (
                          <div key={task.id} className="grid grid-cols-[62px_1fr] items-center gap-3">
                            <span className="font-mono text-[0.72rem] font-semibold text-slate-400 light:text-slate-500 text-right">
                              {task.time}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleDemoTask(task.id)}
                              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-800 light:border-slate-200 border-l-[3.5px] ${task.borderClass} bg-[#111a2e] light:bg-slate-50 text-left transition-all hover:border-blue-600 hover:translate-x-0.5 ${task.done ? 'opacity-65' : ''}`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {task.done ? (
                                  <CheckCircle2 size={18} color="#10b981" className="shrink-0" />
                                ) : (
                                  <Circle size={18} color={task.iconColor} className="shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className={`text-[0.88rem] font-bold truncate ${task.done ? 'line-through' : ''}`}>
                                    {task.title}
                                  </div>
                                  <div className="text-xs text-slate-400 light:text-slate-500">
                                    {task.assignee}
                                  </div>
                                </div>
                              </div>
                              <span className={`text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${task.tagClass}`}>
                                {task.done ? 'Done' : task.tag}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* TAB 2: Team Progress Preview */}
                    {previewTab === 'progress' && (
                      <div className="flex flex-col gap-3.5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] border-t-blue-600 rounded-xl p-3.5">
                            <div className="text-xs text-slate-400 light:text-slate-500">Avg Score</div>
                            <div className="text-[1.35rem] font-extrabold">84</div>
                          </div>
                          <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] border-t-red-500 rounded-xl p-3.5">
                            <div className="text-xs text-slate-400 light:text-slate-500">Silent (14d+)</div>
                            <div className="text-[1.35rem] font-extrabold text-red-500">1</div>
                          </div>
                          <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] border-t-emerald-500 rounded-xl p-3.5">
                            <div className="text-xs text-slate-400 light:text-slate-500">Lessons Done</div>
                            <div className="text-[1.35rem] font-extrabold">92%</div>
                          </div>
                          <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] border-t-amber-500 rounded-xl p-3.5">
                            <div className="text-xs text-slate-400 light:text-slate-500">Active Leads</div>
                            <div className="text-[1.35rem] font-extrabold">38</div>
                          </div>
                        </div>

                        {[
                          { name: 'Ananya Sharma', meta: 'Tasks 6/6 • Streak 9d', score: 94, textColor: 'text-emerald-500', barColor: 'bg-emerald-500' },
                          { name: 'Rahul Deshmukh', meta: 'Downline: 5 • Streak 6d', score: 82, textColor: 'text-blue-500', barColor: 'bg-blue-600' },
                          { name: 'Vikram Joshi', meta: 'Last seen 16 days ago • Silent', score: 28, textColor: 'text-red-500', barColor: 'bg-red-500' }
                        ].map((m) => (
                          <div key={m.name} className="flex flex-col gap-1.5 px-3.5 py-3 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200">
                            <div className="flex justify-between items-center text-[0.86rem]">
                              <strong>{m.name}</strong>
                              <span className={`font-extrabold ${m.textColor}`}>{m.score} / 100</span>
                            </div>
                            <div className="h-[7px] rounded-full bg-slate-800 light:bg-slate-200 overflow-hidden">
                              <div className={`h-full rounded-full ${m.barColor}`} style={{ width: `${m.score}%` }} />
                            </div>
                            <div className="text-xs text-slate-400 light:text-slate-500">{m.meta}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* TAB 3: Activity Calendar Preview */}
                    {previewTab === 'calendar' && (
                      <div className="flex flex-col gap-3.5">
                        <div className="grid grid-cols-5 gap-2">
                          {[
                            { d: 'Mon', n: 12, dots: ['bg-blue-600'] },
                            { d: 'Tue', n: 13, dots: ['bg-white', 'bg-white', 'bg-white'], today: true },
                            { d: 'Wed', n: 14, dots: ['bg-amber-500'] },
                            { d: 'Thu', n: 15, dots: ['bg-blue-600', 'bg-emerald-500'] },
                            { d: 'Fri', n: 16, dots: ['bg-amber-500'] }
                          ].map((day) => (
                            <div
                              key={day.d}
                              className={`py-2.5 px-1.5 rounded-xl border text-center text-xs ${day.today
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-[#111a2e] light:bg-slate-50 border-slate-800 light:border-slate-200'
                                }`}
                            >
                              <div className="opacity-80 text-[0.68rem]">{day.d}</div>
                              <div className="text-[1.05rem] font-extrabold mt-0.5">{day.n}</div>
                              <div className="flex justify-center gap-0.5 mt-1.5">
                                {day.dots.map((cls, idx) => (
                                  <span key={idx} className={`w-[5px] h-[5px] rounded-full ${cls}`} />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-col gap-0.5 px-3.5 py-3 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-l-[3.5px] border-l-amber-500">
                          <strong className="text-[0.88rem]">Follow up: Priya Verma</strong>
                          <span className="text-xs text-slate-400 light:text-slate-500">Prospects • Meeting Stage • Due Today</span>
                        </div>
                        <div className="flex flex-col gap-0.5 px-3.5 py-3 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-l-[3.5px] border-l-blue-600">
                          <strong className="text-[0.88rem]">Weekly Team Alignment Call</strong>
                          <span className="text-xs text-slate-400 light:text-slate-500">Tasks • Rahul + Downline (5)</span>
                        </div>
                        <div className="flex flex-col gap-0.5 px-3.5 py-3 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-l-[3.5px] border-l-emerald-500">
                          <strong className="text-[0.88rem]">New Product Launch Broadcast</strong>
                          <span className="text-xs text-slate-400 light:text-slate-500">Announcements • Workspace-wide</span>
                        </div>
                      </div>
                    )}

                    {/* TAB 4: Learn Library Preview */}
                    {previewTab === 'learn' && (
                      <div className="flex flex-col gap-3.5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {[
                            { name: 'New Joiner', count: '4 Lessons', border: 'border-t-blue-600', color: '#2563eb' },
                            { name: 'Product', count: '6 Lessons', border: 'border-t-emerald-500', color: '#10b981' },
                            { name: 'Selling', count: '5 Lessons', border: 'border-t-amber-500', color: '#f59e0b' },
                            { name: 'Compliance', count: '2 PDFs', border: 'border-t-sky-600', color: '#0284c7' }
                          ].map((f) => (
                            <div
                              key={f.name}
                              className={`p-3.5 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] ${f.border} flex flex-col gap-1`}
                            >
                              <BookOpen size={16} color={f.color} />
                              <strong className="text-[0.84rem]">{f.name}</strong>
                              <span className="text-xs text-slate-400 light:text-slate-500">{f.count}</span>
                            </div>
                          ))}
                        </div>

                        <div className="px-4 py-3 rounded-xl bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 flex justify-between items-center gap-3">
                          <div>
                            <div className="text-[0.88rem] font-bold">Product_Catalog_2026.pdf</div>
                            <div className="text-xs text-slate-400 light:text-slate-500">In-App Mobile Viewer • Page 1 of 6</div>
                          </div>
                          <span className="text-[0.7rem] font-bold px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600 whitespace-nowrap">
                            View Inside
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1 — 3-Column Pastel Feature Trio */}
        <section id="features" className="max-w-[1180px] w-full mx-auto px-5 py-16 md:px-8 md:py-22">
          <div className="text-center max-w-[660px] mx-auto mb-11">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-blue-400 light:text-blue-600 mb-3">
              <span className="w-[9px] h-[9px] rounded-full border-2 border-blue-600 inline-block" />
              <span>Features</span>
            </div>
            <h2 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.03em] mb-3">
              The features.
              <br />
              Both familiar and new.
            </h2>
            <p className="text-base leading-relaxed text-slate-400 light:text-slate-600 m-0">
              Every daily workflow your field team needs—organized with clarity instead of chat clutter.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            {/* Soft Blue Card */}
            <div className="rounded-[1.35rem] p-6.5 flex flex-col gap-5 bg-[#12203b] border border-[#1e3a6d] light:bg-blue-50 light:border-blue-200 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <h3 className="flex items-center gap-2 text-[1.12rem] font-extrabold tracking-tight mb-1.5">
                  <Activity size={18} color="#2563eb" /> Team Progress
                </h3>
                <p className="text-sm text-slate-400 light:text-slate-600 leading-relaxed m-0">
                  Live 0–100 activity scoring, streaks, and instant 14-day silent member alerts.
                </p>
              </div>
              <div className="bg-[#17233d] light:bg-white border border-slate-700/80 light:border-slate-200 rounded-2xl p-4 shadow-md mt-auto">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-400 light:text-slate-500 font-semibold">Avg Activity Score</span>
                  <strong className="text-blue-400 light:text-blue-600">84 / 100</strong>
                </div>
                <div className="h-[7px] rounded-full bg-slate-800 light:bg-slate-200 overflow-hidden mb-3.5">
                  <div className="h-full rounded-full bg-blue-600 w-[84%]" />
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 light:text-slate-500">
                    Lessons: <strong className="text-slate-50 light:text-slate-900">92%</strong>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-500 font-bold text-[0.72rem]">
                    1 Silent Alert
                  </span>
                </div>
              </div>
            </div>

            {/* Soft Mint Card */}
            <div className="rounded-[1.35rem] p-6.5 flex flex-col gap-5 bg-[#0e2421] border border-[#18443d] light:bg-emerald-50 light:border-emerald-200 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <h3 className="flex items-center gap-2 text-[1.12rem] font-extrabold tracking-tight mb-1.5">
                  <Calendar size={18} color="#059669" /> Activity Calendar
                </h3>
                <p className="text-sm text-slate-400 light:text-slate-600 leading-relaxed m-0">
                  Tasks, prospect follow-ups, and team announcements unified in one clear agenda.
                </p>
              </div>
              <div className="bg-[#17233d] light:bg-white border border-slate-700/80 light:border-slate-200 rounded-2xl p-4 shadow-md mt-auto">
                <div className="grid grid-cols-3 gap-2 text-center mb-3">
                  <div className="p-2 rounded-lg bg-[#111a2e] light:bg-slate-100">
                    <div className="text-[0.68rem] text-slate-400 light:text-slate-500">Mon</div>
                    <strong className="text-[0.95rem]">12</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-blue-600 text-white">
                    <div className="text-[0.68rem] opacity-85">Tue</div>
                    <strong className="text-[0.95rem]">13</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-[#111a2e] light:bg-slate-100">
                    <div className="text-[0.68rem] text-slate-400 light:text-slate-500">Wed</div>
                    <strong className="text-[0.95rem]">14</strong>
                  </div>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 light:text-slate-500">2 follow-ups due</span>
                  <strong className="text-emerald-500">3 tasks</strong>
                </div>
              </div>
            </div>

            {/* Soft Amber Card */}
            <div className="rounded-[1.35rem] p-6.5 flex flex-col gap-5 bg-[#241f14] border border-[#4a3a1d] light:bg-yellow-50 light:border-yellow-200 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <div>
                <h3 className="flex items-center gap-2 text-[1.12rem] font-extrabold tracking-tight mb-1.5">
                  <Users size={18} color="#d97706" /> Downline Attribution
                </h3>
                <p className="text-sm text-slate-400 light:text-slate-600 leading-relaxed m-0">
                  Personal invite codes and sponsor placement route every recruit cleanly.
                </p>
              </div>
              <div className="bg-[#17233d] light:bg-white border border-slate-700/80 light:border-slate-200 rounded-2xl p-4 shadow-md mt-auto">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs text-slate-400 light:text-slate-500 font-semibold">Personal Invite</span>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600">
                    GL-7X9K2M
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 light:text-slate-500">
                    My Downline: <strong className="text-slate-50 light:text-slate-900">12</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-500 font-bold">
                    <MessageCircle size={13} /> Share on WhatsApp
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — 3 Bold Solid Advantage Banners */}
        <section id="advantages" className="max-w-[1180px] w-full mx-auto px-5 pt-6 pb-16 md:px-8 md:pb-22">
          <div className="text-center max-w-[660px] mx-auto mb-11">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-blue-400 light:text-blue-600 mb-3">
              <span className="w-[9px] h-[9px] rounded-full border-2 border-blue-600 inline-block" />
              <span>Advantages</span>
            </div>
            <h2 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.03em] mb-3">
              A team system built to earn trust every day.
            </h2>
            <p className="text-base leading-relaxed text-slate-400 light:text-slate-600 m-0">
              Simple enough for a brand-new joiner on day one—powerful enough for a multi-branch leader.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            {/* Banner 1 — Primary Blue */}
            <div className="rounded-3xl p-6 md:px-13 md:py-12 grid grid-cols-1 md:grid-cols-[1fr_1.05fr] gap-8 md:gap-12 items-center text-white bg-blue-600 overflow-hidden">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/85 mb-3">
                  <span className="w-[9px] h-[9px] rounded-full border-2 border-white inline-block" />
                  Task &amp; Feed Control
                </div>
                <h3 className="text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-[1.14] tracking-tight mb-3.5">
                  Simple to use, powerful when you scale.
                </h3>
                <p className="text-[0.96rem] leading-relaxed text-white/90 mb-5.5 max-w-[460px]">
                  Assign tasks to the entire workspace, a single member, or a sponsor&apos;s entire downline tree. Publish official flyers everyone can download in one tap.
                </p>
                <div className="flex flex-col gap-2.5">
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <span className="w-[30px] h-[30px] rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
                      <CheckSquare size={15} />
                    </span>
                    Downline-scoped task assignment
                  </span>
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <span className="w-[30px] h-[30px] rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
                      <FileText size={15} />
                    </span>
                    Official Feed with instant flyer downloads
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3.5">
                <div className="bg-white text-slate-900 rounded-2xl px-5 py-4.5 shadow-[0_18px_40px_rgba(2,6,23,0.24)]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[0.7rem] font-extrabold text-blue-600 uppercase">Task Scope</span>
                    <span className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                      Due Friday
                    </span>
                  </div>
                  <div className="text-base font-extrabold mb-1">Weekend Product Demo Prep</div>
                  <div className="text-xs text-slate-600">
                    Assigned to: <strong>Rahul + Downline (5 members)</strong>
                  </div>
                </div>

                <div className="bg-white text-slate-900 rounded-2xl px-5 py-4 shadow-[0_18px_40px_rgba(2,6,23,0.24)] ml-6 flex justify-between items-center gap-3">
                  <div>
                    <div className="text-[0.68rem] font-extrabold text-emerald-600 uppercase">Official Flyer Broadcast</div>
                    <div className="text-sm font-bold">Saturday Leadership Meet</div>
                  </div>
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full">
                    Download
                  </span>
                </div>
              </div>
            </div>

            {/* Banner 2 — Deep Ink Navy */}
            <div className="rounded-3xl p-6 md:px-13 md:py-12 grid grid-cols-1 md:grid-cols-[1fr_1.05fr] gap-8 md:gap-12 items-center text-white bg-slate-900 border border-slate-700 overflow-hidden">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/85 mb-3">
                  <span className="w-[9px] h-[9px] rounded-full border-2 border-blue-400 inline-block" />
                  Accountability &amp; Retention
                </div>
                <h3 className="text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-[1.14] tracking-tight mb-3.5">
                  Spot silent members before they drop off.
                </h3>
                <p className="text-[0.96rem] leading-relaxed text-white/85 mb-5.5 max-w-[460px]">
                  Combine personal My Day checklists, daily goals, and overdue follow-up reminders with a live Leader scoreboard and one-tap WhatsApp check-ins.
                </p>
                <div className="flex flex-col gap-2.5">
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <span className="w-[30px] h-[30px] rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
                      <AlertCircle size={15} color="#f87171" />
                    </span>
                    Automatic 14-day silent member detection
                  </span>
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <span className="w-[30px] h-[30px] rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
                      <Bell size={15} color="#fbbf24" />
                    </span>
                    Central Notification Centre &amp; reminders
                  </span>
                </div>
              </div>

              <div className="bg-white text-slate-900 rounded-2xl px-5 py-4.5 shadow-[0_18px_40px_rgba(2,6,23,0.24)]">
                <div className="flex justify-between items-center mb-3.5">
                  <strong className="text-[0.92rem]">Weekly Team Activity</strong>
                  <span className="text-xs font-bold text-emerald-600">+18% this week</span>
                </div>
                <svg viewBox="0 0 280 96" width="100%" height="96" role="img" aria-label="Weekly team activity bar chart">
                  {WEEKLY_BARS.map((b, i) => {
                    const barHeight = Math.round((b.val / 100) * 66);
                    const x = i * 40 + 8;
                    const y = 74 - barHeight;
                    return (
                      <g key={b.day}>
                        <rect
                          x={x}
                          y={y}
                          width="24"
                          height={barHeight}
                          rx="5"
                          fill={b.day === 'Fri' ? '#2563eb' : '#bfdbfe'}
                        />
                        <text
                          x={x + 12}
                          y="90"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#64748b"
                        >
                          {b.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Banner 3 — Ocean Cobalt */}
            <div className="rounded-3xl p-6 md:px-13 md:py-12 grid grid-cols-1 md:grid-cols-[1fr_1.05fr] gap-8 md:gap-12 items-center text-white bg-sky-700 overflow-hidden">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/85 mb-3">
                  <span className="w-[9px] h-[9px] rounded-full border-2 border-white inline-block" />
                  Onboarding &amp; Enablement
                </div>
                <h3 className="text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-[1.14] tracking-tight mb-3.5">
                  Train every recruit from one clean library.
                </h3>
                <p className="text-[0.96rem] leading-relaxed text-white/90 mb-5.5 max-w-[460px]">
                  Organize onboarding into folders with YouTube embeds, Cloudinary PDF storage, completion tracking, and a mobile-friendly in-app page-by-page PDF viewer.
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 bg-white text-sky-700 text-sm font-bold px-5.5 py-3 rounded-full hover:-translate-y-px transition-transform"
                >
                  Start Onboarding Free <ArrowRight size={15} />
                </Link>
              </div>

              <div className="flex flex-col gap-3.5">
                <div className="bg-white text-slate-900 rounded-2xl px-5 py-4.5 shadow-[0_18px_40px_rgba(2,6,23,0.24)]">
                  <div className="text-[0.68rem] font-extrabold text-sky-700 uppercase mb-2.5">
                    Learn Library Folders
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-blue-50 font-bold">
                      New Joiner
                      <div className="text-[0.7rem] text-slate-600 font-medium">4 lessons • PDF</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50 font-bold">
                      Product Guide
                      <div className="text-[0.7rem] text-slate-600 font-medium">6 lessons • Video</div>
                    </div>
                  </div>
                </div>

                <div className="bg-white text-slate-900 rounded-2xl px-5 py-3.5 shadow-[0_18px_40px_rgba(2,6,23,0.24)] ml-6 flex justify-between items-center text-xs">
                  <span className="font-bold">Sales_Playbook_2026.pdf</span>
                  <span className="font-bold text-sky-700">Page 1 / 6</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Problem → Solution Comparison */}
        <section id="why-workflow" className="max-w-[1180px] w-full mx-auto px-5 pt-6 pb-16 md:px-8 md:pb-22">
          <div className="text-center max-w-[660px] mx-auto mb-11">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-blue-400 light:text-blue-600 mb-3">
              <span className="w-[9px] h-[9px] rounded-full border-2 border-blue-600 inline-block" />
              <span>Why WorkFlow</span>
            </div>
            <h2 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.03em] mb-3">
              From scattered chats to calm execution.
            </h2>
            <p className="text-base leading-relaxed text-slate-400 light:text-slate-600 m-0">
              Every module in WorkFlow exists to remove a real bottleneck direct-selling teams hit every week.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
            {COMPARISONS.map((item, idx) => (
              <div
                key={idx}
                className={`bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 border-t-[3px] ${item.borderClass} rounded-2xl p-5.5 flex flex-col gap-3.5`}
              >
                <div className="flex items-start gap-2.5 text-sm leading-relaxed">
                  <XCircle size={18} color="#ef4444" className="shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[0.68rem] font-extrabold uppercase tracking-wider text-red-500 block mb-0.5">
                      Before
                    </span>
                    <span className="text-slate-400 light:text-slate-600">{item.problem}</span>
                  </div>
                </div>
                <div className="h-px bg-slate-800 light:bg-slate-200" />
                <div className="flex items-start gap-2.5 text-sm leading-relaxed">
                  <CheckCircle2 size={18} color={item.color} className="shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[0.68rem] font-extrabold uppercase tracking-wider block mb-0.5" style={{ color: item.color }}>
                      With WorkFlow
                    </span>
                    <span>{item.solution}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4 — Roles / Start Free Trio */}
        <section id="roles" className="max-w-[1180px] w-full mx-auto px-5 pt-6 pb-16 md:px-8 md:pb-22">
          <div className="text-center max-w-[660px] mx-auto mb-11">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-blue-400 light:text-blue-600 mb-3">
              <span className="w-[9px] h-[9px] rounded-full border-2 border-blue-600 inline-block" />
              <span>Get Started</span>
            </div>
            <h2 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.03em] mb-3">
              Built for every role in your team.
            </h2>
            <p className="text-base leading-relaxed text-slate-400 light:text-slate-600 m-0">
              Start free right away—whether you are joining under a sponsor or leading a growing organization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 items-stretch">
            <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-[1.35rem] p-7 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-extrabold text-[1.15rem]">
                <Flag size={18} color="#0284c7" /> Team Member
              </div>
              <p className="m-0 text-sm text-slate-400 light:text-slate-600 leading-relaxed">
                Join with your sponsor&apos;s invite code and start checking off daily priorities immediately.
              </p>
              <ul className="list-none flex flex-col gap-2.5 text-sm my-2 pt-4 border-t border-slate-800 light:border-slate-200">
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> My Day checklist &amp; daily goals</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> Private meeting &amp; training notes</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> Personal downline invite link</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> In-app PDF training reader</li>
              </ul>
              <Link
                to="/register"
                className="mt-auto w-full inline-flex items-center justify-center py-3 rounded-full bg-[#17233d] light:bg-white border border-slate-700 light:border-slate-300 font-semibold text-sm hover:border-blue-600 hover:bg-blue-500/10 light:hover:bg-blue-50 transition-colors"
              >
                Join with Code
              </Link>
            </div>

            <div className="bg-[#17233d] light:bg-white border-2 border-blue-600 rounded-[1.35rem] p-7 flex flex-col gap-4 shadow-lg">
              <div className="flex justify-between items-center gap-2">
                <div className="flex items-center gap-2 font-extrabold text-[1.15rem]">
                  <ShieldCheck size={19} color="#2563eb" /> Team Leader
                </div>
                <span className="text-[0.68rem] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                  Most Popular
                </span>
              </div>
              <p className="m-0 text-sm text-slate-400 light:text-slate-600 leading-relaxed">
                Launch your workspace, upload flyers and training PDFs, and track every branch live.
              </p>
              <ul className="list-none flex flex-col gap-2.5 text-sm my-2 pt-4 border-t border-slate-800 light:border-slate-200">
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#2563eb" /> Sponsor placement invite links</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#2563eb" /> Downline-scoped task assignment</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#2563eb" /> Live team scores &amp; silent alerts</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#2563eb" /> Official Feed &amp; urgent broadcasts</li>
              </ul>
              <Link
                to="/register"
                className="mt-auto w-full inline-flex items-center justify-center py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors"
              >
                Create Free Workspace
              </Link>
            </div>

            <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-[1.35rem] p-7 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-extrabold text-[1.15rem]">
                <Target size={18} color="#10b981" /> Growing Downlines
              </div>
              <p className="m-0 text-sm text-slate-400 light:text-slate-600 leading-relaxed">
                Keep follow-ups, onboarding, and announcements aligned across every sponsor branch.
              </p>
              <ul className="list-none flex flex-col gap-2.5 text-sm my-2 pt-4 border-t border-slate-800 light:border-slate-200">
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> Overdue &amp; due-today alerts</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> Shared Activity Calendar</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> One-tap WhatsApp outreach</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={15} color="#10b981" /> Light &amp; Dark mobile-first UI</li>
              </ul>
              <Link
                to="/login"
                className="mt-auto w-full inline-flex items-center justify-center py-3 rounded-full bg-[#17233d] light:bg-white border border-slate-700 light:border-slate-300 font-semibold text-sm hover:border-blue-600 hover:bg-blue-500/10 light:hover:bg-blue-50 transition-colors"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-[1180px] w-full mx-auto px-5 pt-4 pb-18 md:px-8">
          <div className="bg-[#111a2e] light:bg-slate-50 border border-slate-700 light:border-slate-300 border-t-4 border-t-blue-600 rounded-3xl px-6 py-11 md:py-16 text-center">
            <h2 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.03em] max-w-[640px] mx-auto mb-3.5">
              Ready to give your team a calmer, sharper home?
            </h2>
            <p className="text-base leading-relaxed text-slate-400 light:text-slate-600 max-w-[520px] mx-auto mb-7.5">
              Create your workspace in under a minute, share your invite link on WhatsApp, and see your team&apos;s activity live.
            </p>
            <div className="flex flex-wrap justify-center items-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[0.96rem] font-bold px-7 py-3.5 rounded-full shadow-[0_10px_24px_rgba(37,99,235,0.28)] transition-all hover:-translate-y-px"
              >
                <span>Start Free Workspace</span>
                <span className="w-[22px] h-[22px] rounded-full bg-white/20 inline-flex items-center justify-center">
                  <ArrowRight size={13} />
                </span>
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center bg-[#17233d] light:bg-white border border-slate-700 light:border-slate-300 text-[0.94rem] font-semibold px-6.5 py-3.5 rounded-full hover:border-blue-600 hover:bg-blue-500/10 light:hover:bg-blue-50 transition-colors"
              >
                Log in
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-800 light:border-slate-200 bg-[#111a2e] light:bg-slate-50 mt-auto">
        <div className="max-w-[1180px] mx-auto px-5 py-10 md:px-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-6">
            <div>
              <Link to="/" className="inline-flex items-center gap-2.5 text-[1.15rem] font-extrabold tracking-tight mb-2">
                <span className="w-[34px] h-[34px] rounded-[10px] bg-blue-600 text-white inline-flex items-center justify-center shrink-0">
                  <Layers size={18} strokeWidth={2.4} />
                </span>
                <span>WorkFlow</span>
              </Link>
              <p className="mt-2 text-sm text-slate-400 light:text-slate-600 max-w-[300px] leading-relaxed">
                The mobile-first ERM &amp; downline enablement hub for direct-selling and field sales teams.
              </p>
            </div>

            <div className="flex gap-6 flex-wrap text-sm font-semibold text-slate-400 light:text-slate-600">
              <a href="#features" className="hover:text-white light:hover:text-slate-900">Features</a>
              <a href="#advantages" className="hover:text-white light:hover:text-slate-900">Advantages</a>
              <a href="#why-workflow" className="hover:text-white light:hover:text-slate-900">Why WorkFlow</a>
              <Link to="/login" className="hover:text-white light:hover:text-slate-900">Log in</Link>
              <Link to="/register" className="hover:text-white light:hover:text-slate-900">Join Free</Link>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-4 pt-5 border-t border-slate-800 light:border-slate-200 text-xs text-slate-400 light:text-slate-500">
            <span>© 2026 WorkFlow. Built for growing direct-selling teams.</span>
            <span>Real-time Firebase • Mobile-First • Light &amp; Dark Theme</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
