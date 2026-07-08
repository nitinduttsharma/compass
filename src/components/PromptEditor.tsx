// src/components/PromptEditor.tsx - v2.0.7
// Create/Edit prompt modal

import { useState, useEffect } from 'react';
import { X, Save, Sparkles } from 'lucide-react';
import { AIPrompt, PromptVariable, AIModel, ToolIntegration, PromptCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import { extractVariables } from '../hooks/usePromptLibrary';

interface PromptEditorProps {
  prompt: AIPrompt | null;
  onSave: (prompt: Partial<AIPrompt>) => void;
  onClose: () => void;
}

const PromptEditor = ({ prompt, onSave, onClose }: PromptEditorProps) => {
  const { isDark } = useTheme();
  const isEditing = !!prompt;

  // Form state
  const [title, setTitle] = useState(prompt?.title || '');
  const [description, setDescription] = useState(prompt?.description || '');
  const [category, setCategory] = useState<PromptCategory>(prompt?.category || 'Custom');
  const [tags, setTags] = useState(prompt?.tags.join(', ') || '');
  const [promptText, setPromptText] = useState(prompt?.promptText || '');
  const [systemPrompt, setSystemPrompt] = useState(prompt?.systemPrompt || '');
  const [temperature, setTemperature] = useState(prompt?.temperature || 0.3);
  const [usableIn, setUsableIn] = useState<ToolIntegration[]>(prompt?.usableIn || ['standalone']);
  const [bestModel, setBestModel] = useState<AIModel | undefined>(prompt?.bestModel);
  const [isFavorite, setIsFavorite] = useState(prompt?.isFavorite || false);
  const [whenToUse, setWhenToUse] = useState(prompt?.whenToUse || '');

  // Detected variables
  const [detectedVars, setDetectedVars] = useState<string[]>([]);

  useEffect(() => {
    const vars = extractVariables(promptText);
    setDetectedVars(vars);
  }, [promptText]);

  const handleSave = () => {
    const promptData: Partial<AIPrompt> = {
      title,
      description,
      category,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      promptText,
      systemPrompt: systemPrompt || undefined,
      temperature,
      usableIn,
      bestModel,
      isFavorite,
      whenToUse: whenToUse || undefined,
      variables: detectedVars.map(v => ({
        name: v,
        placeholder: `Enter ${v}`,
        description: '',
        required: true,
        type: 'text' as const
      })),
      testedModels: bestModel ? [{
        model: bestModel,
        rating: 5,
        isBest: true,
        notes: ''
      }] : [],
      effectiveness: prompt?.effectiveness || 4
    };

    onSave(promptData);
  };

  const categories: PromptCategory[] = [
    'Meeting & Communication',
    'Code Review',
    'Incident Response',
    'Performance Review',
    'Coaching & Feedback',
    'Technical Writing',
    'Strategy & Planning',
    'Custom'
  ];

  const tools: ToolIntegration[] = [
    'standalone',
    'onenote-generator',
    'smart-agenda',
    'communication-assistant',
    'appraisal-generator',
    'promotion-builder',
    'evidence-extractor'
  ];

  const models: AIModel[] = ['GitLab Duo', 'Claude', 'Gemini', 'ChatGPT'];

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className={`${isDark ? 'bg-white/10 backdrop-blur-xl' : 'bg-white/95'} rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden border shadow-2xl backdrop-blur-md ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {isEditing ? 'Edit Prompt' : 'Create New Prompt'}
              </h2>
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {detectedVars.length > 0 && `${detectedVars.length} variables detected`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className={`p-2 rounded-lg transition-all ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          <div className="space-y-6">
            {/* Basic Info */}
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Prompt Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Code Review Feedback Generator"
                className={`w-full px-4 py-3 rounded-lg border transition-all ${
                  isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of what this prompt does"
                rows={2}
                className={`w-full px-4 py-3 rounded-lg border transition-all ${
                  isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PromptCategory)}
                  className={`w-full px-4 py-3 rounded-lg border transition-all ${
                    isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="gitlab, code-review, feedback"
                  className={`w-full px-4 py-3 rounded-lg border transition-all ${
                    isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Prompt Content */}
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Prompt Text * <span className={`text-xs font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>(use {`{{variable_name}}`} for dynamic values)</span>
              </label>
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Your prompt text here... Use {{variable_name}} for dynamic values."
                rows={12}
                className={`w-full px-4 py-3 rounded-lg border transition-all font-mono text-sm ${
                  isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
              {detectedVars.length > 0 && (
                <div className="mt-2">
                  <p className={`text-xs mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Detected variables: {detectedVars.join(', ')}
                  </p>
                </div>
              )}
            </div>

            {/* Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Best AI Model
                </label>
                <select
                  value={bestModel || ''}
                  onChange={(e) => setBestModel(e.target.value as AIModel)}
                  className={`w-full px-4 py-3 rounded-lg border transition-all ${
                    isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="">Select model</option>
                  {models.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Temperature (0 = deterministic, 1 = creative)
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {temperature} {temperature === 0.3 && '(Recommended for structured output)'}
                </div>
              </div>
            </div>

            {/* Usable In */}
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Usable In (check all that apply)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {tools.map(tool => (
                  <label key={tool} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={usableIn.includes(tool)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setUsableIn([...usableIn, tool]);
                        } else {
                          setUsableIn(usableIn.filter(t => t !== tool));
                        }
                      }}
                      className="rounded"
                    />
                    <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {tool.replace('-', ' ')}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Favorite */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="rounded"
              />
              <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                ⭐ Mark as Favorite
              </span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-end gap-3 p-6 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          <button
            onClick={onClose}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title || !promptText}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Save className="w-5 h-5" />
            {isEditing ? 'Update Prompt' : 'Create Prompt'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromptEditor;
