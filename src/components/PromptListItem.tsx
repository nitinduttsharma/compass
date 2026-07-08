// src/components/PromptListItem.tsx - v2.0.7
// List view item for prompts

import { Star, Play, Edit } from 'lucide-react';
import { AIPrompt } from '../types';
import { useTheme } from '../context/ThemeContext';

interface PromptListItemProps {
  prompt: AIPrompt;
  onEdit: (prompt: AIPrompt) => void;
  onUse: (prompt: AIPrompt) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const PromptListItem = ({ prompt, onEdit, onUse, onToggleFavorite }: PromptListItemProps) => {
  const { isDark } = useTheme();

  return (
    <div className={`${isDark ? 'bg-white/10' : 'bg-white/10'} backdrop-blur-xl border ${isDark ? 'border-white/10' : 'border-white/10'} rounded-lg p-4 hover:bg-white/15 transition-all`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <button onClick={() => onToggleFavorite(prompt.id)} className={prompt.isFavorite ? 'text-yellow-400' : 'text-slate-500'}>
              <Star className={`w-4 h-4 ${prompt.isFavorite ? 'fill-current' : ''}`} />
            </button>
            <h4 className="font-semibold text-white">{prompt.title}</h4>
            <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
              {prompt.category}
            </span>
          </div>
          <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-300'} ml-7`}>{prompt.description}</p>
          <div className={`flex items-center gap-4 mt-2 text-xs ml-7 ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>
            <span>🎯 {prompt.bestModel || 'Not set'}</span>
            <span>{'⭐'.repeat(prompt.effectiveness)}</span>
            <span>📊 {prompt.usageCount} uses</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onUse(prompt)} className="px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 rounded-lg text-sm transition-all">
            <Play className="w-4 h-4" />
          </button>
          <button onClick={() => onEdit(prompt)} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-lg text-sm transition-all">
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromptListItem;
