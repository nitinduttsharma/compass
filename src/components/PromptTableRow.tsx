// src/components/PromptTableRow.tsx - v2.0.7
// Table row for prompts

import { Star, Play, Edit } from 'lucide-react';
import { AIPrompt } from '../types';
import { useTheme } from '../context/ThemeContext';

interface PromptTableRowProps {
  prompt: AIPrompt;
  onEdit: (prompt: AIPrompt) => void;
  onUse: (prompt: AIPrompt) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const PromptTableRow = ({ prompt, onEdit, onUse, onToggleFavorite }: PromptTableRowProps) => {
  const { isDark } = useTheme();

  return (
    <tr className={`border-b ${isDark ? 'border-slate-700 hover:bg-slate-700/30' : 'border-slate-200 hover:bg-slate-50'} transition-all`}>
      <td className="p-3">
        <button onClick={() => onToggleFavorite(prompt.id)} className={prompt.isFavorite ? 'text-yellow-400' : 'text-slate-500'}>
          <Star className={`w-4 h-4 ${prompt.isFavorite ? 'fill-current' : ''}`} />
        </button>
      </td>
      <td className="p-3">
        <div>
          <div className={`font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}>{prompt.title}</div>
          <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{prompt.description.slice(0, 60)}...</div>
        </div>
      </td>
      <td className="p-3">
        <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
          {prompt.category}
        </span>
      </td>
      <td className={`p-3 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
        {prompt.bestModel || '-'}
      </td>
      <td className="p-3">
        <div className="flex gap-0.5">
          {Array.from({ length: prompt.effectiveness }).map((_, i) => (
            <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
          ))}
        </div>
      </td>
      <td className={`p-3 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
        {prompt.usageCount}
      </td>
      <td className="p-3">
        <div className="flex gap-2">
          <button onClick={() => onUse(prompt)} className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded transition-all">
            <Play className="w-4 h-4" />
          </button>
          <button onClick={() => onEdit(prompt)} className="p-2 bg-white/5 hover:bg-white/10 text-gray-300 rounded transition-all">
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default PromptTableRow;
