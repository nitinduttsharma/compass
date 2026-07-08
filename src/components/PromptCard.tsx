// src/components/PromptCard.tsx - v2.0.7
// Card view for AI prompts with vibrant styling

import { Star, Edit, Trash2, Play, MoreVertical } from 'lucide-react';
import { useState } from 'react';
import { AIPrompt, AIModel } from '../types';
import { useTheme } from '../context/ThemeContext';

interface PromptCardProps {
  prompt: AIPrompt;
  onEdit: (prompt: AIPrompt) => void;
  onUse: (prompt: AIPrompt) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const modelColors: Record<AIModel, string> = {
  'GitLab Duo': 'from-purple-500/20 to-orange-500/20 text-purple-300 border-purple-500/30',
  'Claude': 'from-orange-500/20 to-amber-500/20 text-orange-300 border-orange-500/30',
  'Gemini': 'from-blue-500/20 to-cyan-500/20 text-blue-300 border-blue-500/30',
  'ChatGPT': 'from-green-500/20 to-emerald-500/20 text-green-300 border-green-500/30'
};

const PromptCard = ({ prompt, onEdit, onUse, onDelete, onToggleFavorite }: PromptCardProps) => {
  const { isDark } = useTheme();
  const [showMenu, setShowMenu] = useState(false);

  const getBestModelBadge = () => {
    if (!prompt.bestModel) return null;
    const colorClass = modelColors[prompt.bestModel];
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-gradient-to-r ${colorClass} border transition-all`}>
        <span>{prompt.bestModel === 'GitLab Duo' ? '🦊' : prompt.bestModel === 'Claude' ? '🤖' : prompt.bestModel === 'Gemini' ? '✨' : '🟢'}</span>
        {prompt.bestModel}
      </span>
    );
  };

  const getUsageLabel = () => {
    if (!prompt.usableIn || prompt.usableIn.length === 0) return null;
    if (prompt.usableIn.includes('standalone')) return '📋 Standalone';
    return `🔗 ${prompt.usableIn[0].replace('-', ' ')}`;
  };

  return (
    <div className={`group relative ${isDark ? 'bg-white/10' : 'bg-white/10'} backdrop-blur-xl border ${isDark ? 'border-white/10' : 'border-white/10'} rounded-xl p-6 hover:bg-white/15 hover:border-white/20 transition-all duration-300 hover:shadow-lg hover:-translate-y-1`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-white'}`}>
              {prompt.title}
            </h3>
            <button
              onClick={() => onToggleFavorite(prompt.id)}
              className={`transition-all ${prompt.isFavorite ? 'text-yellow-400' : isDark ? 'text-slate-500 hover:text-yellow-400' : 'text-slate-400 hover:text-yellow-400'}`}
            >
              <Star className={`w-5 h-5 ${prompt.isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${isDark ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}`}>
              {prompt.category}
            </span>
            {getUsageLabel() && (
              <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
                {getUsageLabel()}
              </span>
            )}
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className={`p-2 rounded-lg transition-all ${isDark ? 'hover:bg-white/10' : 'hover:bg-white/10'}`}
          >
            <MoreVertical className="w-5 h-5" />
          </button>
          {showMenu && (
            <div className={`absolute right-0 top-full mt-2 w-48 ${isDark ? 'bg-slate-800' : 'bg-white'} rounded-lg shadow-xl border ${isDark ? 'border-slate-700' : 'border-slate-200'} py-2 z-10`}>
              <button
                onClick={() => { onEdit(prompt); setShowMenu(false); }}
                className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${isDark ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-slate-100 text-slate-700'}`}
              >
                <Edit className="w-4 h-4" /> Edit
              </button>
              <button
                onClick={() => { if (confirm('Delete this prompt?')) onDelete(prompt.id); setShowMenu(false); }}
                className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${isDark ? 'hover:bg-slate-700 text-red-400' : 'hover:bg-slate-100 text-red-600'}`}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <p className={`text-sm mb-4 line-clamp-2 ${isDark ? 'text-gray-300' : 'text-gray-300'}`}>
        {prompt.description}
      </p>

      {/* Best Model */}
      <div className="flex items-center gap-2 mb-3">
        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>🎯 Best:</span>
        {getBestModelBadge()}
      </div>

      {/* Stats */}
      <div className={`flex items-center gap-4 mb-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>
        <div className="flex items-center gap-1">
          {'⭐'.repeat(prompt.effectiveness)}
          <span className="ml-1">({prompt.effectiveness}.0)</span>
        </div>
        <div>📊 {prompt.usageCount} uses</div>
        {prompt.lastUsed && (
          <div>🕐 {new Date(prompt.lastUsed).toLocaleDateString()}</div>
        )}
      </div>

      {/* Tags */}
      {prompt.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {prompt.tags.slice(0, 3).map(tag => (
            <span key={tag} className={`text-xs px-2 py-1 rounded-full ${isDark ? 'bg-slate-700/50 text-slate-300' : 'bg-slate-200/50 text-slate-600'}`}>
              {tag}
            </span>
          ))}
          {prompt.tags.length > 3 && (
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              +{prompt.tags.length - 3} more
            </span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onUse(prompt)}
          className="flex-1 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4" />
          Use Prompt
        </button>
        <button
          onClick={() => onEdit(prompt)}
          className={`px-4 py-2 ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-white/5 hover:bg-white/10 text-gray-300'} border ${isDark ? 'border-white/10' : 'border-white/10'} rounded-lg text-sm font-medium transition-all duration-200`}
        >
          <Edit className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PromptCard;
