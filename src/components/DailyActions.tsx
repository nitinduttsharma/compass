// src/components/DailyActions.tsx
// v1.9.3 RESTORED + v2.0.5 async fixes + vibrant mode support

import { useState, useEffect } from 'react';
import { ActionItem } from '../types';
import { dataManager } from '../services/dataManager';
import { useTheme } from '../context/ThemeContext';
import { Plus, Edit, Trash2, Filter, X, Save, CheckCircle2, Eye, EyeOff, Calendar, Flame, AlertCircle } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { getVibrantColor } from '../utils/d3-helpers';
import { statusColors } from '../constants/colors';

interface DailyActionsProps {
  people: Array<{ name: string; role: string; score: number; lastInteraction: string; category: string }>;
}

const DailyActions = ({ people }: DailyActionsProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [editingAction, setEditingAction] = useState<ActionItem | null>(null);
  const [filterPerson, setFilterPerson] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [newAction, setNewAction] = useState<Omit<ActionItem, 'id' | 'createdDate' | 'completed'>>({
    priority: 'important',
    item: '',
    category: '',
    impact: '',
    person: ''
  });

  useEffect(() => {
    loadActions();
  }, []);

  // ✅ v2.0.5 FIX: Use async getAllActions
  const loadActions = async () => {
    try {
      const allActions = await dataManager.getAllActions();
      setActions(allActions);
    } catch (error) {
      console.error('❌ Failed to load actions:', error);
    }
  };

  // ✅ v2.0.5 FIX: Use async addActionAsync
  const addAction = async () => {
    if (!newAction.item.trim()) {
      toast.warning('Please enter action description');
      return;
    }

    try {
      await dataManager.addActionAsync({
        ...newAction,
        completed: false
      });

      await loadActions();
      resetForm();
    } catch (error) {
      console.error('❌ Failed to add action:', error);
      toast.error('Failed to save action');
    }
  };

  const updateAction = async () => {
    if (!editingAction || !editingAction.item.trim()) {
      toast.warning('Please enter action description');
      return;
    }

    try {
      await dataManager.updateActionAsync(editingAction.id, {
        priority: editingAction.priority,
        item: editingAction.item,
        category: editingAction.category,
        impact: editingAction.impact,
        person: editingAction.person,
        dueDate: editingAction.dueDate
      });

      await loadActions();
      setEditingAction(null);
    } catch (error) {
      console.error('❌ Failed to update action:', error);
      toast.error('Failed to update action');
    }
  };

  const resetForm = () => {
    setNewAction({
      priority: 'important',
      item: '',
      category: '',
      impact: '',
      person: ''
    });
    setShowAddForm(false);
    setEditingAction(null);
  };

  // ✅ v2.0.5 FIX: Use async toggleActionCompleteAsync
  const toggleComplete = async (id: string) => {
    try {
      const action = actions.find(a => a.id === id);
      await dataManager.toggleActionCompleteAsync(id);

      if (action && !action.completed && (action.priority === 'critical' || action.priority === 'important')) {
        setTimeout(() => {
          toast.success(`Action completed! Delivery evidence auto-created: "${action.item}"`);
        }, 300);
      }

      await loadActions();
    } catch (error) {
      console.error('❌ Failed to toggle action:', error);
    }
  };

  const deleteAction = (id: string) => {
    setDeleteConfirm(id);
  };

  // ✅ v2.0.5 FIX: Use async deleteActionAsync
  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    
    try {
      await dataManager.deleteActionAsync(deleteConfirm);
      await loadActions();
      setDeleteConfirm(null);
    } catch (error) {
      console.error('❌ Failed to delete:', error);
      toast.error('Failed to delete action');
    }
  };

  const startEdit = (action: ActionItem) => {
    setEditingAction({...action});
    setShowAddForm(false);
  };

  const clearFilters = () => {
    setFilterPerson('');
    setFilterCategory('');
    setFilterPriority('');
  };

  let filteredActions = actions;

  if (filterPerson && filterPerson !== '') {
    filteredActions = filteredActions.filter(a => {
      if (!a.person) return false;
      const actionPerson = a.person.toLowerCase();
      const filterValue = filterPerson.toLowerCase();
      return actionPerson.includes(filterValue) || filterValue.includes(actionPerson);
    });
  }

  if (filterCategory && filterCategory !== '') {
    filteredActions = filteredActions.filter(a =>
      a.category && a.category.toLowerCase().includes(filterCategory.toLowerCase())
    );
  }

  if (filterPriority && filterPriority !== '') {
    filteredActions = filteredActions.filter(a => a.priority === filterPriority);
  }

  const activeActions = filteredActions.filter(a => !a.completed);
  const completedActions = filteredActions.filter(a => a.completed);

  const criticalActions = activeActions.filter(a => a.priority === 'critical');
  const importantActions = activeActions.filter(a => a.priority === 'important');
  const opportunities = activeActions.filter(a => a.priority === 'opportunity');

  const needsAttention = people.filter(p => {
    // ✅ FIX: Handle missing lastInteraction field
    if (!p.lastInteraction) return p.score < 75;
    
    const match = p.lastInteraction.match(/(\d+)/);
    const days = match ? parseInt(match[0]) : 30;
    return p.score < 75 || days > 5;
  });

  const uniqueCategories = Array.from(new Set(actions.map(a => a.category).filter(Boolean)));

  const renderActionForm = (isEdit: boolean) => {
    const currentAction = isEdit ? editingAction : newAction;
    if (!currentAction) return null;

    const handleChange = (field: keyof ActionItem, value: any) => {
      if (isEdit) {
        setEditingAction(prev => prev ? {...prev, [field]: value} : null);
      } else {
        setNewAction(prev => ({...prev, [field]: value}));
      }
    };

    return (
      <div className={`mb-6 p-6 rounded-xl border-2 glass-blur-md ${isDark ? 'bg-slate-800/60 border-green-500/30' : 'bg-white/80 border-green-300'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-bold text-lg ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {isEdit ? 'Edit Action' : 'Add New Action'}
          </h3>
          <button onClick={resetForm} className={`p-2 rounded-lg transition-smooth hover:bg-slate-700 ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Priority</label>
              <select value={currentAction.priority} onChange={(e) => handleChange('priority', e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                <option value="critical">Critical</option>
                <option value="important">Important</option>
                <option value="opportunity">Opportunity</option>
              </select>
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Category</label>
              <input type="text" value={currentAction.category} onChange={(e) => handleChange('category', e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g., Team Dev" />
            </div>
          </div>

          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Action Item</label>
            <textarea value={currentAction.item} onChange={(e) => handleChange('item', e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`} rows={3} placeholder="What needs to be done?" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Impact</label>
              <input type="text" value={currentAction.impact} onChange={(e) => handleChange('impact', e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Why this matters" />
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Person (Optional)</label>
              <select value={currentAction.person || ''} onChange={(e) => handleChange('person', e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                <option value="">-- Select person --</option>
                {people.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
              </select>
            </div>
          </div>

          <button onClick={isEdit ? updateAction : addAction} className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-smooth shadow-lg focus:ring-2 focus:ring-green-500 focus:outline-none flex items-center justify-center gap-2">
            {isEdit ? <><Save className="w-4 h-4" /> Save Changes</> : <><Plus className="w-4 h-4" /> Add Action</>}
          </button>
        </div>
      </div>
    );
  };

  const renderActionItem = (action: ActionItem, isCompleted: boolean = false) => {
    const priorityConfig = {
      critical: {
        borderColor: getVibrantColor(statusColors.error, isVibrantMode),
        bgColor: isDark ? 'bg-red-900/20' : 'bg-red-50',
        dot: 'bg-red-500',
        label: 'CRITICAL',
        badgeBg: 'bg-red-500/20',
        badgeText: 'text-red-400',
        badgeBorder: 'border-red-500/30'
      },
      important: {
        borderColor: getVibrantColor(statusColors.warning, isVibrantMode),
        bgColor: isDark ? 'bg-yellow-900/20' : 'bg-yellow-50',
        dot: 'bg-amber-400',
        label: 'IMPORTANT',
        badgeBg: 'bg-yellow-500/20',
        badgeText: 'text-yellow-400',
        badgeBorder: 'border-yellow-500/30'
      },
      opportunity: {
        borderColor: getVibrantColor(statusColors.success, isVibrantMode),
        bgColor: isDark ? 'bg-green-900/20' : 'bg-green-50',
        dot: 'bg-green-500',
        label: 'OPPORTUNITY',
        badgeBg: 'bg-green-500/20',
        badgeText: 'text-green-400',
        badgeBorder: 'border-green-500/30'
      }
    };

    const config = priorityConfig[action.priority];

    return (
      <div
        key={action.id}
        className={`p-4 rounded-xl border-l-4 ${config.bgColor} glass-blur-sm ${isCompleted ? 'opacity-60' : 'hover-lift'} transition-smooth`}
        style={{
          borderLeftColor: config.borderColor,
          boxShadow: isDark ? '0 4px 16px rgba(0, 0, 0, 0.2)' : '0 4px 16px rgba(0, 0, 0, 0.05)'
        }}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
            <input
              type="checkbox"
              checked={action.completed}
              onChange={() => toggleComplete(action.id)}
              className="mt-1 w-5 h-5 text-green-600 rounded cursor-pointer focus:ring-2 focus:ring-green-500 transition-smooth"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase px-2.5 py-1 rounded border ${config.badgeBg} ${config.badgeText} ${config.badgeBorder}`}>
                  <span className={`w-2 h-2 rounded-full ${config.dot}`} />
                  {config.label}
                </span>
                {action.category && (
                  <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    • {action.category}
                  </span>
                )}
                {action.person && (
                  <span className="text-xs text-blue-400 font-medium">@ {action.person}</span>
                )}
              </div>
              <p className={`text-sm font-medium leading-relaxed ${isCompleted ? isDark ? 'line-through text-slate-500' : 'line-through text-slate-400' : isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {action.item}
              </p>
              {action.impact && (
                <p className={`text-xs mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Impact: {action.impact}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2">
            {!isCompleted && (
              <button onClick={() => startEdit(action)} className={`p-2 rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'text-blue-400 hover:text-blue-300 hover:bg-slate-700' : 'text-blue-600 hover:text-blue-700 hover:bg-blue-50'}`} title="Edit">
                <Edit className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => deleteAction(action.id)} className={`p-2 rounded-lg transition-smooth focus:ring-2 focus:ring-red-500 focus:outline-none ${isDark ? 'text-red-400 hover:text-red-300 hover:bg-slate-700' : 'text-red-600 hover:text-red-700 hover:bg-red-50'}`} title="Delete">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const hasActiveFilters = filterPerson || filterCategory || filterPriority;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl shadow p-6 border glass-blur-md ${isDark ? 'border-slate-700/50' : 'border-slate-200/50'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-semibold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            <Filter className="w-5 h-5" />
            Filter Actions
          </h3>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-sm text-blue-500 hover:text-blue-400 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none px-3 py-1.5 rounded-lg transition-smooth">
              ✕ Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Person</label>
            <select value={filterPerson} onChange={(e) => setFilterPerson(e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              <option value="">All People</option>
              {people.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Category</label>
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              <option value="">All Categories</option>
              {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Priority</label>
            <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="important">Important</option>
              <option value="opportunity">Opportunity</option>
            </select>
          </div>
        </div>
      </div>

      {/* Critical Actions */}
      <div className={`rounded-xl shadow-lg p-6 border-2 glass-blur-md ${isDark ? 'bg-gradient-to-r from-red-900/20 to-orange-900/20 border-red-500/30' : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-300'}`}>
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-2xl font-bold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            <Flame className="w-6 h-6 text-red-500" />
            Critical Actions — Do Today
          </h2>
          <button onClick={() => { setShowAddForm(!showAddForm); setEditingAction(null); }} className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-smooth shadow-lg focus:ring-2 focus:ring-green-500 focus:outline-none flex items-center gap-1.5">
            {showAddForm ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Add Action</>}
          </button>
        </div>

        {showAddForm && renderActionForm(false)}
        {editingAction && renderActionForm(true)}

        <div className="space-y-3">
          {criticalActions.length === 0 && importantActions.length === 0 ? (
            <div className={`text-center py-12 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <CheckCircle2 className="w-14 h-14 mx-auto mb-4 text-green-400 opacity-70" />
              <p className="text-lg font-semibold mb-2">No critical actions!</p>
              <p className="text-sm">Great job staying on top of priorities</p>
            </div>
          ) : (
            <>
              {criticalActions.map(action => renderActionItem(action))}
              {importantActions.map(action => renderActionItem(action))}
            </>
          )}
        </div>
      </div>

      {/* Completed Actions */}
      {completedActions.length > 0 && (
        <div className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl shadow p-6 border glass-blur-md ${isDark ? 'border-slate-700/50' : 'border-slate-200/50'}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              Completed Actions
            </h2>
            <button onClick={() => setShowCompleted(!showCompleted)} className={`px-4 py-2 text-sm rounded-lg font-medium transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none flex items-center gap-1.5 ${isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {showCompleted ? <><EyeOff className="w-3.5 h-3.5" /> Hide</> : <><Eye className="w-3.5 h-3.5" /> Show</>} ({completedActions.length})
            </button>
          </div>
          {showCompleted && (
            <div className="space-y-3">
              {completedActions.map(action => renderActionItem(action, true))}
            </div>
          )}
        </div>
      )}

      {/* Today's Focus */}
      <div className={`rounded-xl shadow-lg p-6 border-2 glass-blur-md ${isDark ? 'bg-blue-900/20 border-blue-500/30' : 'bg-blue-50 border-blue-300'}`}>
        <h3 className={`text-lg font-bold mb-4 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}><Calendar className="w-5 h-5 text-blue-500" /> Today's Focus</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { label: 'Must Do', value: criticalActions.length + importantActions.length, sublabel: 'Critical + Important', color: 'red' },
            { label: 'Check-Ins', value: needsAttention.length, sublabel: 'Relationships', color: 'yellow' },
            { label: 'Quick Wins', value: opportunities.length, sublabel: 'Available today', color: 'green' }
          ].map((stat, idx) => (
            <div key={idx} className={`p-4 rounded-lg glass-blur-sm border ${isDark ? 'bg-slate-800/50 border-slate-700/30' : 'bg-white/60 border-slate-200'}`}>
              <p className={`font-semibold mb-2 text-sm ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{stat.label}</p>
              <p className={`text-3xl font-bold text-${stat.color}-500 font-feature-settings-tabular`}>{stat.value}</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.sublabel}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Delete Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50 glass-blur-xl">
          <div className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-2xl p-8 max-w-md w-full border shadow-2xl ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`} style={{backdropFilter: 'blur(32px)', WebkitBackdropFilter: 'blur(32px)'}}>
            <h3 className={`text-2xl font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Delete Action?</h3>
            <p className={`${isDark ? 'text-slate-300' : 'text-slate-600'} mb-6`}>This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={confirmDelete} className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-smooth shadow-lg focus:ring-2 focus:ring-red-500 focus:outline-none">
                Delete
              </button>
              <button onClick={() => setDeleteConfirm(null)} className={`px-6 py-3 rounded-lg font-medium transition-smooth focus:ring-2 focus:ring-slate-500 focus:outline-none ${isDark ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailyActions;
