// ----------------------------------------------------------------------------
// FILE 3: src/components/ultimate/InspectorPanel.tsx
// Right slide-in panel with tabs
// ----------------------------------------------------------------------------

import React, { useState } from 'react';
import { X, FileText, Clock, Users, MoreVertical, Edit, ExternalLink, Trash2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface InspectorPanelProps {
  content: any;
  onClose: () => void;
}

export function InspectorPanel({ content, onClose }: InspectorPanelProps) {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'details' | 'activity' | 'related'>('details');

  const tabs = [
    { id: 'details', label: 'Details', icon: FileText },
    { id: 'activity', label: 'Activity', icon: Clock },
    { id: 'related', label: 'Related', icon: Users },
  ];

  return (
    <div
      className={`w-80 flex-shrink-0 border-l flex flex-col animate-slide-in-right ${
        isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
      }`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between p-4 border-b ${
        isDark ? 'border-slate-700' : 'border-slate-200'
      }`}>
        <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Inspector
        </h3>
        <div className="flex items-center gap-2">
          <button 
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
            }`}
          >
            <MoreVertical className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} />
          </button>
          <button 
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
            }`}
          >
            <X className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 transition-colors ${
                activeTab === tab.id
                  ? isDark 
                    ? 'bg-slate-800 text-white border-b-2 border-blue-500' 
                    : 'bg-slate-50 text-slate-900 border-b-2 border-blue-500'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-300 hover:bg-slate-800/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-sm font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 space-y-6">
        {activeTab === 'details' && (
          <>
            {/* Quick Actions */}
            <div>
              <div className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
                isDark ? 'text-slate-500' : 'text-slate-500'
              }`}>
                Actions
              </div>
              <div className="space-y-2">
                <button className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isDark 
                    ? 'hover:bg-slate-800 text-slate-300' 
                    : 'hover:bg-slate-100 text-slate-700'
                }`}>
                  <Edit className="w-4 h-4" />
                  Edit Details
                </button>
                <button className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isDark 
                    ? 'hover:bg-slate-800 text-slate-300' 
                    : 'hover:bg-slate-100 text-slate-700'
                }`}>
                  <ExternalLink className="w-4 h-4" />
                  Open Full View
                </button>
                <button className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isDark 
                    ? 'hover:bg-red-500/10 text-red-400' 
                    : 'hover:bg-red-50 text-red-600'
                }`}>
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>

            {/* Content Preview */}
            {content && (
              <div>
                <div className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
                  isDark ? 'text-slate-500' : 'text-slate-500'
                }`}>
                  Preview
                </div>
                <div className={`p-4 rounded-lg ${
                  isDark ? 'bg-slate-800' : 'bg-slate-50'
                }`}>
                  <pre className={`text-xs overflow-auto ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {JSON.stringify(content, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'activity' && (
          <div>
            <div className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
              isDark ? 'text-slate-500' : 'text-slate-500'
            }`}>
              Recent Activity
            </div>
            <div className={`text-sm text-center py-8 ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}>
              No recent activity
            </div>
          </div>
        )}

        {activeTab === 'related' && (
          <div>
            <div className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
              isDark ? 'text-slate-500' : 'text-slate-500'
            }`}>
              Related Items
            </div>
            <div className={`text-sm text-center py-8 ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}>
              No related items
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


