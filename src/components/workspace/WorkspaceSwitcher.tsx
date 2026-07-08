// src/components/workspace/WorkspaceSwitcher.tsx
// COMPLETE with universal vibrant mode support

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Download, Upload } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors, statusColors, borderColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import { workspaceManager, WorkspaceState } from '../../services/workspace-manager';

interface WorkspaceSwitcherProps {
  onWorkspaceSwitch: (workspace: WorkspaceState) => void;
  currentState: any;
}

const WORKSPACE_ICONS: Record<string, string> = {
  'team-review': '👥',
  'evidence-collection': '📚',
  'performance-review': '📊',
  'one-on-one-prep': '🤝',
  'focus-mode': '🎯',
  'canvas-workspace': '🎨'
};

const DEFAULT_WORKSPACE_IDS = [
  'team-review',
  'evidence-collection',
  'performance-review',
  'one-on-one-prep',
  'focus-mode',
  'canvas-workspace'
];

export function WorkspaceSwitcher({ onWorkspaceSwitch, currentState }: WorkspaceSwitcherProps) {
  const { isDark, isVibrantMode } = useTheme();
  const [workspaces, setWorkspaces] = useState<WorkspaceState[]>(
    workspaceManager.getAllWorkspaces()
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('');

  const handleSwitch = (workspace: WorkspaceState) => {
    onWorkspaceSwitch(workspace);
  };

  const handleCreate = () => {
    if (!newWorkspaceName.trim()) return;

    const newWorkspace = workspaceManager.createWorkspace(
      newWorkspaceName,
      currentState,
      newWorkspaceDesc || undefined
    );

    setWorkspaces(workspaceManager.getAllWorkspaces());
    setShowCreateForm(false);
    setNewWorkspaceName('');
    setNewWorkspaceDesc('');
    
    onWorkspaceSwitch(newWorkspace);
  };

  const handleDelete = (workspaceId: string) => {
    const success = workspaceManager.deleteWorkspace(workspaceId);
    if (success) {
      setWorkspaces(workspaceManager.getAllWorkspaces());
    }
  };

  const handleExport = (workspaceId: string) => {
    const json = workspaceManager.exportWorkspace(workspaceId);
    if (json) {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `workspace-${workspaceId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          const workspace = workspaceManager.importWorkspace(e.target.result);
          if (workspace) {
            setWorkspaces(workspaceManager.getAllWorkspaces());
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
  const vibrantPurple = getVibrantColor(categoryColors.leadership, isVibrantMode);
  const vibrantRed = getVibrantColor(statusColors.error, isVibrantMode);

  return (
    <div 
      className={`
        rounded-2xl p-8 max-w-4xl w-full shadow-2xl transition-all duration-300
      `}
      style={{
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        borderWidth: '2px',
        borderStyle: 'solid',
        borderColor: isDark ? '#475569' : '#cbd5e1',
        boxShadow: isVibrantMode ? `0 0 30px ${vibrantPurple}30` : undefined
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Workspace Switcher
          </h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Switch contexts instantly with saved layouts
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={handleImport}
            className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
            title="Import workspace"
          >
            <Upload size={20} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
          </button>
          
          <button
            onClick={() => setShowCreateForm(true)}
            className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
            title="Create workspace"
          >
            <Plus size={20} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
          </button>
        </div>
      </div>

      {/* Create Form with Vibrant */}
      {showCreateForm && (
        <motion.div
          className={`mb-6 p-4 rounded-lg`}
          style={{
            backgroundColor: isDark ? '#334155' : '#f1f5f9'
          }}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
        >
          <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Create New Workspace
          </h3>
          <input
            type="text"
            placeholder="Workspace name"
            value={newWorkspaceName}
            onChange={(e) => setNewWorkspaceName(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg mb-2 ${
              isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'
            }`}
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newWorkspaceDesc}
            onChange={(e) => setNewWorkspaceDesc(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg mb-3 ${
              isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'
            }`}
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="px-4 py-2 rounded-lg hover:opacity-90 transition-all duration-300"
              style={{
                backgroundColor: vibrantBlue,
                color: '#ffffff',
                boxShadow: isVibrantMode ? `0 0 15px ${vibrantBlue}60` : undefined
              }}
            >
              Create
            </button>
            <button
              onClick={() => {
                setShowCreateForm(false);
                setNewWorkspaceName('');
                setNewWorkspaceDesc('');
              }}
              className={`px-4 py-2 rounded-lg ${
                isDark ? 'bg-slate-600 text-white hover:bg-slate-500' : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
              }`}
            >
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {/* Workspace Grid with Vibrant */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {workspaces.map((workspace, index) => {
          const isDefault = DEFAULT_WORKSPACE_IDS.includes(workspace.id);
          const icon = WORKSPACE_ICONS[workspace.id] || '📋';

          return (
            <motion.button
              key={workspace.id}
              onClick={() => handleSwitch(workspace)}
              className={`
                text-left p-6 rounded-xl border-2 transition-all duration-300
              `}
              style={{
                backgroundColor: isDark ? '#334155' : '#f8fafc',
                borderColor: isDark 
                  ? borderColors.dark.default 
                  : borderColors.light.default,
                boxShadow: isVibrantMode 
                  ? `0 4px 12px ${vibrantBlue}20`
                  : undefined
              }}
              whileHover={{ 
                scale: 1.02,
                borderColor: vibrantBlue,
                boxShadow: isVibrantMode 
                  ? `0 8px 24px ${vibrantBlue}40`
                  : undefined
              }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="text-2xl">{icon}</div>
                
                <div className="flex gap-1">
                  {workspace.canvasMode && (
                    <span 
                      className="px-2 py-1 text-xs rounded font-semibold"
                      style={{
                        backgroundColor: `${vibrantPurple}30`,
                        color: vibrantPurple
                      }}
                    >
                      Canvas
                    </span>
                  )}
                  
                  {!isDefault && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(workspace.id);
                      }}
                      className={`p-1 rounded transition-colors`}
                      style={{
                        color: vibrantRed
                      }}
                      title="Delete workspace"
                    >
                      <X size={14} />
                    </button>
                  )}
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExport(workspace.id);
                    }}
                    className={`p-1 rounded hover:bg-blue-500/20`}
                    title="Export workspace"
                  >
                    <Download size={14} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
                  </button>
                </div>
              </div>

              <h3 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {workspace.name}
              </h3>
              
              {workspace.description && (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {workspace.description}
                </p>
              )}

              {/* Workspace details with Vibrant */}
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span 
                  className={`px-2 py-1 rounded font-medium`}
                  style={{
                    backgroundColor: isDark ? '#475569' : '#cbd5e1',
                    color: isDark ? '#e2e8f0' : '#334155'
                  }}
                >
                  {workspace.activeModule}
                </span>
                {workspace.splitEnabled && (
                  <span 
                    className={`px-2 py-1 rounded font-semibold`}
                    style={{
                      backgroundColor: `${vibrantBlue}30`,
                      color: vibrantBlue
                    }}
                  >
                    Split {workspace.splitDirection}
                  </span>
                )}
                {workspace.sidebarCollapsed && (
                  <span 
                    className={`px-2 py-1 rounded font-semibold`}
                    style={{
                      backgroundColor: `${vibrantPurple}30`,
                      color: vibrantPurple
                    }}
                  >
                    Sidebar collapsed
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Keyboard shortcuts hint with Vibrant */}
      <div 
        className={`text-center text-sm`}
        style={{ color: isDark ? '#64748b' : '#94a3b8' }}
      >
        <kbd 
          className={`px-2 py-1 rounded`}
          style={{ backgroundColor: isDark ? '#334155' : '#e2e8f0' }}
        >⌘1-6</kbd>
        {' '}Quick switch · {' '}
        <kbd 
          className={`px-2 py-1 rounded`}
          style={{ backgroundColor: isDark ? '#334155' : '#e2e8f0' }}
        >⌘⇧W</kbd>
        {' '}Workspace switcher
      </div>
    </div>
  );
}
