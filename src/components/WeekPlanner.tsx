// src/components/WeekPlanner.tsx
// v1.9.1 - CONTRAST IMPROVED + MODALS RESTORED

import { useReducer, useEffect, useState } from 'react';
import { Calendar, Lightbulb, Plus, Trash2, CheckCircle2, Circle, BarChart3, Zap, AlertTriangle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';

interface Idea {
  id: string;
  text: string;
  type: 'do' | 'schedule' | 'delegate' | 'delete';
  progress?: number;
  scheduledDay?: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  completed: boolean;
}

type Action =
  | { type: 'SET_IDEAS'; ideas: Idea[] }
  | { type: 'ADD_IDEA'; idea: Idea }
  | { type: 'DELETE_IDEA'; id: string }
  | { type: 'UPDATE_IDEA'; id: string; updates: Partial<Idea> }
  | { type: 'TOGGLE_COMPLETE'; id: string };

function reducer(state: Idea[], action: Action): Idea[] {
  switch (action.type) {
    case 'SET_IDEAS':
      return action.ideas;
    case 'ADD_IDEA':
      return [action.idea, ...state];
    case 'DELETE_IDEA':
      return state.filter(i => i.id !== action.id);
    case 'UPDATE_IDEA':
      return state.map(i => i.id === action.id ? { ...i, ...action.updates } : i);
    case 'TOGGLE_COMPLETE':
      return state.map(i => i.id === action.id ? { ...i, completed: !i.completed } : i);
    default:
      return state;
  }
}

const WeekPlanner = ({ dailyActions = [] }: any) => {
  const { isDark } = useTheme();
  const { toast } = useToast();
  const STORAGE_KEY = 'compass-week-v2';
  const [ideas, dispatch] = useReducer(reducer, []);
  const [filter, setFilter] = useState<'all' | 'do' | 'schedule' | 'delegate' | 'delete'>('all');
  const [captureText, setCaptureText] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [selected, setSelected] = useState<Idea | null>(null);
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState<Idea['type']>('schedule');
  const [editProgress, setEditProgress] = useState<Idea | null>(null);
  const [confirmNextWeek, setConfirmNextWeek] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; context: string } | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    loadItems();
    setInitialized(true);
  }, []);

  const loadItems = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        dispatch({ type: 'SET_IDEAS', ideas: data.ideas || [] });
      } catch (e) {
        console.error('Load error:', e);
      }
    }
  };

  useEffect(() => {
    if (!initialized) return;
    const data = { ideas, weekStart: new Date().toISOString().split('T')[0] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [ideas, initialized]);

  const TYPE_LABELS: Record<string, string> = { do: 'DO', schedule: 'SCH', delegate: 'DEL', delete: 'DEL' };
  const getIcon = (t: Idea['type']) => TYPE_LABELS[t] || t.toUpperCase();

  const getColor = (t: Idea['type']) => ({
    do: isDark ? 'bg-emerald-900/30 border-emerald-500' : 'bg-emerald-100 border-emerald-600',
    schedule: isDark ? 'bg-amber-900/30 border-amber-500' : 'bg-amber-100 border-amber-600',
    delegate: isDark ? 'bg-sky-900/30 border-sky-500' : 'bg-sky-100 border-sky-600',
    delete: isDark ? 'bg-rose-900/30 border-rose-500' : 'bg-rose-100 border-rose-600'
  }[t]);

  const getLabel = (t: Idea['type']) => ({
    do: 'DO',
    schedule: 'SCHEDULE',
    delegate: 'DELEGATE',
    delete: 'DELETE'
  }[t]);

  const pullFromDaily = async () => {
    try {
      // ✅ v2.0.5 FIX: Fetch actions directly from database (like DailyActions does)
      const { dataManager } = await import('../services/dataManager');
      const allActions = await dataManager.getAllActions();
      
      if (!allActions?.length) {
        toast.info('No Daily actions available');
        return;
      }

      const critical = allActions.filter((a: any) => !a.completed);
      if (!critical.length) {
        toast.info('No incomplete actions to pull');
        return;
      }

      const existingTexts = ideas.map(i => i.text.toLowerCase());
      const newActions = critical.filter((a: any) => !existingTexts.includes(a.item.toLowerCase()));

      if (!newActions.length) {
        toast.info('All actions already pulled');
        return;
      }

      const today = new Date().getDay();
      const dayMap: Array<Idea['scheduledDay']> = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

      const priorityMap: { [key: string]: Idea['type'] } = {
        'critical': 'do',
        'important': 'schedule',
        'opportunity': 'schedule'
      };

      newActions.forEach((a: any) => {
        const type = priorityMap[a.priority?.toLowerCase()] || 'schedule';
        dispatch({
          type: 'ADD_IDEA',
          idea: {
            id: `pull-${Date.now()}-${Math.random()}`,
            text: a.item,
            type: type,
            scheduledDay: dayMap[today],
            progress: type === 'do' ? 0 : undefined,
            completed: false
          }
        });
      });

      toast.success(`Pulled ${newActions.length} action${newActions.length > 1 ? 's' : ''}`);
    } catch (error) {
      console.error('❌ Failed to pull from Daily:', error);
      toast.error('Failed to pull actions');
    }
  };

  const addQuick = () => {
    if (!captureText.trim()) return;

    dispatch({
      type: 'ADD_IDEA',
      idea: {
        id: `idea-${Date.now()}`,
        text: captureText,
        type: 'schedule',
        completed: false
      }
    });

    setCaptureText('');
    toast.success('Saved!');
  };

  const addNew = () => {
    if (!newText.trim()) return;

    dispatch({
      type: 'ADD_IDEA',
      idea: {
        id: `idea-${Date.now()}`,
        text: newText,
        type: newType,
        progress: newType === 'do' ? 0 : undefined,
        completed: false
      }
    });

    setNewText('');
    setShowNew(false);
    toast.success('Added!');
  };

  const scheduleIdea = (idea: Idea, day: Idea['scheduledDay']) => {
    dispatch({ type: 'UPDATE_IDEA', id: idea.id, updates: { scheduledDay: day } });
    setShowSchedule(false);
    setSelected(null);
    toast.success(`Scheduled for ${day?.toUpperCase()}`);
  };

  const deleteIdea = (id: string, context: string = 'default') => {
    setDeleteConfirm({ id, context });
  };

  const confirmDelete = () => {
    if (!deleteConfirm) return;
    dispatch({ type: 'DELETE_IDEA', id: deleteConfirm.id });
    setDeleteConfirm(null);

    if (deleteConfirm.context === 'matrix') {
      setShowSchedule(false);
      setSelected(null);
    }
  };

  const updateType = (id: string, type: Idea['type']) => {
    const updates: Partial<Idea> = { type };
    if (type === 'do') {
      updates.progress = 0;
    } else {
      updates.progress = undefined;
    }
    dispatch({ type: 'UPDATE_IDEA', id, updates });
  };

  const moveDay = (id: string, day: string) => {
    if (day === 'inbox') {
      dispatch({ type: 'UPDATE_IDEA', id, updates: { scheduledDay: undefined } });
    } else {
      dispatch({ type: 'UPDATE_IDEA', id, updates: { scheduledDay: day as Idea['scheduledDay'] } });
    }
  };

  const toggleDone = (id: string) => {
    dispatch({ type: 'TOGGLE_COMPLETE', id });
  };

  const startNextWeek = () => {
    const completed = ideas.filter(i => i.completed);
    const incomplete = ideas.filter(i => !i.completed);

    const resetIncomplete = incomplete.map(i => {
      if (i.type === 'do' && i.progress !== undefined) {
        return { ...i, progress: 0 };
      }
      return i;
    });

    dispatch({ type: 'SET_IDEAS', ideas: resetIncomplete });
    setConfirmNextWeek(false);
    setShowReview(false);

    toast.success(`Started next week! Deleted ${completed.length} completed, kept ${incomplete.length} incomplete`);
  };

  const unscheduled = ideas.filter(i => !i.scheduledDay);
  const filtered = unscheduled.filter(i => filter === 'all' || i.type === filter);
  const scheduled = ideas.filter(i => i.scheduledDay);
  const getDay = (d: Idea['scheduledDay']) => scheduled.filter(i => i.scheduledDay === d);

  const progress = scheduled.length === 0 ? 0 : Math.round((scheduled.filter(i => i.completed).length / scheduled.length) * 100);
  const done = scheduled.filter(i => i.completed).length;
  const critical = scheduled.filter(i => i.type === 'do' && !i.completed).length;

  const days: Array<{ k: Idea['scheduledDay']; l: string }> = [
    { k: 'mon', l: 'Monday' },
    { k: 'tue', l: 'Tuesday' },
    { k: 'wed', l: 'Wednesday' },
    { k: 'thu', l: 'Thursday' },
    { k: 'fri', l: 'Friday' },
    { k: 'sat', l: 'Saturday' },
    { k: 'sun', l: 'Sunday' }
  ];

  return (
    <div className="p-2 space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className={`text-3xl font-bold flex items-center gap-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            <Calendar className="w-8 h-8 text-blue-600" />
            Week Planner
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Eisenhower Matrix + Weekly Execution</p>
        </div>
        <div className="flex gap-2">
          <button onClick={pullFromDaily} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-lg">
            <Zap className="w-4 h-4 inline mr-2" />Pull from Daily
          </button>
          <button onClick={() => setShowReview(true)} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium shadow-lg">
            <BarChart3 className="w-4 h-4 inline mr-2" />Weekly Review
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Progress', value: `${progress}%`, color: 'blue' },
          { label: 'Strategic', value: ideas.filter(i => i.type === 'do').length, color: 'purple' },
          { label: 'Critical', value: critical, color: 'red' },
          { label: 'Done', value: done, color: 'green' }
        ].map((stat, idx) => (
          <div 
            key={idx}
            className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-lg p-4 shadow-sm border ${
              isDark ? 'border-slate-700/30' : 'border-slate-200/40'
            }`}
            style={{
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)'
            }}
          >
            <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{stat.label}</p>
            <p className={`text-2xl font-bold text-${stat.color}-600`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Ideas Inbox */}
        <div 
          className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl p-6 shadow-lg border ${
            isDark ? 'border-slate-700/30' : 'border-slate-200/40'
          }`}
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: isDark 
              ? '0 8px 32px rgba(0, 0, 0, 0.3)' 
              : '0 8px 32px rgba(0, 0, 0, 0.08)'
          }}
        >
          <div className="flex justify-between mb-4">
            <h2 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Ideas Inbox ({filtered.length})</h2>
            <button onClick={() => setShowNew(true)} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium shadow-lg"><Plus className="w-4 h-4 inline mr-1" />New</button>
          </div>

          <div className={`border-l-4 border-blue-400 p-3 rounded-lg mb-4 ${isDark ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
            <p className={`text-xs ${isDark ? 'text-blue-300' : 'text-blue-900'}`}>Unscheduled ideas. Click "Plan & Prioritize" to categorize and schedule.</p>
          </div>

          <div className="flex gap-2 mb-4 flex-wrap">
            {[{ k: 'all', l: 'All' }, { k: 'do', l: 'DO' }, { k: 'schedule', l: 'SCHEDULE' }, { k: 'delegate', l: 'DELEGATE' }, { k: 'delete', l: 'DELETE' }].map(f => (
              <button key={f.k} onClick={() => setFilter(f.k as any)} className={`px-3 py-1 rounded text-xs font-medium ${filter === f.k ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>{f.l}</button>
            ))}
          </div>

          <div className="space-y-2 max-h-[350px] overflow-y-auto mb-4">
            {filtered.map(idea => (
              <div 
                key={idea.id} 
                className={`rounded-lg p-3 border-2 ${getColor(idea.type)}`}
                style={{
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)'
                }}
              >
                <div className="flex gap-2 mb-2">
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-current/10 opacity-70">{getIcon(idea.type)}</span>
                  <p className={`text-sm flex-1 font-medium ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{idea.text}</p>
                  <button onClick={() => deleteIdea(idea.id, 'inbox')} className="text-red-600 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="flex gap-2">
                  <select value={idea.type} onChange={(e) => updateType(idea.id, e.target.value as Idea['type'])} className={`text-xs px-2 py-1 border rounded flex-1 font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`}>
                    <option value="do">DO</option>
                    <option value="schedule">SCHEDULE</option>
                    <option value="delegate">DELEGATE</option>
                    <option value="delete">DELETE</option>
                  </select>
                  <button onClick={() => { setSelected(idea); setShowSchedule(true); }} className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700 font-medium">Plan & Prioritize</button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className={`text-center py-8 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>No unscheduled ideas</p>}
          </div>

          {/* Glass Whiteboard */}
          <div className={`pt-4 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              <h3 className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Glass Whiteboard</h3>
            </div>
            <div className={`border-l-4 border-yellow-400 p-2 rounded mb-3 ${isDark ? 'bg-yellow-900/20' : 'bg-yellow-50'}`}>
              <p className={`text-xs flex items-center gap-1 ${isDark ? 'text-yellow-300' : 'text-yellow-900'}`}><Lightbulb className="w-3 h-3" /> Quick capture - Saved as "SCHEDULE"</p>
            </div>
            <textarea value={captureText} onChange={(e) => setCaptureText(e.target.value)} placeholder="Quick thought..." className={`w-full h-20 p-2 border rounded text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-400' : 'bg-white border-slate-300'}`} />
            <button onClick={addQuick} disabled={!captureText.trim()} className="w-full mt-2 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded disabled:opacity-50 text-sm font-medium shadow-lg">Save</button>
          </div>
        </div>

        {/* Week Grid */}
        <div 
          className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl p-6 shadow-lg border ${
            isDark ? 'border-slate-700/30' : 'border-slate-200/40'
          }`}
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: isDark 
              ? '0 8px 32px rgba(0, 0, 0, 0.3)' 
              : '0 8px 32px rgba(0, 0, 0, 0.08)'
          }}
        >
          <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Week Grid</h2>
          <div className="space-y-2">
            {days.map(day => {
              const dayIdeas = getDay(day.k);
              const isToday = new Date().getDay() === (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(day.k || ''));
              return (
                <div 
                  key={day.k} 
                  className={`border-2 rounded-lg p-3 ${
                    isToday 
                      ? isDark ? 'border-blue-500 bg-blue-900/20' : 'border-blue-500 bg-blue-50' 
                      : isDark ? 'border-slate-700 bg-slate-900/40' : 'border-slate-200 bg-white/60'
                  }`}
                  style={{
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)'
                  }}
                >
                  <div className="flex justify-between mb-2">
                    <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{day.l}</h3>
                    {isToday && <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded font-medium">Today</span>}
                  </div>
                  {dayIdeas.length === 0 ? <p className={`text-xs italic ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No items</p> : dayIdeas.map(idea => (
                    <div 
                      key={idea.id} 
                      className={`rounded p-2 border-2 mb-2 flex gap-2 ${getColor(idea.type)}`}
                      style={{
                        backdropFilter: 'blur(6px)',
                        WebkitBackdropFilter: 'blur(6px)'
                      }}
                    >
                      <button onClick={() => toggleDone(idea.id)} className="mt-0.5">
                        {idea.completed ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Circle className="w-4 h-4 text-slate-400" />}
                      </button>
                      <div className="flex-1">
                        <div className="flex gap-2">
                          <span className="text-xs font-bold opacity-50">{getIcon(idea.type)}</span>
                          <p className={`text-xs ${idea.completed ? isDark ? 'line-through text-slate-400' : 'line-through text-slate-500' : isDark ? 'font-medium text-slate-100' : 'font-medium text-slate-900'}`}>{idea.text}</p>
                        </div>
                        {idea.progress !== undefined && (
                          <div className="mt-2">
                            <div className={`flex justify-between text-xs mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}><span>Progress</span><span className="font-bold">{idea.progress}%</span></div>
                            <div className={`w-full rounded-full h-1.5 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}><div className="h-1.5 rounded-full" style={{ width: `${idea.progress}%`, backgroundColor: 'var(--accent-hex)' }}></div></div>
                          </div>
                        )}
                        <div className="flex gap-1 mt-2">
                          <select value={idea.type} onChange={(e) => updateType(idea.id, e.target.value as Idea['type'])} className={`text-xs px-2 py-1 border rounded ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`}>
                            <option value="do">DO</option>
                            <option value="schedule">SCH</option>
                            <option value="delegate">DEL</option>
                          </select>
                          <select value="" onChange={(e) => e.target.value && moveDay(idea.id, e.target.value)} className={`text-xs px-2 py-1 border rounded ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`}>
                            <option value="">Move →</option>
                            {days.filter(d => d.k !== day.k).map(d => <option key={d.k} value={d.k}>{d.l}</option>)}
                            <option value="inbox">Inbox</option>
                          </select>
                          {idea.type === 'do' && <button onClick={() => setEditProgress(idea)} className={`text-xs px-2 py-1 rounded font-medium ${isDark ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>%</button>}
                        </div>
                      </div>
                      <button onClick={() => deleteIdea(idea.id, 'weekgrid')} className="text-red-600 hover:bg-red-50 p-1 rounded"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Plan & Prioritize Modal */}
      {showSchedule && selected && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
          onClick={() => { setShowSchedule(false); setSelected(null); }}
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <div
            className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-3xl w-full border ${
              isDark ? 'border-slate-700/40' : 'border-slate-200/60'
            }`}
            onClick={(e) => e.stopPropagation()}
            style={{
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)',
              boxShadow: isDark
                ? '0 25px 80px rgba(0, 0, 0, 0.6)'
                : '0 25px 80px rgba(0, 0, 0, 0.25)'
            }}
          >
            <h3 className={`text-2xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Plan & Prioritize</h3>
            <p className={`text-sm p-3 rounded mb-6 font-medium ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-50 text-slate-900'}`}>{selected.text}</p>
            <h4 className={`font-bold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>Step 1: Categorize (Eisenhower)</h4>
            <p className={`text-xs mb-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Click a quadrant to set priority type:</p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button onClick={() => updateType(selected.id, 'do')} className={`p-4 border-2 rounded-lg text-left ${isDark ? 'bg-emerald-900/30 border-emerald-600 hover:bg-emerald-900/50' : 'bg-emerald-100 border-emerald-700 hover:bg-emerald-200'}`}>
                <p className={`font-bold text-lg ${isDark ? 'text-emerald-400' : 'text-emerald-900'}`}>DO</p>
                <p className={`text-xs font-medium ${isDark ? 'text-emerald-500' : 'text-emerald-800'}`}>Important + Urgent</p>
              </button>
              <button onClick={() => updateType(selected.id, 'schedule')} className={`p-4 border-2 rounded-lg text-left ${isDark ? 'bg-amber-900/30 border-amber-600 hover:bg-amber-900/50' : 'bg-amber-100 border-amber-700 hover:bg-amber-200'}`}>
                <p className={`font-bold text-lg ${isDark ? 'text-amber-400' : 'text-amber-900'}`}>SCHEDULE</p>
                <p className={`text-xs font-medium ${isDark ? 'text-amber-500' : 'text-amber-800'}`}>Important + Not Urgent</p>
              </button>
              <button onClick={() => updateType(selected.id, 'delegate')} className={`p-4 border-2 rounded-lg text-left ${isDark ? 'bg-sky-900/30 border-sky-600 hover:bg-sky-900/50' : 'bg-sky-100 border-sky-700 hover:bg-sky-200'}`}>
                <p className={`font-bold text-lg ${isDark ? 'text-sky-400' : 'text-sky-900'}`}>DELEGATE</p>
                <p className={`text-xs font-medium ${isDark ? 'text-sky-500' : 'text-sky-800'}`}>Not Important + Urgent</p>
              </button>
              <button onClick={() => deleteIdea(selected.id, 'matrix')} className={`p-4 border-2 rounded-lg text-left ${isDark ? 'bg-rose-900/30 border-rose-600 hover:bg-rose-900/50' : 'bg-rose-100 border-rose-700 hover:bg-rose-200'}`}>
                <p className={`font-bold text-lg ${isDark ? 'text-rose-400' : 'text-rose-900'}`}>DELETE</p>
                <p className={`text-xs font-medium ${isDark ? 'text-rose-500' : 'text-rose-800'}`}>Not Important + Not Urgent</p>
              </button>
            </div>
            <h4 className={`font-bold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>Step 2: Choose Day</h4>
            <div className="grid grid-cols-4 gap-2 mb-6">
              {days.map(d => <button key={d.k} onClick={() => scheduleIdea(selected, d.k)} className={`px-4 py-2 rounded text-sm font-medium ${isDark ? 'bg-slate-700 text-slate-200 hover:bg-blue-600 hover:text-white' : 'bg-slate-100 text-slate-900 hover:bg-blue-600 hover:text-white'}`}>{d.l.slice(0, 3)}</button>)}
            </div>
            <button onClick={() => { setShowSchedule(false); setSelected(null); }} className={`w-full px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
          </div>
        </div>
      )}

      {/* Add New Modal */}
      {showNew && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <div
            className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-2xl w-full border ${
              isDark ? 'border-slate-700/40' : 'border-slate-200/60'
            }`}
            style={{
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)'
            }}
          >
            <h3 className={`text-2xl font-bold mb-6 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Add Idea</h3>
            <textarea value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="Idea..." className={`w-full h-32 p-3 border rounded mb-4 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300'}`} autoFocus />
            <select value={newType} onChange={(e) => setNewType(e.target.value as Idea['type'])} className={`w-full p-3 border rounded mb-6 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`}>
              <option value="do">DO</option>
              <option value="schedule">SCHEDULE</option>
              <option value="delegate">DELEGATE</option>
            </select>
            <div className="flex gap-3">
              <button onClick={addNew} className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg">Save</button>
              <button onClick={() => { setShowNew(false); setNewText(''); }} className={`px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Progress Editor Modal */}
      {editProgress && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <div
            className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-md w-full border ${
              isDark ? 'border-slate-700/40' : 'border-slate-200/60'
            }`}
            style={{
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)'
            }}
          >
            <h3 className={`text-2xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Update Progress</h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{editProgress.text}</p>
            <input type="number" min="0" max="100" value={editProgress.progress || 0} onChange={(e) => setEditProgress({ ...editProgress, progress: parseInt(e.target.value) })} className={`w-full p-3 border rounded mb-6 text-center text-2xl font-bold ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`} />
            <div className="flex gap-3">
              <button onClick={() => { dispatch({ type: 'UPDATE_IDEA', id: editProgress.id, updates: { progress: editProgress.progress } }); setEditProgress(null); }} className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg">Save</button>
              <button onClick={() => setEditProgress(null)} className={`px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Review Modal */}
      {showReview && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <div
            className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-2xl w-full border ${
              isDark ? 'border-slate-700/40' : 'border-slate-200/60'
            }`}
            style={{
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)'
            }}
          >
            <h3 className={`text-2xl font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}><BarChart3 className="w-6 h-6" /> Weekly Review</h3>
            <div className="space-y-4 mb-6">
              <div className={`p-4 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <p className={`text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Week Progress</p>
                <p className={`text-3xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{progress}%</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-lg ${isDark ? 'bg-green-900/20' : 'bg-green-50'}`}>
                  <p className={`text-sm font-semibold mb-2 ${isDark ? 'text-green-300' : 'text-green-700'}`}>Completed</p>
                  <p className={`text-2xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>{done}</p>
                </div>
                <div className={`p-4 rounded-lg ${isDark ? 'bg-red-900/20' : 'bg-red-50'}`}>
                  <p className={`text-sm font-semibold mb-2 ${isDark ? 'text-red-300' : 'text-red-700'}`}>Incomplete</p>
                  <p className={`text-2xl font-bold ${isDark ? 'text-red-400' : 'text-red-600'}`}>{scheduled.length - done}</p>
                </div>
              </div>
            </div>
            {!confirmNextWeek ? (
              <div className="flex gap-3">
                <button onClick={() => setConfirmNextWeek(true)} className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold">Start Next Week</button>
                <button onClick={() => setShowReview(false)} className={`px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
              </div>
            ) : (
              <div>
                <div className={`p-4 rounded-lg mb-4 border-2 ${isDark ? 'bg-amber-900/20 border-amber-500' : 'bg-amber-50 border-amber-300'}`}>
                  <p className={`text-sm font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-amber-300' : 'text-amber-900'}`}><AlertTriangle className="w-4 h-4" /> Start Next Week?</p>
                  <p className={`text-xs ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>This will delete all completed items and keep incomplete items. Progress resets to 0%.</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={startNextWeek} className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold">Confirm</button>
                  <button onClick={() => setConfirmNextWeek(false)} className={`px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)'
          }}
        >
          <div
            className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-md w-full border ${
              isDark ? 'border-slate-700/40' : 'border-slate-200/60'
            }`}
            style={{
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)'
            }}
          >
            <h3 className={`text-2xl font-bold mb-4 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}><Trash2 className="w-6 h-6 text-red-400" /> Delete Idea?</h3>
            <p className={`mb-6 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>This idea will be permanently removed.</p>
            <div className="flex gap-3">
              <button onClick={confirmDelete} className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold">Delete</button>
              <button onClick={() => setDeleteConfirm(null)} className={`px-6 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-900'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeekPlanner;
