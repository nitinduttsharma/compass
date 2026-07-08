// src/components/OperationalMastery.tsx
// v2.0 - Clean, minimal redesign

import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { Edit, Plus, Trash2, X, ExternalLink, Save, Target, AlertTriangle, RotateCcw, Timer, Lightbulb, AlertOctagon, Sun, Moon, RefreshCw, BarChart3, Flame, MapPin, BookOpen, Users } from 'lucide-react';
import { useToast } from '../hooks/useToast';

interface Task {
    id: string;
    name: string;
    time?: string;
    trig?: string;
    t?: string;
    p: string;
    what: string;
    why: string;
    tips: string[];
    link?: string;
    protocol?: string;
    rule?: string;
    est?: string;
    done?: boolean;
    count?: number;
    crit?: boolean;
    custom?: boolean;
}

const DATA = {
    morning: [
        { id: 'm1', name: 'Switchboard Check', time: '5min', p: 'P0', what: 'Check overnight deployments and anomalies', why: 'Catches overnight issues early', link: 'https://console.gitlab-private.org/', tips: ['Oriol: Especially Fridays/Mondays', 'Quick scan - detailed Friday/Monday'] },
        { id: 'm2', name: 'Incident.io Dashboard', time: '5min', p: 'P0', what: 'Check new S1/S2 overnight', why: 'Know incident landscape', link: 'https://incident.io/', tips: ['Oriol: Check severity, dig based on sev', 'Samir: Severity = customer impact'] },
        { id: 'm3', name: 'PagerDuty Dashboard', time: '3min', p: 'P0', what: 'Review overnight on-call', why: 'System stability check', link: 'https://gitlab.pagerduty.com/schedules/PNQCMBW', tips: ['Florbela created this', 'Business hours weekdays'] },
        { id: 'm4', name: 'Slack Starred Channels', time: '8min', p: 'P0', what: 'Read starred only', why: 'Stay informed without drowning', tips: ['Stephen: Filter heavily, star 3-5 max', '#dedicated-team, #dedicated-incidents, #dedicated-ea-ecosystems'] },
        { id: 'm5', name: 'TODO Quick Scan', time: '4min', p: 'P1', what: 'Scan urgent P0 only', why: 'Identify urgent', tips: ['Stephen: Morning scan, afternoon process', 'Bankruptcy >50 OK'] }
    ],
    ongoing: [
        { id: 'o1', name: 'S1/S2 Paged', trig: 'When paged', p: 'P0', est: '30-60min', what: 'Join 5min, IMOC protocol', why: 'Visible ownership', protocol: 'If leading: @eoc I got this one as IMOC tag @oriol @denham', tips: ['Florbela Feb 4: ALL S1/S2', 'Could be 2-5x daily'] },
        { id: 'o2', name: 'GDCMOC Incidents', trig: 'When fire', p: 'P1', est: '30-90min', what: 'Observe, ask, document', why: 'Best teacher', tips: ['Target: 2/week (30 total)', 'After: DM 2 questions', 'Evening: Document'] },
        { id: 'o3', name: 'Break-glass', trig: 'As requested', p: 'P0', est: '2-3min', what: 'Approve in Slack', why: 'Responsiveness', tips: ['Oriol: Daily routine', 'Retrospective'] },
        { id: 'o4', name: 'Renovate MRs', trig: 'When tagged', p: 'P2', est: '10-15min', what: 'Review dependencies', why: 'Security', tips: ['Samir: Check smoke tests', 'Amy: Not confident = no'] }
    ],
    evening: [
        { id: 'e1', name: 'TODO Deep Process', time: '15min', p: 'P1', what: 'Clear, escalate, complete', why: 'Keep manageable', tips: ['Stephen: Afternoon = process', 'Bankruptcy OK'] },
        { id: 'e2', name: 'Slack Evening Scan', time: '10min', p: 'P2', what: 'Catchup threads', why: 'Close loops', tips: ['Amy: Morning and evening', 'Catchup only'] },
        { id: 'e3', name: 'Tomorrow Prep', time: '5min', p: 'P1', what: 'Top 3, calendar', why: '5min saves 15min', tips: ['Reduces scramble'] },
        { id: 'e4', name: 'Journal Entry', time: '5min', p: 'P1', what: 'Today I learned...', why: 'Compounds 90 days', tips: ['Platform docs'] }
    ],
    weekly: {
        mon: [
            { id: 'mon1', t: '9:00-9:30', est: '30min', name: 'Weekend Switchboard', p: 'P0', what: 'Validate weekend', why: 'Closes Friday loop', link: 'https://console.gitlab-private.org/', tips: ['Oriol: Critical as Friday'] },
            { id: 'mon2', t: '14:00-15:00', est: '60min', name: 'Learning (Rotate)', p: 'P1', what: 'Craig/Stephen/Amy/Oriol', why: 'Systematic knowledge', tips: ['Prep 3 questions'] }
        ],
        tue: [
            { id: 'tue1', t: '9:00-9:30', est: '30min', name: 'Manager Sync Prep', p: 'P1', what: 'Observation/proposal', why: 'Visibility', tips: ['Florbela: Bring agenda'] },
            { id: 'tue2', t: '14:00-14:30', est: '30min', name: 'Incident Dashboard', p: 'P1', what: 'Check stalled, aging', why: 'Prevent aging', link: 'https://incident.io/', tips: ['Stephen: Few times/week'] }
        ],
        wed: [
            { id: 'wed1', t: '9:00-10:30', est: '90min', name: 'Grand Review', p: 'P1', what: 'Epic deep-dive', why: 'Mid-week checkpoint', tips: ['Stephen: Wednesday pattern'] }
        ],
        thu: [
            { id: 'thu1', t: '9:00-9:30', est: '30min', name: 'Friday Prep', p: 'P0', what: 'Review deployments', why: 'Friday needs this', link: 'https://console.gitlab-private.org/', tips: ['30min determines Friday'] },
            { id: 'thu2', t: '15:00-16:00', est: '60min', name: 'Failures + PIs', p: 'P1', what: 'Weekly review', why: 'Track health', tips: ['Stephen task'] },
            { id: 'thu3', t: '16:00-16:30', est: '30min', name: '1:1 Prep All 4', p: 'P1', what: 'Prep team', why: 'Thoughtful 1:1s', tips: ['Brendan expects YOUR agenda'] }
        ],
        fri: [
            { id: 'fri1', t: '9:00-10:00', est: '60min', name: 'SWITCHBOARD', p: 'P0', crit: true, what: 'Approve/delay/escalate', why: 'Most visible', rule: 'NEVER Friday fleet patches', link: 'https://console.gitlab-private.org/', tips: ['Oriol: THE hour', 'Week 1: Shadow'] },
            { id: 'fri2', t: '14:00-15:00', est: '60min', name: 'Week Review', p: 'P0', crit: true, what: 'Tag OneNote, score', why: 'Evidence', tips: ['Tag IMPORTANT/QUESTION'] },
            { id: 'fri3', t: '15:00-16:00', est: '60min', name: 'Next Week Plan', p: 'P1', what: 'Top 3, prep', why: 'Proactive', tips: ['Plan vs scramble'] }
        ]
    },
    milestones: [
        { day: 30, date: 'Mar 4', title: 'Operational', goal: 'Got maintenance', color: '#ec4899', items: ['RCA template', 'IMOC course', 'Release runbook', 'Maintenance doc', 'Oriol handback', 'Team sync'] },
        { day: 60, date: 'Apr 4', title: 'Platform Depth', goal: 'Understands platform', color: '#3b82f6', items: ['Platform diagram', 'Alert RACI', 'Patterns 10+', 'Alert catalog', 'Handover'] },
        { day: 90, date: 'May 4', title: 'Strategic', goal: 'Operationally fluent', color: '#10b981', items: ['Mission Roadmap 🔥', 'Playbook', '3 proposals', 'Improvements', 'Teaching'] }
    ]
};

