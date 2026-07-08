// src/components/PromptUseModal.tsx - v2.0.7
// Modal for using prompts with variable substitution

import { useState } from 'react';
import { X, Copy, ExternalLink, Sparkles, Check, Zap, Star, ClipboardList, Lightbulb } from 'lucide-react';
import { AIPrompt, AIModel } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { substituteVariables } from '../hooks/usePromptLibrary';
import { promptLibraryService } from '../services/promptLibraryService';
import { callGeminiCLI } from '../services/geminiService';
import { categoryColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';

interface PromptUseModalProps {
  prompt: AIPrompt;
  onClose: () => void;
  people?: Array<{ name: string; role: string; category: string }>; // Add people prop
}

const PromptUseModal = ({ prompt, onClose, people = [] }: PromptUseModalProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [selectedModel, setSelectedModel] = useState<AIModel>(prompt.bestModel || 'Claude');
  const [copied, setCopied] = useState(false);
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [autoResult, setAutoResult] = useState<string>('');

  const generatedPrompt = substituteVariables(prompt.promptText, variableValues);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    promptLibraryService.incrementUsage(prompt.id);
  };

  const handleOpenInAI = () => {
    navigator.clipboard.writeText(generatedPrompt);
    const urls: Record<AIModel, string> = {
      'Claude': 'https://claude.ai/new',
      'ChatGPT': 'https://chat.openai.com',
      'Gemini': 'https://gemini.google.com',
      'GitLab Duo': 'https://gitlab.com'
    };
    window.open(urls[selectedModel], '_blank');
    promptLibraryService.incrementUsage(prompt.id);
  };

  const handleAutoRun = async () => {
    if (selectedModel !== 'Gemini') {
      toast.warning('Auto-run only works with Gemini CLI. Select Gemini model first.');
      return;
    }

    setIsAutoRunning(true);
    setAutoResult('');

    try {
      const result = await callGeminiCLI(generatedPrompt, { autoApprove: true });

      if (!result.success) {
        toast.error(`Gemini failed: ${result.error}`);
        setIsAutoRunning(false);
        return;
      }

      setAutoResult(result.output);
      promptLibraryService.incrementUsage(prompt.id);
      
      toast.success(`Gemini completed in ${(result.executionTime / 1000).toFixed(1)}s`);
      
    } catch (error: any) {
      console.error('❌ Auto-run failed:', error);
      toast.error(`Auto-run failed: ${error.message}`);
    } finally {
      setIsAutoRunning(false);
    }
  };

  const modelColors: Record<AIModel, string> = {
    'GitLab Duo': 'from-purple-500/20 to-orange-500/20 text-purple-300 border-purple-500/30',
    'Claude': 'from-orange-500/20 to-amber-500/20 text-orange-300 border-orange-500/30',
    'Gemini': 'from-blue-500/20 to-cyan-500/20 text-blue-300 border-blue-500/30',
    'ChatGPT': 'from-green-500/20 to-emerald-500/20 text-green-300 border-green-500/30'
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className={`${isDark ? 'bg-white/10' : 'bg-white/10'} backdrop-blur-xl rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden border shadow-2xl transition-all duration-300 ${isDark ? 'border-white/10' : 'border-white/10'}`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div>
            <h2 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              <span className="flex items-center gap-2"><Zap className="w-5 h-5" /> Use Prompt: "{prompt.title}"</span>
            </h2>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Fill in variables and generate your prompt
            </p>
          </div>
          <button onClick={onClose} className={`p-2 rounded-lg transition-all ${isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'}`}>
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)] space-y-6">
          {/* Model Selection */}
          <div>
            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Select AI Model
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['GitLab Duo', 'Claude', 'Gemini', 'ChatGPT'] as AIModel[]).map(model => (
                <button
                  key={model}
                  onClick={() => setSelectedModel(model)}
                  className={`p-4 rounded-lg border-2 transition-all text-center ${
                    selectedModel === model
                      ? `bg-gradient-to-r ${modelColors[model]} border-2`
                      : isDark ? 'bg-white/5/50 border-white/10 text-slate-300 hover:bg-white/5' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-sm font-black mb-1 opacity-70">
                    {model === 'GitLab Duo' ? 'DUO' : model === 'Claude' ? 'AI' : model === 'Gemini' ? 'GEM' : 'GPT'}
                  </div>
                  <div className="font-semibold text-sm">{model}</div>
                  {model === prompt.bestModel && (
                    <div className="text-xs mt-1 flex items-center justify-center gap-0.5"><Star className="w-3 h-3" /> Best</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Variables */}
          {prompt.variables.length > 0 && (
            <div>
              <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Fill in Variables
              </label>
              <div className="space-y-3">
                {prompt.variables.map(variable => {
                  // Check if this is a person-related variable
                  const isPersonVariable = variable.name === 'PERSON_NAME' || variable.name === 'PEER_NAME' || variable.name === 'MANAGER_NAME';
                  
                  return (
                    <div key={variable.name}>
                      <label className={`block text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {variable.required && <span className="text-red-400">* </span>}
                        {variable.name} {variable.description && <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>- {variable.description}</span>}
                      </label>
                      
                      {/* Person Selector Dropdown */}
                      {isPersonVariable && people.length > 0 ? (
                        <select
                          value={variableValues[variable.name] || ''}
                          onChange={(e) => {
                            const selectedPerson = people.find(p => p.name === e.target.value);
                            setVariableValues({
                              ...variableValues,
                              [variable.name]: e.target.value,
                              // Auto-fill PERSON_ROLE if it exists
                              ...(selectedPerson && prompt.variables.some(v => v.name === 'PERSON_ROLE') ? { 'PERSON_ROLE': selectedPerson.role } : {}),
                              ...(selectedPerson && prompt.variables.some(v => v.name === 'PEER_ROLE') ? { 'PEER_ROLE': selectedPerson.role } : {})
                            });
                          }}
                          className={`w-full px-4 py-3 rounded-lg border transition-all ${
                            isDark ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="">-- Select Person --</option>
                          {people.map(person => (
                            <option key={person.name} value={person.name}>
                              {person.name} ({person.role})
                            </option>
                          ))}
                        </select>
                      ) : variable.type === 'textarea' ? (
                        <textarea
                          value={variableValues[variable.name] || ''}
                          onChange={(e) => setVariableValues({ ...variableValues, [variable.name]: e.target.value })}
                          placeholder={variable.placeholder}
                          rows={4}
                          className={`w-full px-4 py-3 rounded-lg border transition-all ${
                            isDark ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        />
                      ) : (
                        <input
                          type={variable.type}
                          value={variableValues[variable.name] || ''}
                          onChange={(e) => setVariableValues({ ...variableValues, [variable.name]: e.target.value })}
                          placeholder={variable.placeholder}
                          className={`w-full px-4 py-3 rounded-lg border transition-all ${
                            isDark ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Generated Prompt */}
          <div>
            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              <span className="flex items-center gap-1.5"><ClipboardList className="w-4 h-4" /> Generated Prompt</span>
            </label>
            <div className={`p-4 rounded-lg border ${isDark ? 'bg-white/5/50 border-white/10' : 'bg-slate-50 border-slate-200'} max-h-64 overflow-y-auto`}>
              <pre className={`text-sm whitespace-pre-wrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {generatedPrompt}
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-between p-6 border-t ${isDark ? 'border-white/10 bg-white/10/50' : 'border-slate-200 bg-slate-50'}`}>
          <div className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            <span className="flex items-center gap-1.5"><Lightbulb className="w-4 h-4" /> Prompt will be copied to clipboard</span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleCopy}
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-all shadow-lg flex items-center gap-2"
            >
              {copied ? <><Check className="w-5 h-5" />Copied!</> : <><Copy className="w-5 h-5" />Copy to Clipboard</>}
            </button>
            <button
              onClick={handleOpenInAI}
              className="flex-1 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-all shadow-lg flex items-center gap-2"
            >
              <ExternalLink className="w-5 h-5" />
              Open in {selectedModel}
            </button>
            {selectedModel === 'Gemini' && (
              <button
                onClick={handleAutoRun}
                disabled={isAutoRunning}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
              >
                {isAutoRunning ? (
                  <><Sparkles className="w-5 h-5 animate-spin" /> Running...</>
                ) : (
                  <><Zap className="w-5 h-5" />Auto-Run</>
                )}
              </button>
            )}
          </div>

          {/* Auto-Run Result */}
          {autoResult && (
            <div className={`mt-4 p-4 rounded-lg border ${isDark ? 'bg-green-900/20 border-green-500/30' : 'bg-green-50 border-green-300'}`}>
              <h4 className={`text-sm font-semibold mb-2 ${isDark ? 'text-green-300' : 'text-green-900'}`}>
                <span className="flex items-center gap-1"><Check className="w-4 h-4" /> Gemini Result:</span>
              </h4>
              <pre className={`text-xs whitespace-pre-wrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {autoResult}
              </pre>
              <button
                onClick={() => navigator.clipboard.writeText(autoResult)}
                className={`mt-2 text-xs px-3 py-1 rounded ${isDark ? 'bg-green-700 hover:bg-green-600' : 'bg-green-600 hover:bg-green-700'} text-white`}
              >
                Copy Result
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PromptUseModal;
