// src/components/RoadmapDashboard.tsx
// v1.9.0 - COMPLETE with universal vibrant mode

import React, { useState, useEffect } from 'react';
import { dataManager } from '../services/dataManager';
import type { Project, Person } from '../types';
import { useTheme } from '../context/ThemeContext';
import { Trash2, XCircle, ClipboardList, Calendar, User, Target } from 'lucide-react';
import { categoryColors, statusColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';

type ViewMode = 'single' | 'multi' | 'full-year' | 'all-active' | 'backlog';
type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';

interface RoadmapDashboardProps {
  people?: Person[];
  onUpdate?: () => void;
}

const RoadmapDashboard: React.FC<RoadmapDashboardProps> = ({ people = [], onUpdate }) => {
  const { isDark, isVibrantMode } = useTheme();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedQuarter, setSelectedQuarter] = useState<Quarter>('Q4');
  const [selectedFY, setSelectedFY] = useState<string>('FY26');
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  const [selectedQuarters, setSelectedQuarters] = useState<Quarter[]>(['Q1']);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  // Delete confirmation modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

  const generateFiscalYears = (): string[] => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    
    let fyYear = year;
    if (month === 1) fyYear = year - 1;
    
    const startFY = (fyYear % 100) + 1;
    const years: string[] = [];
    for (let i = 0; i < 6; i++) {
      years.push(`FY${startFY + i}`);
    }
    return years;
  };

  const [fiscalYears] = useState<string[]>(generateFiscalYears());
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'not-started' as Project['status'],
    quarter: `${selectedQuarter} ${selectedFY}`,
    dri: '',
    priority: 'p1' as Project['priority']
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const projects = await dataManager.getAllProjects();
      setProjects(projects);
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const getDynamicTitle = (): string => {
    switch (viewMode) {
      case 'backlog': return 'Backlog';
      case 'all-active': return 'Active Projects';
      case 'full-year': return `FY${selectedFY.substring(2)} Portfolio`;
      case 'multi': return `${selectedQuarters.join(' + ')} ${selectedFY}`;
      default: return `${selectedQuarter} ${selectedFY} Projects`;
    }
  };

  const getSubtitle = (): string => {
    switch (viewMode) {
      case 'backlog': return 'Parked and on-hold projects';
      case 'all-active': return 'In-progress across all quarters';
      case 'full-year': return `All quarters for ${selectedFY}`;
      case 'multi': return `Selected quarters for ${selectedFY}`;
      default: return 'Team deliverables • GitLab FY (Q1=Feb-Apr, Q2=May-Jul, Q3=Aug-Oct, Q4=Nov-Jan)';
    }
  };

  const getFilteredProjects = (): Project[] => {
    switch (viewMode) {
      case 'backlog': return projects.filter(p => p.quarter === 'Backlog' || p.status === 'on-hold' || p.status === 'parked');
      case 'all-active': return projects.filter(p => p.status === 'in-progress' || p.status === 'on-track');
      case 'full-year': return projects.filter(p => p.quarter?.includes(selectedFY) && p.quarter !== 'Backlog');
      case 'multi': return projects.filter(p => selectedQuarters.some(q => p.quarter?.startsWith(q) && p.quarter?.includes(selectedFY)));
      default: return projects.filter(p => p.quarter === `${selectedQuarter} ${selectedFY}`);
    }
  };

  const filteredProjects = getFilteredProjects();

  const stats = {
    total: filteredProjects.length,
    complete: filteredProjects.filter(p => p.status === 'complete').length,
    active: filteredProjects.filter(p => p.status === 'in-progress' || p.status === 'on-track').length,
    blocked: filteredProjects.filter(p => p.status === 'blocked').length,
    onHold: filteredProjects.filter(p => p.status === 'on-hold' || p.status === 'parked').length
  };

  // Vibrant color helpers
  const getStatColor = (type: string): string => {
    const map: Record<string, string> = {
      total: categoryColors.technical,
      complete: statusColors.success,
      active: categoryColors.technical,
      blocked: statusColors.error,
      onHold: categoryColors.leadership
    };
    return getVibrantColor(map[type] || categoryColors.technical, isVibrantMode);
  };

  const getStatusVibrantColor = (status: Project['status']): string => {
    const map: Record<string, string> = {
      'complete': statusColors.success,
      'on-track': categoryColors.technical,
      'in-progress': categoryColors.technical,
      'blocked': statusColors.error,
      'at-risk': statusColors.warning,
      'on-hold': categoryColors.leadership,
      'parked': categoryColors.strategic,
      'not-started': categoryColors.strategic
    };
    return getVibrantColor(map[status] || categoryColors.technical, isVibrantMode);
  };

  const getPriorityVibrantColor = (priority: Project['priority']): string => {
    const map: Record<string, string> = {
      'p0': statusColors.critical,
      'p1': statusColors.error,
      'p2': statusColors.warning
    };
    return getVibrantColor(map[priority] || statusColors.warning, isVibrantMode);
  };

  const getTeamCapacity = () => {
    if (viewMode !== 'single' || people.length === 0) return null;
    
    const quarterProjects = projects.filter(p => p.quarter === `${selectedQuarter} ${selectedFY}`);
    const capacityByPerson: { [key: string]: { active: number; completed: number } } = {};
    const teamMembers = people.filter(p => p.category === 'team');
    
    teamMembers.forEach(person => {
      const personProjects = quarterProjects.filter(p => p.dri === person.name);
      capacityByPerson[person.name] = {
        active: personProjects.filter(p => p.status !== 'complete' && p.status !== 'parked' && p.status !== 'on-hold').length,
        completed: personProjects.filter(p => p.status === 'complete').length
      };
    });
    
    return capacityByPerson;
  };

  const teamCapacity = getTeamCapacity();

  const toggleQuarter = (quarter: Quarter) => {
    setSelectedQuarters(prev => 
      prev.includes(quarter) ? prev.filter(q => q !== quarter) : [...prev, quarter]
    );
  };

  const handleAddProject = async () => {
    const quarterValue = viewMode === 'backlog' ? 'Backlog' : `${selectedQuarter} ${selectedFY}`;

    try {
      await dataManager.addProjectAsync({
        name: formData.name,
        description: formData.description,
        status: formData.status,
        quarter: quarterValue,
        dri: formData.dri,
        priority: formData.priority,
        targetDate: new Date().toISOString().split('T')[0],
        completion: 0,
      });
      await loadData();
      setShowAddForm(false);
      resetForm();
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to add project:', err);
    }
  };

  const handleUpdateProject = async (project: Project, updates: Partial<Project>) => {
    try {
      await dataManager.updateProjectAsync(project.id, { ...project, ...updates });
      await loadData();
      setEditingProject(null);
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to update project:', err);
    }
  };

  const confirmDeleteProject = (projectId: string) => {
    setProjectToDelete(projectId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;
    
    try {
      await dataManager.deleteProjectAsync(projectToDelete);
      await loadData();
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
    
    setShowDeleteConfirm(false);
    setProjectToDelete(null);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      status: 'not-started',
      quarter: `${selectedQuarter} ${selectedFY}`,
      dri: '',
      priority: 'p1'
    });
  };

  const getStatusColor = (status: Project['status']) => {
    switch (status) {
      case 'complete': return 'text-green-400';
      case 'on-track': case 'in-progress': return 'text-blue-400';
      case 'blocked': return 'text-red-400';
      case 'on-hold': case 'parked': return 'text-purple-400';
      case 'at-risk': return 'text-yellow-400';
      default: return 'text-slate-400';
    }
  };

  const getStatusEmoji = (status: Project['status']) => {
    switch (status) {
      case 'complete': return '✅';
      case 'on-track': return '🟢';
      case 'in-progress': return '🔵';
      case 'blocked': return '🔴';
      case 'at-risk': return '🟡';
      case 'on-hold': return '⏸️';
      case 'parked': return '🅿️';
      default: return '📋';
    }
  };

  const getPriorityLabel = (priority: Project['priority']) => {
    switch (priority) {
      case 'p0': return 'P0 - Critical';
      case 'p1': return 'P1 - High';
      case 'p2': return 'P2 - Medium';
      default: return priority;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{getDynamicTitle()}</h2>
          <p className={`text-sm mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{getSubtitle()}</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)} 
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-smooth font-semibold shadow-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          + Add Project
        </button>
      </div>

      {/* View Mode Selector */}
      <div className={`glass-blur-md p-6 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200/50'}`}>
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>View Mode</label>
            <select 
              value={viewMode} 
              onChange={(e) => setViewMode(e.target.value as ViewMode)} 
              className={`px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
            >
              <option value="single">Single Quarter</option>
              <option value="multi">Multi-Quarter</option>
              <option value="full-year">Full Year</option>
              <option value="all-active">All Active</option>
              <option value="backlog">Backlog</option>
            </select>
          </div>

          {(viewMode === 'single' || viewMode === 'multi') && (
            <>
              {viewMode === 'single' ? (
                <div>
                  <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Quarter</label>
                  <select 
                    value={selectedQuarter} 
                    onChange={(e) => setSelectedQuarter(e.target.value as Quarter)} 
                    className={`px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
                  >
                    <option value="Q1">Q1 (Feb-Apr)</option>
                    <option value="Q2">Q2 (May-Jul)</option>
                    <option value="Q3">Q3 (Aug-Oct)</option>
                    <option value="Q4">Q4 (Nov-Jan)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Select Quarters</label>
                  <div className="flex gap-2">
                    {(['Q1', 'Q2', 'Q3', 'Q4'] as Quarter[]).map(q => {
                      const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
                      const isSelected = selectedQuarters.includes(q);
                      
                      return (
                        <button 
                          key={q} 
                          onClick={() => toggleQuarter(q)} 
                          className={`px-4 py-2.5 rounded-lg font-medium transition-all duration-300 focus:ring-2 focus:ring-blue-500 focus:outline-none`}
                          style={{
                            backgroundColor: isSelected ? vibrantBlue : isDark ? '#334155' : '#f1f5f9',
                            color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#475569',
                            boxShadow: isSelected && isVibrantMode ? `0 0 15px ${vibrantBlue}60` : undefined,
                            filter: isSelected && isVibrantMode ? getVibrantGlow(vibrantBlue, true) : undefined
                          }}
                        >
                          {q}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {viewMode !== 'backlog' && viewMode !== 'all-active' && (
            <div>
              <label className={`text-xs font-semibold block mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Fiscal Year</label>
              <select 
                value={selectedFY} 
                onChange={(e) => setSelectedFY(e.target.value)} 
                className={`px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
              >
                {fiscalYears.map(fy => <option key={fy} value={fy}>{fy}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Stats with Vibrant */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { key: 'total', value: stats.total, label: 'Total', color: 'blue' },
          { key: 'complete', value: stats.complete, label: 'Complete', color: 'green' },
          { key: 'active', value: stats.active, label: 'Active', color: 'blue' },
          { key: 'blocked', value: stats.blocked, label: 'Blocked', color: 'red' },
          { key: 'onHold', value: stats.onHold, label: 'On Hold', color: 'purple' }
        ].map((stat, idx) => {
          const vibrantColor = getStatColor(stat.key);
          const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.5);
          
          return (
            <div 
              key={idx} 
              className={`glass-blur-md p-6 text-center rounded-xl border transition-all duration-300`}
              style={{
                backgroundColor: isDark ? '#1e293b80' : '#ffffff80',
                borderColor: isDark ? '#334155' : '#e2e8f0',
                boxShadow: isVibrantMode ? `0 0 20px ${vibrantColor}30` : undefined
              }}
            >
              <div 
                className={`text-4xl font-bold mb-2 font-feature-settings-tabular transition-all duration-300`}
                style={{ 
                  color: vibrantColor,
                  filter: isVibrantMode ? getVibrantGlow(vibrantColor, true) : undefined
                }}
              >
                {stat.value}
              </div>
              <div className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{stat.label}</div>
            </div>
          );
        })}
      </div>

      {/* Team Capacity with Vibrant */}
      {teamCapacity && viewMode === 'single' && (
        <div className={`glass-blur-md p-6 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200/50'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            Team Capacity ({selectedQuarter} {selectedFY})
          </h3>
          <div className="space-y-3">
            {people.filter(p => p.category === 'team').map(person => {
              const capacity = teamCapacity[person.name] || { active: 0, completed: 0 };
              const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
              const vibrantGreen = getVibrantColor(statusColors.success, isVibrantMode);
              
              return (
                <div 
                  key={person.name} 
                  className={`flex items-center justify-between p-4 rounded-lg glass-blur-sm transition-all duration-300`}
                  style={{
                    backgroundColor: isDark ? '#33415580' : '#f8fafc',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: isDark ? '#475569' : '#cbd5e1'
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{person.name}</span>
                    <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{person.role}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-medium" style={{ color: vibrantBlue }}>{capacity.active} active</span>
                    <span className="font-medium" style={{ color: vibrantGreen }}>{capacity.completed} completed</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Projects List with Vibrant */}
      <div className={`glass-blur-md p-6 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200/50'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
          Projects ({filteredProjects.length})
        </h3>
        
        {filteredProjects.length === 0 ? (
          <div className={`text-center py-12 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            <ClipboardList className="w-14 h-14 mx-auto mb-4 opacity-40" />
            <p className="font-medium mb-2">No projects found</p>
            <button 
              onClick={() => setShowAddForm(true)} 
              className="mt-4 text-blue-400 hover:text-blue-300 font-medium"
            >
              Add First Project
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProjects.map(project => {
              const statusColor = getStatusVibrantColor(project.status);
              const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.15);
              
              return (
                <div 
                  key={project.id} 
                  className={`glass-blur-sm rounded-lg p-4 border hover-lift transition-all duration-300`}
                  style={{
                    backgroundColor: isDark 
                      ? `${statusColor}${Math.round(vibrantOpacity * 255).toString(16).padStart(2, '0')}`
                      : `${statusColor}${Math.round(vibrantOpacity * 0.6 * 255).toString(16).padStart(2, '0')}`,
                    borderLeftWidth: '4px',
                    borderLeftStyle: 'solid',
                    borderLeftColor: statusColor,
                    borderTopWidth: '1px',
                    borderRightWidth: '1px',
                    borderBottomWidth: '1px',
                    borderTopStyle: 'solid',
                    borderRightStyle: 'solid',
                    borderBottomStyle: 'solid',
                    borderTopColor: isDark ? '#475569' : '#cbd5e1',
                    borderRightColor: isDark ? '#475569' : '#cbd5e1',
                    borderBottomColor: isDark ? '#475569' : '#cbd5e1',
                    boxShadow: isVibrantMode ? `0 0 15px ${statusColor}30` : undefined
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: statusColor }} />
                        <h4 className={`font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{project.name}</h4>
                        <span 
                          className={`text-xs px-2.5 py-1 rounded font-semibold transition-all duration-300`}
                          style={{
                            color: statusColor,
                            backgroundColor: isDark ? '#0f172a80' : '#ffffff80',
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            borderColor: `${statusColor}60`,
                            boxShadow: isVibrantMode ? `0 0 8px ${statusColor}40` : undefined
                          }}
                        >
                          {project.status}
                        </span>
                        {project.priority === 'p0' && (
                          <span 
                            className="text-xs px-2.5 py-1 rounded font-semibold transition-all duration-300"
                            style={{
                              backgroundColor: `${getPriorityVibrantColor('p0')}30`,
                              color: getPriorityVibrantColor('p0'),
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderColor: `${getPriorityVibrantColor('p0')}50`
                            }}
                          >
                            P0 - Critical
                          </span>
                        )}
                      </div>
                      <p className={`text-sm mb-3 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{project.description}</p>
                      <div className={`flex items-center gap-4 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {project.quarter}</span>
                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> {project.dri || 'Unassigned'}</span>
                        <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {getPriorityLabel(project.priority)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setEditingProject(project)} 
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'text-blue-400 hover:bg-slate-600' : 'text-blue-600 hover:bg-blue-50'}`}
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => confirmDeleteProject(project.id)} 
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth focus:ring-2 focus:ring-red-500 focus:outline-none ${isDark ? 'text-red-400 hover:bg-slate-600' : 'text-red-600 hover:bg-red-50'}`}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(showAddForm || editingProject) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 glass-blur-xl p-8">
          <div 
            className={`glass-blur-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl ${
              isDark ? 'bg-slate-800/95 border-slate-700/50' : 'bg-white/95 border-slate-200'
            }`}
          >
            <h3 className={`text-2xl font-bold mb-6 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              {editingProject ? 'Edit Project' : 'Add New Project'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Project Name</label>
                <input 
                  type="text" 
                  value={editingProject ? editingProject.name : formData.name} 
                  onChange={(e) => editingProject ? setEditingProject({ ...editingProject, name: e.target.value }) : setFormData({ ...formData, name: e.target.value })} 
                  className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`} 
                  placeholder="WAF Implementation" 
                />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Description</label>
                <textarea 
                  value={editingProject ? editingProject.description : formData.description} 
                  onChange={(e) => editingProject ? setEditingProject({ ...editingProject, description: e.target.value }) : setFormData({ ...formData, description: e.target.value })} 
                  className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`} 
                  rows={3} 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Status</label>
                  <select 
                    value={editingProject ? editingProject.status : formData.status} 
                    onChange={(e) => editingProject ? setEditingProject({ ...editingProject, status: e.target.value as Project['status'] }) : setFormData({ ...formData, status: e.target.value as Project['status'] })} 
                    className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
                  >
                    <option value="not-started">Not Started</option>
                    <option value="in-progress">In Progress</option>
                    <option value="on-track">On Track</option>
                    <option value="at-risk">At Risk</option>
                    <option value="blocked">Blocked</option>
                    <option value="complete">Complete</option>
                    <option value="on-hold">On Hold</option>
                    <option value="parked">Parked</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>DRI</label>
                  <select 
                    value={editingProject ? editingProject.dri : formData.dri} 
                    onChange={(e) => editingProject ? setEditingProject({ ...editingProject, dri: e.target.value }) : setFormData({ ...formData, dri: e.target.value })} 
                    className={`w-full px-4 py-3 border rounded-lg transition-smooth focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
                  >
                    <option value="">Select DRI</option>
                    {people.map(person => <option key={person.name} value={person.name}>{person.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => editingProject ? handleUpdateProject(editingProject, editingProject) : handleAddProject()} 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg transition-smooth font-bold shadow-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {editingProject ? 'Update Project' : 'Add Project'}
                </button>
                <button 
                  onClick={() => { setShowAddForm(false); setEditingProject(null); resetForm(); }} 
                  className={`flex-1 py-3 rounded-lg font-medium transition-smooth focus:ring-2 focus:ring-slate-500 focus:outline-none ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal with Vibrant */}
      {showDeleteConfirm && (
        <div 
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" 
          style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
        >
          <div 
            className={`rounded-xl p-8 max-w-md w-full border shadow-2xl transition-all duration-300`}
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderColor: getVibrantColor(statusColors.error, isVibrantMode),
              borderWidth: '2px',
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)',
              boxShadow: isVibrantMode ? `0 0 30px ${statusColors.error}60` : undefined
            }}
          >
            <div className="flex items-start gap-4 mb-4">
              <div 
                className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center`}
                style={{
                  backgroundColor: `${getVibrantColor(statusColors.error, isVibrantMode)}30`
                }}
              >
                <Trash2 className="w-6 h-6" style={{ color: getVibrantColor(statusColors.error, isVibrantMode) }} />
              </div>
              <div className="flex-1">
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  Delete Project?
                </h3>
                <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  This action cannot be undone. The project will be permanently removed.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDeleteProject}
                className="flex-1 px-6 py-3 rounded-lg font-semibold transition-smooth focus:ring-2 focus:outline-none"
                style={{
                  backgroundColor: getVibrantColor(statusColors.error, isVibrantMode),
                  color: '#ffffff'
                }}
              >
                Delete
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setProjectToDelete(null);
                }}
                className={`flex-1 px-6 py-3 rounded-lg font-medium transition-smooth focus:ring-2 focus:ring-slate-500 focus:outline-none ${
                  isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                }`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoadmapDashboard;