export default function OperationalMastery() {
    const { isDark } = useTheme();
    const { toast } = useToast();
    const [state, setState] = useState(() => {
        const s = localStorage.getItem('ops-v1');
        if (s) {
            const saved = JSON.parse(s);
            return {
                morning: [...DATA.morning, ...(saved.customMorning || [])].map(t => ({ ...t, done: saved.morning?.find((st: any) => st.id === t.id)?.done || false })),
                ongoing: [...DATA.ongoing, ...(saved.customOngoing || [])].map(t => ({ ...t, count: saved.ongoing?.find((st: any) => st.id === t.id)?.count || 0 })),
                evening: [...DATA.evening, ...(saved.customEvening || [])].map(t => ({ ...t, done: saved.evening?.find((st: any) => st.id === t.id)?.done || false })),
                weekly: Object.keys(DATA.weekly).reduce((acc: any, d) => {
                    acc[d] = [...(DATA.weekly as any)[d], ...(saved.customWeekly?.[d] || [])].map((t: any) => ({ ...t, done: saved.weekly?.[d]?.find((st: any) => st.id === t.id)?.done || false }));
                    return acc;
                }, {}),
                prog: saved.prog || { inc: 0, docs: 0, sess: 0, wks: 1 },
                projects: saved.projects || [],
                customMorning: saved.customMorning || [],
                customOngoing: saved.customOngoing || [],
                customEvening: saved.customEvening || [],
                customWeekly: saved.customWeekly || {}
            };
        }
        return {
            morning: DATA.morning.map(t => ({ ...t, done: false })),
            ongoing: DATA.ongoing.map(t => ({ ...t, count: 0 })),
            evening: DATA.evening.map(t => ({ ...t, done: false })),
            weekly: Object.keys(DATA.weekly).reduce((acc: any, d) => { acc[d] = (DATA.weekly as any)[d].map((t: any) => ({ ...t, done: false })); return acc; }, {}),
            prog: { inc: 0, docs: 0, sess: 0, wks: 1 },
            projects: [],
            customMorning: [],
            customOngoing: [],
            customEvening: [],
            customWeekly: {}
        };
    });

    const [tab, setTab] = useState('today');
    const [exp, setExp] = useState<string | null>(null);
    const [edit, setEdit] = useState<Task | null>(null);
    const [showReset, setShowReset] = useState(false);
    const [showAdd, setShowAdd] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<{ taskId: string; category: string; taskName: string; isCustom: boolean } | null>(null);
    const [newTask, setNewTask] = useState({ name: '', what: '', why: '', tips: '', link: '', cat: 'morning', p: 'P1', time: '' });

    useEffect(() => {
        localStorage.setItem('ops-v1', JSON.stringify({
            morning: state.morning.map((t: Task) => ({ id: t.id, done: t.done })),
            ongoing: state.ongoing.map((t: Task) => ({ id: t.id, count: t.count })),
            evening: state.evening.map((t: Task) => ({ id: t.id, done: t.done })),
            weekly: Object.keys(state.weekly).reduce((acc: any, d) => { acc[d] = state.weekly[d].map((t: Task) => ({ id: t.id, done: t.done })); return acc; }, {}),
            prog: state.prog,
            projects: state.projects,
            customMorning: state.customMorning,
            customOngoing: state.customOngoing,
            customEvening: state.customEvening,
            customWeekly: state.customWeekly
        }));
    }, [state]);

    useEffect(() => {
        const check = () => {
            const now = new Date();
            if (now.getDay() === 0 && now.getHours() === 23 && now.getMinutes() >= 59 && localStorage.getItem('ops-reset') !== now.toDateString()) {
                setState((p: any) => ({
                    ...p,
                    morning: p.morning.map((t: Task) => ({ ...t, done: false })),
                    evening: p.evening.map((t: Task) => ({ ...t, done: false })),
                    weekly: Object.keys(p.weekly).reduce((acc: any, d) => { acc[d] = p.weekly[d].map((t: Task) => ({ ...t, done: false })); return acc; }, {}),
                    prog: { ...p.prog, wks: p.prog.wks + 1 }
                }));
                localStorage.setItem('ops-reset', now.toDateString());
            }
        };
        check();
        const int = setInterval(check, 30000);
        return () => clearInterval(int);
    }, []);

    const addTask = () => {
        if (!newTask.name.trim() || !newTask.what.trim()) {
            toast.warning('Please enter task name and what it is');
            return;
        }

        const task: Task = {
            id: `custom-${Date.now()}`,
            name: newTask.name,
            time: newTask.time || undefined,
            p: newTask.p,
            what: newTask.what,
            why: newTask.why,
            tips: newTask.tips.split('\n').filter(t => t.trim()),
            link: newTask.link || undefined,
            done: false,
            count: 0,
            custom: true
        };

        if (newTask.cat === 'morning') {
            setState(p => ({ ...p, morning: [...p.morning, task], customMorning: [...p.customMorning, task] }));
        } else if (newTask.cat === 'ongoing') {
            setState(p => ({ ...p, ongoing: [...p.ongoing, task], customOngoing: [...p.customOngoing, task] }));
        } else if (newTask.cat === 'evening') {
            setState(p => ({ ...p, evening: [...p.evening, task], customEvening: [...p.customEvening, task] }));
        } else if (newTask.cat.startsWith('week-')) {
            const day = newTask.cat.split('-')[1];
            setState(p => ({
                ...p,
                weekly: { ...p.weekly, [day]: [...p.weekly[day], task] },
                customWeekly: { ...p.customWeekly, [day]: [...(p.customWeekly[day] || []), task] }
            }));
        } else if (newTask.cat.startsWith('project-')) {
            setState(p => ({ ...p, projects: [...p.projects, task] }));
        }

        setShowAdd(false);
        setNewTask({ name: '', what: '', why: '', tips: '', link: '', cat: 'morning', p: 'P1', time: '' });
    };

    const deleteTask = (taskId: string, category: string) => {
        console.log('🗑️ Delete clicked:', { taskId, category });

        // Find the task to check if it's custom or system
        let taskName = '';
        let isCustom = false;

        const allTasks = [...state.morning, ...state.ongoing, ...state.evening];
        (Object.values(state.weekly) as Task[][]).forEach((dayTasks) => allTasks.push(...dayTasks));
        const task = allTasks.find(t => t.id === taskId);

        console.log('🔍 Found task:', task);

        if (task) {
            taskName = task.name;
            isCustom = task.custom || false;
        }

        // Show React confirmation modal instead of browser confirm()
        setDeleteConfirm({ taskId, category, taskName, isCustom });
    };

    const confirmDelete = () => {
        if (!deleteConfirm) return;

        const { taskId, category } = deleteConfirm;
        console.log('🗑️ Delete confirmed, proceeding...');

        if (category === 'morning') {
            setState(p => ({
                ...p,
                morning: p.morning.filter((t: Task) => t.id !== taskId),
                customMorning: p.customMorning.filter((t: Task) => t.id !== taskId)
            }));
        } else if (category === 'ongoing') {
            setState(p => ({ ...p, ongoing: p.ongoing.filter((t: Task) => t.id !== taskId), customOngoing: p.customOngoing.filter((t: Task) => t.id !== taskId) }));
        } else if (category === 'evening') {
            setState(p => ({ ...p, evening: p.evening.filter((t: Task) => t.id !== taskId), customEvening: p.customEvening.filter((t: Task) => t.id !== taskId) }));
        } else if (category.startsWith('weekly-')) {
            const day = category.split('-')[1];
            console.log('🗑️ Deleting from weekly day:', day);
            setState(p => ({
                ...p,
                weekly: { ...p.weekly, [day]: p.weekly[day].filter((t: Task) => t.id !== taskId) },
                customWeekly: { ...p.customWeekly, [day]: (p.customWeekly[day] || []).filter((t: Task) => t.id !== taskId) }
            }));
        }

        setDeleteConfirm(null);
        console.log('✅ Delete complete');
    };

    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const curr = dayNames[days.indexOf(days[new Date().getDay()])] || 'monday';

    const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';
    const dividerCls = isDark ? 'border-slate-700/50' : 'border-slate-100';

    const Card = ({ task, onTog, type, category }: { task: Task; onTog: () => void; type: string; category: string }) => {
        const isExp = exp === task.id;
        const isEdit = edit?.id === task.id;
        const pColor = task.p === 'P0' ? '#dc2626' : task.p === 'P1' ? '#f59e0b' : '#64748b';

        if (isEdit) {
            return (
                <div className={`p-4 rounded-xl border mb-2 ${isDark ? 'bg-slate-800/60 border-blue-500/30' : 'bg-white/80 border-blue-300'}`}>
                    <div className="flex justify-between mb-3">
                        <h4 className={`text-sm font-semibold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}><Edit className="w-3.5 h-3.5" /> Edit Task</h4>
                        <button onClick={() => setEdit(null)} className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}><X className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-2">
                        <input type="text" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                        <textarea value={edit.what} onChange={(e) => setEdit({ ...edit, what: e.target.value })} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                        <textarea value={edit.why} onChange={(e) => setEdit({ ...edit, why: e.target.value })} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                        <textarea value={edit.tips.join('\n')} onChange={(e) => setEdit({ ...edit, tips: e.target.value.split('\n').filter(t => t.trim()) })} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                        <input type="url" value={edit.link || ''} onChange={(e) => setEdit({ ...edit, link: e.target.value })} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                        <button onClick={() => {
                            if (category === 'morning') {
                                setState((p: any) => ({ ...p, morning: p.morning.map((t: Task) => t.id === edit.id ? edit : t) }));
                            } else if (category === 'ongoing') {
                                setState((p: any) => ({ ...p, ongoing: p.ongoing.map((t: Task) => t.id === edit.id ? edit : t) }));
                            } else if (category === 'evening') {
                                setState((p: any) => ({ ...p, evening: p.evening.map((t: Task) => t.id === edit.id ? edit : t) }));
                            } else if (category.startsWith('weekly-')) {
                                const day = category.split('-')[1];
                                setState((p: any) => ({ ...p, weekly: { ...p.weekly, [day]: p.weekly[day].map((t: Task) => t.id === edit.id ? edit : t) } }));
                            }
                            setEdit(null);
                        }} className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
                            <Save className="w-3.5 h-3.5" /> Save
                        </button>
                    </div>
                </div>
            );
        }

        const pBg = task.p === 'P0' ? (isDark ? 'bg-red-500/20' : 'bg-red-50') : task.p === 'P1' ? (isDark ? 'bg-amber-500/15' : 'bg-amber-50') : '';
        const pBadge = task.p === 'P0' ? 'bg-red-600 text-white' : task.p === 'P1' ? 'bg-amber-500 text-white' : isDark ? 'bg-slate-600 text-slate-300' : 'bg-slate-200 text-slate-600';

        return (
            <div className={`rounded-lg border transition-all ${task.done || task.count ? 'opacity-50' : ''} ${pBg} ${isDark ? 'border-slate-700/40' : 'border-slate-200'}`} style={{ borderLeftWidth: '3px', borderLeftColor: pColor }}>
                <div className="px-2.5 py-2 cursor-pointer" onClick={() => setExp(isExp ? null : task.id)}>
                    <div className="flex items-center gap-2">
                        {type === 'check' ? (
                            <input type="checkbox" checked={task.done || false} onChange={(e) => { e.stopPropagation(); onTog(); }} className="w-4 h-4 rounded cursor-pointer flex-shrink-0 accent-purple-500" />
                        ) : (
                            <div className="flex gap-1 flex-shrink-0">
                                <button onClick={(e) => { e.stopPropagation(); setState((p: any) => ({ ...p, ongoing: p.ongoing.map((t: Task) => t.id === task.id ? { ...t, count: Math.max(0, (t.count || 0) - 1) } : t) })); }} className={`px-1.5 py-0.5 rounded text-xs font-bold ${isDark ? 'bg-slate-600 hover:bg-slate-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}>−</button>
                                <button onClick={(e) => { e.stopPropagation(); onTog(); }} className="px-1.5 py-0.5 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-bold">+1</button>
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold flex items-center gap-1.5 ${task.done ? 'line-through opacity-60' : ''} ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                {task.name} {task.crit && <Flame className="w-3 h-3 text-orange-400 flex-shrink-0" />}
                            </div>
                            {task.what && <div className={`text-xs mt-0.5 line-clamp-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{task.what}</div>}
                            <div className={`text-xs flex items-center gap-1 mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                {(task.time || task.trig || task.t) && <span>{task.time || task.trig || task.t}</span>}
                                {task.est && <><span>·</span><Timer className="w-2.5 h-2.5" /><span>{task.est}</span></>}
                            </div>
                        </div>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-semibold flex-shrink-0 ${pBadge}`}>{task.p}</span>
                        {type === 'count' && <div className="text-base font-bold text-purple-400 min-w-[28px] text-center flex-shrink-0">{task.count}</div>}
                        <button onClick={(e) => { e.stopPropagation(); setEdit(task); }} className={`p-1 rounded flex-shrink-0 ${isDark ? 'hover:bg-slate-700 text-slate-600' : 'hover:bg-slate-100 text-slate-300'}`}>
                            <Edit className="w-3 h-3" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id, category); }} className="p-1 rounded flex-shrink-0 hover:bg-red-500/10 text-red-400/50 hover:text-red-400">
                            <Trash2 className="w-3 h-3" />
                        </button>
                        <span className={`text-xs flex-shrink-0 ${isDark ? 'text-slate-600' : 'text-slate-300'}`}>{isExp ? '▾' : '▸'}</span>
                    </div>
                </div>

                {isExp && (
                    <div className={`px-4 py-3 border-t text-sm ${isDark ? 'border-slate-700/40 bg-slate-900/40' : 'border-slate-100 bg-slate-50/60'}`}>
                        <div className="space-y-3">
                            {task.est && (
                                <div>
                                    <div className={`text-xs font-semibold uppercase mb-1 flex items-center gap-1 text-yellow-400`}><Timer className="w-3 h-3" /> Time</div>
                                    <div className={`pl-2 border-l-2 border-yellow-400 font-semibold ${isDark ? 'text-yellow-200' : 'text-yellow-700'}`}>{task.est}</div>
                                </div>
                            )}
                            <div>
                                <div className="text-xs font-semibold uppercase mb-1 text-yellow-400">What</div>
                                <div className={`pl-2 border-l-2 border-yellow-400 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{task.what}</div>
                            </div>
                            {task.tips && task.tips.length > 0 && (
                                <div>
                                    <div className={`text-xs font-semibold uppercase mb-1 flex items-center gap-1 text-purple-400`}><Lightbulb className="w-3 h-3" /> Tips</div>
                                    <div className="space-y-1">
                                        {task.tips.map((tip, i) => (
                                            <div key={i} className={`px-2 py-1.5 rounded text-xs border ${isDark ? 'bg-purple-900/20 text-slate-200 border-purple-500/20' : 'bg-purple-50 text-slate-700 border-purple-200'}`}>{tip}</div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {task.protocol && (
                                <div>
                                    <div className={`text-xs font-semibold uppercase mb-1 flex items-center gap-1 text-pink-400`}><AlertOctagon className="w-3 h-3" /> Protocol</div>
                                    <div className={`px-2 py-1.5 rounded border font-medium text-xs ${isDark ? 'bg-pink-900/20 text-pink-100 border-pink-500/20' : 'bg-pink-50 text-pink-900 border-pink-200'}`}>{task.protocol}</div>
                                </div>
                            )}
                            {task.rule && (
                                <div>
                                    <div className={`text-xs font-semibold uppercase mb-1 flex items-center gap-1 text-red-400`}><AlertTriangle className="w-3 h-3" /> Rule</div>
                                    <div className={`px-2 py-1.5 rounded border font-medium text-xs ${isDark ? 'bg-red-900/20 text-red-100 border-red-500/20' : 'bg-red-50 text-red-900 border-red-200'}`}>{task.rule}</div>
                                </div>
                            )}
                            <div>
                                <div className="text-xs font-semibold uppercase mb-1 text-green-400">Why</div>
                                <div className={`pl-2 border-l-2 border-green-400 italic text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{task.why}</div>
                            </div>
                            {task.link && (
                                <a href={task.link} target="_blank" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold">
                                    <ExternalLink className="w-3.5 h-3.5" /> Open Link
                                </a>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const mDone = state.morning.filter((t: Task) => t.done).length;
    const eDone = state.evening.filter((t: Task) => t.done).length;

    return (
        <div className="p-4 flex flex-col gap-3 min-h-full">

            {/* Compact Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className={`text-base font-semibold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                        <Target className="w-4 h-4 opacity-60" /> 90-Day Operational Mastery
                    </h2>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Week {state.prog.wks} of 12 · Auto-resets Sunday 11:59 PM
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setShowAdd(true)} className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" /> Add Task
                    </button>
                    <button onClick={() => setShowReset(true)} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                    </button>
                </div>
            </div>

            {/* Add Task Modal */}
            {showAdd && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowAdd(false)}>
                    <div className={`rounded-xl shadow-2xl p-6 max-w-lg w-full mx-4 border max-h-[90vh] overflow-y-auto ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`} onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className={`text-sm font-semibold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}><Plus className="w-4 h-4" /> Add Custom Task</h3>
                            <button onClick={() => setShowAdd(false)} className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}><X className="w-4 h-4" /></button>
                        </div>
                        <div className="space-y-3">
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Task Name *</label>
                                <input type="text" value={newTask.name} onChange={(e) => setNewTask(p => ({ ...p, name: e.target.value }))} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="e.g., Check RFH Queue" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Time/Duration</label>
                                    <input type="text" value={newTask.time} onChange={(e) => setNewTask(p => ({ ...p, time: e.target.value }))} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="5min or 9:00-9:30" />
                                </div>
                                <div>
                                    <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Priority</label>
                                    <select value={newTask.p} onChange={(e) => setNewTask(p => ({ ...p, p: e.target.value }))} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}>
                                        <option value="P0">P0 - Critical</option>
                                        <option value="P1">P1 - Important</option>
                                        <option value="P2">P2 - Optional</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Category *</label>
                                <select value={newTask.cat} onChange={(e) => setNewTask(p => ({ ...p, cat: e.target.value }))} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}>
                                    <option value="morning">Morning Routine</option>
                                    <option value="ongoing">Ongoing (with counter)</option>
                                    <option value="evening">Evening Routine</option>
                                    <option value="week-mon">Monday</option>
                                    <option value="week-tue">Tuesday</option>
                                    <option value="week-wed">Wednesday</option>
                                    <option value="week-thu">Thursday</option>
                                    <option value="week-fri">Friday</option>
                                    <option value="project-30">Day 30 Deliverable</option>
                                    <option value="project-60">Day 60 Deliverable</option>
                                    <option value="project-90">Day 90 Deliverable</option>
                                </select>
                            </div>
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>What (Description) *</label>
                                <textarea value={newTask.what} onChange={(e) => setNewTask(p => ({ ...p, what: e.target.value }))} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="What does this task involve?" />
                            </div>
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Why It Matters</label>
                                <textarea value={newTask.why} onChange={(e) => setNewTask(p => ({ ...p, why: e.target.value }))} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="Why is this important?" />
                            </div>
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Tips (one per line)</label>
                                <textarea value={newTask.tips} onChange={(e) => setNewTask(p => ({ ...p, tips: e.target.value }))} rows={2} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="Any tips or advice" />
                            </div>
                            <div>
                                <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Link (optional)</label>
                                <input type="url" value={newTask.link} onChange={(e) => setNewTask(p => ({ ...p, link: e.target.value }))} className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} placeholder="https://..." />
                            </div>
                            <button onClick={addTask} className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
                                <Plus className="w-4 h-4" /> Add Task
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Reset Modal */}
            {showReset && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className={`rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                        <div className="flex items-start gap-3 mb-4">
                            <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-red-500/20 flex items-center justify-center">
                                <AlertTriangle className="w-4 h-4 text-red-400" />
                            </div>
                            <div>
                                <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Reset Week?</h3>
                                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                    Unchecks all tasks, keeps progress counters, advances to Week {state.prog.wks + 1}.
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setShowReset(false)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>Cancel</button>
                            <button onClick={() => {
                                setState((p: any) => ({
                                    ...p,
                                    morning: p.morning.map((t: Task) => ({ ...t, done: false })),
                                    evening: p.evening.map((t: Task) => ({ ...t, done: false })),
                                    weekly: Object.keys(p.weekly).reduce((acc: any, d) => { acc[d] = p.weekly[d].map((t: Task) => ({ ...t, done: false })); return acc; }, {}),
                                    prog: { ...p.prog, wks: p.prog.wks + 1 }
                                }));
                                setShowReset(false);
                            }} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5">
                                <RotateCcw className="w-3.5 h-3.5" /> Reset
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setDeleteConfirm(null)}>
                    <div className={`rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`} onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-start gap-3 mb-4">
                            <div className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${deleteConfirm.isCustom ? 'bg-orange-500/20' : 'bg-red-500/20'}`}>
                                {deleteConfirm.isCustom ? <Trash2 className="w-4 h-4 text-orange-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
                            </div>
                            <div>
                                <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                    {deleteConfirm.isCustom ? 'Delete Custom Task?' : 'Delete System Task?'}
                                </h3>
                                <p className={`text-xs font-medium mb-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>"{deleteConfirm.taskName}"</p>
                                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {deleteConfirm.isCustom ? 'This will permanently remove your custom task.' : 'This is a default operational routine. You can re-add it later if needed.'}
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>Cancel</button>
                            <button onClick={confirmDelete} className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 ${deleteConfirm.isCustom ? 'bg-orange-600 hover:bg-orange-700' : 'bg-red-600 hover:bg-red-700'}`}>
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab Bar */}
            <div className={`flex gap-1 p-1 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200'}`}>
                {[
                    { id: 'today', label: 'Today' },
                    { id: 'week', label: 'Week' },
                    { id: 'progress', label: 'Progress' },
                    { id: 'projects', label: '30/60/90' },
                    { id: 'knowledge', label: 'Knowledge' }
                ].map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)} className={`flex-1 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab === t.id ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow' : isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'today' && (
                <div className="flex flex-col gap-3 flex-1">
                    {/* Morning + Evening side by side */}
                    <div className="grid grid-cols-2 gap-3">
                        {/* Morning */}
                        <div className={`rounded-xl border-2 overflow-hidden ${surfaceCls}`}>
                            <div className={`px-3 py-2.5 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-yellow-600/30 to-amber-600/15 border-yellow-500/40' : 'from-yellow-100 to-amber-50 border-yellow-300'}`}>
                                <h2 className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-yellow-300' : 'text-yellow-700'}`}>
                                    <Sun className="w-3.5 h-3.5" /> Morning
                                    <span className="font-normal opacity-60">9:00–9:30am</span>
                                </h2>
                                <div className={`px-2 py-0.5 rounded-full text-xs font-bold ${mDone === state.morning.length ? 'bg-green-500 text-white' : 'bg-yellow-500 text-white'}`}>{mDone}/{state.morning.length}</div>
                            </div>
                            <div className="p-2 space-y-1">
                                {state.morning.map((t: Task, i: number) => (
                                    <Card key={t.id} task={t} category="morning" onTog={() => setState((p: any) => ({ ...p, morning: p.morning.map((x: Task, idx: number) => idx === i ? { ...x, done: !x.done } : x) }))} type="check" />
                                ))}
                            </div>
                        </div>

                        {/* Evening */}
                        <div className={`rounded-xl border-2 overflow-hidden ${surfaceCls}`}>
                            <div className={`px-3 py-2.5 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-blue-600/30 to-indigo-600/15 border-blue-500/40' : 'from-blue-100 to-indigo-50 border-blue-300'}`}>
                                <h2 className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                                    <Moon className="w-3.5 h-3.5" /> Evening
                                    <span className="font-normal opacity-60">5:30–6:00pm</span>
                                </h2>
                                <div className={`px-2 py-0.5 rounded-full text-xs font-bold ${eDone === state.evening.length ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'}`}>{eDone}/{state.evening.length}</div>
                            </div>
                            <div className="p-2 space-y-1">
                                {state.evening.map((t: Task, i: number) => (
                                    <Card key={t.id} task={t} category="evening" onTog={() => setState((p: any) => ({ ...p, evening: p.evening.map((x: Task, idx: number) => idx === i ? { ...x, done: !x.done } : x) }))} type="check" />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Ongoing — full width */}
                    <div className={`rounded-xl border-2 overflow-hidden ${surfaceCls}`}>
                        <div className={`px-3 py-2.5 flex items-center border-b bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-violet-600/15 border-purple-500/40' : 'from-purple-100 to-violet-50 border-purple-300'}`}>
                            <h2 className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>
                                <RefreshCw className="w-3.5 h-3.5" /> Ongoing
                                <span className="font-normal opacity-60">Click +1 when it happens</span>
                            </h2>
                        </div>
                        <div className="p-2 grid grid-cols-2 gap-1">
                            {state.ongoing.map((t: Task, i: number) => (
                                <Card key={t.id} task={t} category="ongoing" onTog={() => setState((p: any) => ({ ...p, ongoing: p.ongoing.map((x: Task, idx: number) => idx === i ? { ...x, count: (x.count || 0) + 1 } : x) }))} type="count" />
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {tab === 'week' && (
                <div className="grid grid-cols-2 gap-3 flex-1 content-start">
                    {Object.entries(state.weekly).map(([d, tasks]: [string, any]) => {
                        const done = tasks.filter((t: Task) => t.done).length;
                        const isCurr = d === curr;
                        const isFri = d === 'fri';
                        const isMon = d === 'mon';

                        return (
                            <div key={d} className={`rounded-xl border overflow-hidden ${isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200'}`}>
                                <div className={`px-3 py-2 flex items-center justify-between border-b ${
                                    isCurr ? isDark ? 'bg-gradient-to-r from-yellow-600/30 to-amber-600/15 border-yellow-500/50' : 'bg-gradient-to-r from-yellow-100 to-amber-50 border-yellow-300'
                                    : isFri ? isDark ? 'bg-gradient-to-r from-orange-600/30 to-red-600/15 border-orange-500/40' : 'bg-gradient-to-r from-orange-100 to-red-50 border-orange-300'
                                    : dividerCls
                                }`}>
                                    <h2 className={`text-xs font-bold flex items-center gap-1.5 ${isCurr ? 'text-yellow-400' : isFri ? 'text-orange-400' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                        {isCurr && <MapPin className="w-3 h-3" />}
                                        {d.toUpperCase()}
                                        {isFri && <span className="px-1.5 py-0.5 bg-orange-500 text-white rounded font-semibold">KEY</span>}
                                        {isMon && <span className="px-1.5 py-0.5 bg-blue-500 text-white rounded font-semibold">START</span>}
                                    </h2>
                                    <div className={`px-2 py-0.5 rounded-full text-xs font-semibold ${done === tasks.length ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'}`}>
                                        {done}/{tasks.length}
                                    </div>
                                </div>
                                <div className="p-2 space-y-1">
                                    {tasks.map((t: Task, i: number) => (
                                        <Card key={t.id} task={t} category={`weekly-${d}`} onTog={() => setState((p: any) => ({ ...p, weekly: { ...p.weekly, [d]: p.weekly[d].map((x: Task, idx: number) => idx === i ? { ...x, done: !x.done } : x) } }))} type="check" />
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {tab === 'progress' && (
                <div className="flex flex-col gap-3 flex-1">
                    {/* Hero Score Panel */}
                    <div className={`rounded-xl border px-6 py-5 bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-violet-600/15 border-purple-500/40' : 'from-purple-100 to-violet-50 border-purple-300'}`}>
                        <div className="flex items-center gap-8">
                            <div className="flex-shrink-0 text-center">
                                <div className={`text-7xl font-black leading-none ${isDark ? 'text-purple-300' : 'text-purple-600'}`}>--</div>
                                <div className={`text-sm font-semibold mt-1 ${isDark ? 'text-purple-400' : 'text-purple-700'}`}>/10 Score</div>
                            </div>
                            <div className="flex-1">
                                <p className={`text-sm font-semibold mb-0.5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Leadership Effectiveness Score</p>
                                <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Complete Friday review to update your score</p>
                                <div className="flex gap-6">
                                    <div>
                                        <div className={`text-2xl font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{state.prog.wks}</div>
                                        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Weeks Done</div>
                                    </div>
                                    <div>
                                        <div className={`text-2xl font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{12 - state.prog.wks}</div>
                                        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Remaining</div>
                                    </div>
                                    <div>
                                        <div className={`text-2xl font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{Math.round((state.prog.wks / 12) * 100)}%</div>
                                        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Journey</div>
                                    </div>
                                    <div>
                                        <div className={`text-2xl font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{state.prog.inc + state.prog.docs + state.prog.sess}</div>
                                        <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Actions</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tracker Cards — 2x2 grid filling remaining space */}
                    <div className="grid grid-cols-2 gap-3 flex-1">
                        {[
                            { label: 'Incidents', k: 'inc', max: 30, c: '#ec4899', desc: 'S1/S2 incidents observed & documented', icon: Flame },
                            { label: 'Docs Written', k: 'docs', max: 7, c: '#3b82f6', desc: 'Technical documents contributed', icon: BookOpen },
                            { label: '1:1 Sessions', k: 'sess', max: 12, c: '#8b5cf6', desc: 'Team member 1:1 meetings held', icon: Users },
                            { label: 'Weeks Complete', k: 'wks', max: 12, c: '#22c55e', desc: '90-day journey weeks completed', icon: BarChart3 }
                        ].map(item => {
                            const val = state.prog[item.k];
                            const pct = Math.round((val / item.max) * 100);
                            const weekPace = state.prog.wks / 12;
                            const onTrack = item.k === 'wks' || val / item.max >= weekPace * 0.85;
                            const ItemIcon = item.icon;
                            return (
                                <div key={item.k} className={`rounded-xl border overflow-hidden flex flex-col ${isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200'}`}>
                                    {/* Card header */}
                                    <div className="px-5 py-3 border-b flex items-center justify-between flex-shrink-0" style={{ background: `linear-gradient(to right, ${item.c}35, ${item.c}10)`, borderBottomColor: `${item.c}40` }}>
                                        <div className="flex items-center gap-2">
                                            <ItemIcon className="w-4 h-4" style={{ color: item.c }} />
                                            <span className="text-sm font-bold" style={{ color: item.c }}>{item.label}</span>
                                        </div>
                                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${onTrack ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                            {onTrack ? 'On Track' : 'Behind'}
                                        </span>
                                    </div>
                                    {/* Card body */}
                                    <div className="flex-1 px-5 py-5 flex flex-col justify-between">
                                        <div>
                                            <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.desc}</p>
                                            {/* Big number */}
                                            <div className="flex items-end gap-2 mb-4">
                                                <span className="text-6xl font-black leading-none" style={{ color: item.c }}>{val}</span>
                                                <span className={`text-2xl font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>/ {item.max}</span>
                                                <span className={`text-base font-bold mb-1 ml-auto ${pct >= 80 ? 'text-green-400' : pct >= 50 ? 'text-amber-400' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>{pct}%</span>
                                            </div>
                                            {/* Progress bar */}
                                            <div className={`h-4 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                                                <div className="h-full rounded-full transition-all duration-300 flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, 2)}%`, background: item.c }}>
                                                    {pct >= 15 && <span className="text-white text-xs font-bold">{pct}%</span>}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Controls */}
                                        <div className="flex items-center gap-2 mt-4">
                                            <button onClick={() => setState((p: any) => ({ ...p, prog: { ...p.prog, [item.k]: Math.max(0, p.prog[item.k] - 1) } }))} className={`w-10 h-10 rounded-xl flex-shrink-0 font-bold text-xl ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>−</button>
                                            <input type="number" value={val} onChange={(e) => setState((p: any) => ({ ...p, prog: { ...p.prog, [item.k]: Math.min(item.max, Math.max(0, parseInt(e.target.value) || 0)) } }))} className={`flex-1 px-3 py-2.5 rounded-xl border text-center text-base font-bold ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`} />
                                            <button onClick={() => setState((p: any) => ({ ...p, prog: { ...p.prog, [item.k]: Math.min(item.max, p.prog[item.k] + 1) } }))} className="w-10 h-10 rounded-xl flex-shrink-0 font-bold text-xl text-white" style={{ background: item.c }}>+</button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {tab === 'projects' && (
                <div className="grid grid-cols-3 gap-3 flex-1 content-start">
                    {DATA.milestones.map(m => (
                        <div key={m.day} className={`rounded-xl border overflow-hidden ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`} style={{ borderLeftWidth: '3px', borderLeftColor: m.color }}>
                            <div className={`px-5 py-3 flex items-center gap-4 border-b ${dividerCls} ${isDark ? 'bg-slate-800/50' : 'bg-white/80'}`}>
                                <div>
                                    <div className="text-lg font-bold" style={{ color: m.color }}>Day {m.day}</div>
                                    <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{m.date} · {m.title}</div>
                                </div>
                                <div className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${isDark ? 'bg-slate-700/50 text-slate-200' : 'bg-slate-50 text-slate-700'}`}>
                                    <Target className="w-3.5 h-3.5 flex-shrink-0 opacity-50" /> {m.goal}
                                </div>
                            </div>
                            <div className={`p-3 space-y-1.5 ${isDark ? 'bg-slate-900/20' : 'bg-slate-50/40'}`}>
                                <div className={`text-xs font-semibold uppercase tracking-wide mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Must Ship</div>
                                {m.items.map((item, i) => (
                                    <div key={i} className={`px-3 py-2 rounded-lg text-sm border ${isDark ? 'bg-slate-800/50 border-slate-700/40 text-slate-200' : 'bg-white/70 border-slate-100 text-slate-700'}`}>□ {item}</div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {tab === 'knowledge' && (
                <div className="flex flex-col gap-3 flex-1">

                    {/* GDCMOC Protocol */}
                    <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-red-900/10 border-red-500/30' : 'bg-red-50/60 border-red-200'}`}>
                        <div className={`px-3 py-2.5 flex items-center gap-2 border-b bg-gradient-to-r ${isDark ? 'from-red-600/30 to-rose-600/15 border-red-500/50' : 'from-red-100 to-rose-50 border-red-300'}`}>
                            <AlertOctagon className="w-3.5 h-3.5 text-red-400" />
                            <h2 className="text-xs font-bold text-red-400">GDCMOC Protocol — Florbela's Requirement</h2>
                        </div>
                        <div className="p-2 grid grid-cols-4 gap-2">
                            {[
                                { title: 'During Incident', items: ['Join Slack immediately', 'Observe silently', 'Note: Component? Who leads?', 'Watch tool sequence'] },
                                { title: 'After Incident', items: ['Within 1hr: DM engineer', '"Can I ask 2 questions?"', 'Focus on decisions', 'Not technical details'] },
                                { title: 'Evening', items: ['Document what I learned', 'Add to patterns tracker', 'Note tribal knowledge'] },
                                { title: 'When You Lead', items: ['"@eoc I got this one as IMOC"', 'Tag @oriol @denham', 'Establishes trust'] }
                            ].map((col, i) => (
                                <div key={i} className={`p-2 rounded-lg ${isDark ? 'bg-black/30 border border-red-500/20' : 'bg-white/70 border border-red-200'}`}>
                                    <div className={`text-xs font-bold uppercase mb-1.5 pb-1 border-b ${isDark ? 'text-red-400 border-red-500/20' : 'text-red-600 border-red-200'}`}>{col.title}</div>
                                    {col.items.map((item, j) => (
                                        <div key={j} className={`mb-0.5 pl-2 border-l-2 border-red-400 text-xs ${isDark ? 'text-red-100' : 'text-red-900'}`}>{item}</div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Person knowledge cards — 2-column grid */}
                    <div className="grid grid-cols-2 gap-3">
                    {[
                        {
                            name: 'Oriol — Strategic Gap',
                            color: '#ef4444',
                            Icon: Target,
                            items: [
                                { t: 'The Mission', d: '3 Questions by Day 90: What are our responsibilities? What problems do we tackle? What is our Roadmap? Gap between good EM and Senior Manager thinking.' },
                                { t: 'Friday/Monday Most Critical', d: 'Especially Fridays and Mondays — your most important operational days.' },
                                { t: 'NEVER Friday Fleet Patches', d: 'Need all maintenance windows finished. EU windows start Tuesday, must complete before fleet patch.' }
                            ]
                        },
                        {
                            name: 'Samir — Incident Frameworks',
                            color: '#8b5cf6',
                            Icon: BookOpen,
                            items: [
                                { t: 'Severity = Customer Impact', d: 'S1 = Down | S2 = Major | S3/S4 = Lesser. NOT about technical complexity.' },
                                { t: 'Manager Escalates When', d: 'Urgency OR roadmap discussions. Otherwise: EOC handles escalation.' },
                                { t: 'Pages = Be Aware OR Need Help', d: 'Know which purpose when you are paged.' },
                                { t: 'Pause/Resume Pattern', d: 'Manual fix → Pause → MR deployed → Resume to verify.' },
                                { t: 'KTLO vs RFH', d: 'KTLO = Corrective actions. RFH ≠ KTLO. Different categories.' },
                                { t: 'Tamland Forecasting', d: 'Provides capacity recommendations — engineers can disagree with data.' }
                            ]
                        },
                        {
                            name: 'Florbela — Critical Protocols',
                            color: '#ec4899',
                            Icon: AlertOctagon,
                            items: [
                                { t: 'IMOC Protocol (every incident you lead)', d: '@eoc I got this one as IMOC — tag @oriol @denham. Establishes trust, shows ownership.' },
                                { t: 'S1/S2 Paging (from Feb 4)', d: 'Paged automatically for ALL S1/S2. Keep on vigil, support on-caller.' },
                                { t: 'LLM Flagging', d: 'Using AI: [text] | My assessment: [text]. People very sensitive to LLM text.' },
                                { t: 'Technical Credibility', d: 'Work on small changes outside critical path. Repeated 7+ times Oct–Jan.' }
                            ]
                        },
                        {
                            name: 'Stephen — Operational Systems',
                            color: '#3b82f6',
                            Icon: RefreshCw,
                            items: [
                                { t: 'Filter Everything', d: 'Largely ignore, leverage filters heavily. Star only 3–5 channels.' },
                                { t: 'TODO: Morning Scan, Afternoon Process', d: 'Morning = triage. Afternoon = deep process. Bankruptcy OK.' },
                                { t: 'Wednesday Grand Review', d: 'Mid-week epic check. Prevent too much WIP.' },
                                { t: 'Dashboard Reviews', d: 'Few times/week: Incident.io, PagerDuty, Unplanned PIs.' }
                            ]
                        },
                        {
                            name: 'Brendan — Team Dynamics',
                            color: '#22c55e',
                            Icon: Users,
                            items: [
                                { t: 'Stop/Start Work (Feb 9)', d: 'Work postponed mid-flight. ClickHouse, Cloudflare, OpenBao. Learn to say NO.' },
                                { t: 'Borrowing People', d: 'We are not overflow capacity. Push back when overcommitted.' },
                                { t: 'Too Much WIP', d: 'Obsess over perfect v1 vs iterating. Rachel: Making Work Visible.' },
                                { t: 'Team Sync Need', d: 'Start weekly sync by Week 6. Design reviews, technical discussions.' },
                                { t: 'Your Context Overload', d: 'Bandwidth challenging. Product syncs 2x/week. Use Stephen filters.' }
                            ]
                        }
                    ].map(person => (
                        <div key={person.name} className={`rounded-xl border-2 overflow-hidden ${surfaceCls}`} style={{ borderLeftWidth: '3px', borderLeftColor: person.color }}>
                            <div className="px-3 py-2.5 flex items-center gap-2 border-b" style={{ background: `linear-gradient(to right, ${person.color}40, ${person.color}20)`, borderColor: `${person.color}60` }}>
                                <person.Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: person.color }} />
                                <h2 className="text-xs font-bold" style={{ color: person.color }}>{person.name}</h2>
                            </div>
                            <div className="p-2 space-y-1">
                                {person.items.map((item, i) => (
                                    <div key={i} className={`px-2.5 py-1.5 rounded border-l-2 ${isDark ? 'bg-slate-900/30' : 'bg-slate-50'}`} style={{ borderLeftColor: person.color }}>
                                        <div className="text-xs font-semibold" style={{ color: person.color }}>{item.t}</div>
                                        <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.d}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                    </div>

                </div>
            )}

        </div>
    );
}