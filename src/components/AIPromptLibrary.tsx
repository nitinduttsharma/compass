// src/components/AIPromptLibrary.tsx - v2.0.7
// Main AI Prompt Library UI with hybrid layout

import { useState, useMemo } from 'react';
import { Search, Plus, Download, Upload, RotateCcw, Sparkles, Grid3x3, List, Table2, Star } from 'lucide-react';
import { usePromptLibrary } from '../hooks/usePromptLibrary';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { AIPrompt, ToolIntegration, PromptCategory } from '../types';
import { promptLibraryService } from '../services/promptLibraryService';
import { categoryColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';
import PromptCard from './PromptCard';
import PromptListItem from './PromptListItem';
import PromptTableRow from './PromptTableRow';
import PromptEditor from './PromptEditor';
import PromptUseModal from './PromptUseModal';

type ViewMode = 'cards' | 'list' | 'table';

interface AIPromptLibraryProps {
  people: Array<{ name: string; role: string; category: string }>;
}

const AIPromptLibrary = ({ people }: AIPromptLibraryProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const { prompts, loading, create, update, delete: deletePrompt, toggleFavorite } = usePromptLibrary();
  
  // View state
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('compass-prompt-view') as ViewMode) || 'cards';
  });
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PromptCategory | 'all'>('all');
  const [selectedTool, setSelectedTool] = useState<ToolIntegration | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  
  // Modal state
  const [showEditor, setShowEditor] = useState(false);
  const [showUseModal, setShowUseModal] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<AIPrompt | null>(null);
  const [usingPrompt, setUsingPrompt] = useState<AIPrompt | null>(null);

  // Save view preference
  const setView = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('compass-prompt-view', mode);
  };

  // Filtered prompts
  const filteredPrompts = useMemo(() => {
    let filtered = prompts;

    // Search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.tags.some(t => t.toLowerCase().includes(query))
      );
    }

    // Category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category === selectedCategory);
    }

    // Tool
    if (selectedTool !== 'all') {
      filtered = filtered.filter(p => p.usableIn.includes(selectedTool));
    }

    // Favorites
    if (favoritesOnly) {
      filtered = filtered.filter(p => p.isFavorite);
    }

    return filtered;
  }, [prompts, searchQuery, selectedCategory, selectedTool, favoritesOnly]);

  // Stats
  const stats = useMemo(() => {
    return {
      total: prompts.length,
      favorites: prompts.filter(p => p.isFavorite).length,
      integrated: prompts.filter(p => p.usableIn.length > 0 && !p.usableIn.includes('standalone')).length,
      standalone: prompts.filter(p => p.usableIn.includes('standalone')).length,
      totalUses: prompts.reduce((sum, p) => sum + p.usageCount, 0)
    };
  }, [prompts]);

  // Categories
  const categories: (PromptCategory | 'all')[] = [
    'all',
    'Meeting & Communication',
    'Code Review',
    'Incident Response',
    'Performance Review',
    'Coaching & Feedback',
    'Technical Writing',
    'Strategy & Planning',
    'Custom'
  ];

  // Tools
  const tools: (ToolIntegration | 'all')[] = [
    'all',
    'onenote-generator',
    'smart-agenda',
    'communication-assistant',
    'standalone'
  ];

  // Handlers
  const handleCreate = () => {
    setEditingPrompt(null);
    setShowEditor(true);
  };

  const handleEdit = (prompt: AIPrompt) => {
    setEditingPrompt(prompt);
    setShowEditor(true);
  };

  const handleUse = (prompt: AIPrompt) => {
    setUsingPrompt(prompt);
    setShowUseModal(true);
  };

  const handleExport = async () => {
    // SQLite: Export all prompts as JSON
    const allPrompts = await promptLibraryService.getAll();
    const json = JSON.stringify(allPrompts, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compass-prompts-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const content = e.target?.result as string;
          try {
            const imported = JSON.parse(content) as AIPrompt[];
            for (const p of imported) {
              await create(p as any);
            }
            toast.success(`Imported ${imported.length} prompts successfully!`);
          } catch (error) {
            toast.error(`Import failed: ${error}`);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Sparkles className={`w-12 h-12 mx-auto mb-4 animate-pulse ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
          <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>Loading prompt library...</p>
        </div>
      </div>
    );
  }

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-blue-600/15 border-purple-500/40' : 'from-purple-100 to-blue-50 border-purple-300'}`}>
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 flex-shrink-0 text-purple-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>AI Prompt Library</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Reusable prompts for GitLab Duo, Claude, Gemini, and ChatGPT</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button onClick={handleCreate} className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> New Prompt
            </button>
            <button onClick={handleExport} className={`px-2 py-1 rounded-lg text-xs transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>
              <Download className="w-3.5 h-3.5" />
            </button>
            <button onClick={handleImport} className={`px-2 py-1 rounded-lg text-xs transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button onClick={async () => { if (confirm('Reset to default prompts? This will reload defaults.')) window.location.reload(); }} className={`px-2 py-1 rounded-lg text-xs transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Inline stats bar */}
        <div className={`flex divide-x ${isDark ? 'divide-slate-700/50' : 'divide-slate-200'} border-b ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
          {[
            { label: 'Total', value: stats.total, color: getVibrantColor(categoryColors.technical, isVibrantMode) },
            { label: 'Favorites', value: stats.favorites, color: getVibrantColor(categoryColors.strategic, isVibrantMode) },
            { label: 'Integrated', value: stats.integrated, color: getVibrantColor(categoryColors.coaching, isVibrantMode) },
            { label: 'Standalone', value: stats.standalone, color: getVibrantColor(categoryColors.leadership, isVibrantMode) },
            { label: 'Uses', value: stats.totalUses, color: getVibrantColor(categoryColors.delivery, isVibrantMode) },
          ].map(stat => (
            <div key={stat.label} className="flex-1 px-3 py-2 text-center">
              <div className="text-base font-bold" style={{ color: stat.color }}>{stat.value}</div>
              <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="p-3 space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                placeholder="Search prompts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-sm transition-all ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'}`}
              />
            </div>
            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value as PromptCategory | 'all')} className={`px-2 py-1.5 rounded-lg border text-xs transition-all ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              {categories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>)}
            </select>
            <select value={selectedTool} onChange={(e) => setSelectedTool(e.target.value as ToolIntegration | 'all')} className={`px-2 py-1.5 rounded-lg border text-xs transition-all ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              {tools.map(tool => <option key={tool} value={tool}>{tool === 'all' ? 'All Tools' : tool.replace('-', ' ')}</option>)}
            </select>
            <button onClick={() => setFavoritesOnly(!favoritesOnly)} className={`px-2 py-1.5 rounded-lg border text-xs transition-all flex items-center gap-1 ${favoritesOnly ? 'bg-yellow-500/20 border-yellow-500/30 text-yellow-300' : isDark ? 'bg-slate-700 border-slate-600 text-slate-300' : 'bg-white border-slate-300 text-slate-600'}`}>
              <Star className="w-3 h-3" /> Fav
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {filteredPrompts.length} of {prompts.length} prompts
            </div>
            <div className="flex gap-1">
              {[{ id: 'cards', Icon: Grid3x3 }, { id: 'list', Icon: List }, { id: 'table', Icon: Table2 }].map(({ id, Icon }) => (
                <button key={id} onClick={() => setView(id as ViewMode)} className={`p-1.5 rounded-lg transition-all ${viewMode === id ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : isDark ? 'text-slate-400 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredPrompts.length === 0 ? (
        <div className={`rounded-xl border flex flex-col items-center justify-center py-12 gap-2 ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
          <Sparkles className="w-8 h-8 opacity-40" />
          <p className="text-sm font-medium">No prompts found</p>
          <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Try adjusting filters or create a new prompt</p>
          <button onClick={handleCreate} className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold">
            Create First Prompt
          </button>
        </div>
      ) : (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className="p-4">
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPrompts.map(prompt => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={handleEdit}
                  onUse={handleUse}
                  onDelete={deletePrompt}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}

          {viewMode === 'list' && (
            <div className="space-y-3">
              {filteredPrompts.map(prompt => (
                <PromptListItem
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={handleEdit}
                  onUse={handleUse}
                  onDelete={deletePrompt}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}

          {viewMode === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}><Star className="w-4 h-4" /></th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Name</th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Category</th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Best Model</th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Rating</th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Uses</th>
                    <th className={`text-left p-3 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrompts.map(prompt => (
                    <PromptTableRow
                      key={prompt.id}
                      prompt={prompt}
                      onEdit={handleEdit}
                      onUse={handleUse}
                      onDelete={deletePrompt}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showEditor && (
        <PromptEditor
          prompt={editingPrompt}
          onSave={(prompt) => {
            if (editingPrompt) {
              update(editingPrompt.id, prompt);
            } else {
              create(prompt as any);
            }
            setShowEditor(false);
            setEditingPrompt(null);
          }}
          onClose={() => {
            setShowEditor(false);
            setEditingPrompt(null);
          }}
        />
      )}

      {showUseModal && usingPrompt && (
        <PromptUseModal
          prompt={usingPrompt}
          people={people}
          onClose={() => {
            setShowUseModal(false);
            setUsingPrompt(null);
          }}
        />
      )}
    </div>
  );
};

export default AIPromptLibrary;
