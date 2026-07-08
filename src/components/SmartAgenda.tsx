// src/components/SmartAgenda.tsx
// v2.0.8 - GEMINI CLI INTEGRATION

import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { promptLibraryService } from '../services/promptLibraryService';
import { callGeminiCLI, validateGeminiOutput } from '../services/geminiService';
import { Sparkles, Brain, Copy, Check, CheckCircle, XCircle, Zap } from 'lucide-react';
import { categoryColors, statusColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';
import UnifiedCard from './ui/UnifiedCard';
import Button from './ui/Button';

interface SmartAgendaProps {
  people: Array<{
    name: string;
    role: string;
    score: number;
    lastInteraction: string;
    category: string;
    relationshipType?: string;
  }>;
  onUpdate?: () => void;
}

const SmartAgenda = ({ people, onUpdate }: SmartAgendaProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const [selectedPerson, setSelectedPerson] = useState('');
  const [generatedAgenda, setGeneratedAgenda] = useState('');
  const [customContext, setCustomContext] = useState('');
  const [showExtraction, setShowExtraction] = useState(false);
  const [meetingOutcomes, setMeetingOutcomes] = useState('');
  const [extractedEvidence, setExtractedEvidence] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  const showNotification = (type: 'success' | 'error', title: string, message: string) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setShowModal(true);
  };

  const groupedPeople = {
    'Leadership': people.filter(p => p.category === 'leadership'),
    'Team 1:1s': people.filter(p => p.category === 'team'),
    'Peer Managers': people.filter(p => p.category === 'peers'),
    'Stakeholders': people.filter(p => p.category === 'stakeholders'),
  };

  const generateAgenda = async () => {
    const person = people.find(p => p.name === selectedPerson);
    if (!person) {
      showNotification('error', 'Selection Required', 'Please select a person for the meeting');
      return;
    }

    try {
      // 🎯 GET PROMPT FROM AI LIBRARY (NOT HARDCODED)
      const prompt = await promptLibraryService.getById('smart-agenda-default');

      if (!prompt) {
        showNotification('error', 'Prompt Not Found', 'smart-agenda-default prompt not found in AI Library');
        return;
      }

      const allEvidence = await dataManager.getAllEvidence();
      const allActions = await dataManager.getAllActions();
      const recentEvidence = allEvidence
        .filter((e: any) => e.subject === selectedPerson || e.person === selectedPerson)
        .slice(0, 5)
        .map((e: any) => `- ${e.category.toUpperCase()}: ${e.title} (${e.date})`)
        .join('\n') || 'No recent evidence';
      const openActions = allActions
        .filter((a: any) => (a.person === selectedPerson || a.personId === selectedPerson) && !a.completed)
        .map((a: any) => a.item)
        .join('\n- ') || 'No open actions';

      // 🎯 SUBSTITUTE VARIABLES
      const variables: Record<string, string> = {
        PERSON_NAME: person.name,
        RECENT_EVIDENCE: recentEvidence,
        OPEN_ACTIONS: openActions
      };

      let finalPrompt = prompt.promptText;

      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        finalPrompt = finalPrompt.replace(regex, value);
      });

      // Add custom context if provided
      if (customContext.trim()) {
        finalPrompt += `\n\n**Additional Context:**\n${customContext}`;
      }

      // Don't auto-copy (browser blocks it) - just set the text
      setGeneratedAgenda(finalPrompt);
      setCopied(false);

      showNotification('success', '✅ Prompt Ready!', 'Click "Copy Prompt" button, then paste in Claude');

      console.log(`✅ Generated agenda using AI Library: smart-agenda-default`);

    } catch (error) {
      console.error('❌ Agenda generation failed:', error);
      showNotification('error', 'Generation Failed', 'Check console for details');
    }
  };

  // 🎯 AUTO-GENERATE with Gemini CLI
  const autoGenerateAgendaWithGemini = async () => {
    const person = people.find(p => p.name === selectedPerson);
    if (!person) {
      showNotification('error', 'Selection Required', 'Please select a person');
      return;
    }

    try {
      const prompt = await promptLibraryService.getById('smart-agenda-default');

      if (!prompt) {
        showNotification('error', 'Prompt Not Found', 'smart-agenda-default not in library');
        return;
      }

      const allEvidence2 = await dataManager.getAllEvidence();
      const allActions2 = await dataManager.getAllActions();
      const recentEvidence = allEvidence2
        .filter((e: any) => e.subject === selectedPerson || e.person === selectedPerson)
        .slice(0, 5)
        .map((e: any) => `- ${e.category.toUpperCase()}: ${e.title} (${e.date})`)
        .join('\n') || 'No recent evidence';
      const openActions = allActions2
        .filter((a: any) => (a.person === selectedPerson || a.personId === selectedPerson) && !a.completed)
        .map((a: any) => a.item)
        .join('\n- ') || 'No open actions';

      const variables: Record<string, string> = {
        PERSON_NAME: person.name,
        RECENT_EVIDENCE: recentEvidence,
        OPEN_ACTIONS: openActions
      };

      let finalPrompt = prompt.promptText;

      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        finalPrompt = finalPrompt.replace(regex, value);
      });

      if (customContext.trim()) {
        finalPrompt += `\n\n**Additional Context:**\n${customContext}`;
      }

      console.log('🤖 Auto-generating agenda with Gemini...');

      const result = await callGeminiCLI(finalPrompt, { autoApprove: true });

      if (!result.success) {
        showNotification('error', 'Gemini Failed', result.error || 'Try manual mode');
        return;
      }

      const validation = validateGeminiOutput(result.output, 'agenda');
      if (!validation.valid) {
        console.warn('⚠️ Validation issues:', validation.issues);
      }

      setGeneratedAgenda(result.output);
      setCopied(false);

      showNotification(
        'success',
        '✅ Agenda Generated!',
        `Gemini generated in ${(result.executionTime / 1000).toFixed(1)}s`
      );

      console.log(`✅ Auto-generated agenda in ${(result.executionTime / 1000).toFixed(1)}s`);

    } catch (error) {
      console.error('❌ Auto-generate failed:', error);
      showNotification('error', 'Auto-Generate Failed', 'Try manual mode');
    }
  };

  const extractPostMeetingEvidence = () => {
    if (!meetingOutcomes.trim()) {
      showNotification('error', 'Input Required', 'Please paste meeting outcomes to extract evidence');
      return;
    }

    const person = people.find(p => p.name === selectedPerson);
    if (!person) return;

    const patterns = [
      { regex: /completed|finished|shipped|delivered/i, category: 'delivery', priority: 'high' },
      { regex: /asked for help|shared concern|requested guidance/i, category: 'trust', priority: 'high' },
      { regex: /coached|mentored|guided|taught/i, category: 'coaching', priority: 'medium' },
      { regex: /proposed|identified|suggested|analyzed/i, category: 'strategic', priority: 'medium' },
      { regex: /technical|implemented|debugged|fixed/i, category: 'technical', priority: 'medium' }
    ];

    const sentences = meetingOutcomes.split(/[.!?]+/).filter(s => s.trim().length > 15);
    const extracted: any[] = [];

    sentences.forEach((sentence, idx) => {
      for (const pattern of patterns) {
        if (pattern.regex.test(sentence)) {
          extracted.push({
            category: pattern.category,
            priority: pattern.priority,
            description: sentence.trim(),
            confidence: 75
          });
          break;
        }
      }
    });

    setExtractedEvidence(extracted);
  };

  const saveExtractedEvidence = () => {
    const person = people.find(p => p.name === selectedPerson);
    if (!person) return;

    const today = new Date().toISOString().split('T')[0];

    extractedEvidence.forEach(item => {
      dataManager.addEvidence({
        title: item.description.slice(0, 80),
        description: item.description,
        category: item.category,
        priority: item.priority,
        date: today,
        impact: item.description,
        source: 'smart-agenda',
        direction: 'about-them',
        subject: person.name,
        observer: 'Nitin Dutt Sharma',
        person: person.name,
        tags: ['smart-agenda', 'meeting'],
        verified: true,
        promotionRelevance: item.priority === 'high' ? 70 : 50,
        confidence: item.confidence
      });
    });

    if (onUpdate) onUpdate();

    showNotification(
      'success',
      'Post-Meeting Evidence Saved!',
      `📊 Created ${extractedEvidence.length} items\n✨ Scores updated!\n\nCheck Evidence Portfolio!`
    );

    setMeetingOutcomes('');
    setExtractedEvidence([]);
    setShowExtraction(false);
  };

  // Vibrant colors
  const vibrantPurple = getVibrantColor(categoryColors.leadership, isVibrantMode);
  const vibrantGreen = getVibrantColor(statusColors.success, isVibrantMode);
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-pink-600/15 border-purple-500/40' : 'from-purple-100 to-pink-50 border-purple-300'}`}>
          <div className="flex items-center gap-2.5">
            <Brain className="w-4 h-4 flex-shrink-0 text-purple-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Smart Agenda Generator</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>AI-powered meeting prep with context awareness</p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Select Meeting</label>
            <select
              value={selectedPerson}
              onChange={(e) => setSelectedPerson(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
            >
              <option value="">-- Select person --</option>
              {Object.entries(groupedPeople).map(([category, categoryPeople]) => (
                categoryPeople.length > 0 && (
                  <optgroup key={category} label={category}>
                    {categoryPeople.map(p => (
                      <option key={p.name} value={p.name}>{p.name} - {p.role}</option>
                    ))}
                  </optgroup>
                )
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Additional Context (Optional)</label>
            <textarea value={customContext} onChange={(e) => setCustomContext(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
              rows={2} placeholder="e.g., 'Discuss observability POC timeline'"
            />
          </div>

          {/* Dual-Mode Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={generateAgenda} disabled={!selectedPerson} className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Manual (Claude)
            </button>
            <button onClick={autoGenerateAgendaWithGemini} disabled={!selectedPerson} className="py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> Generate with Gemini ⚡
            </button>
          </div>

          <div className={`mt-2 p-2 rounded-lg ${isDark ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
            <p className={`text-xs ${isDark ? 'text-blue-300' : 'text-blue-900'}`}>
              <strong>Manual:</strong> Copy prompt → Claude.ai | <strong>Auto:</strong> Gemini generates instantly
            </p>
          </div>

          {generatedAgenda && (
            <div className={`rounded-lg border ${isDark ? 'bg-purple-900/20 border-purple-500/30' : 'bg-purple-50 border-purple-200'}`}>
              <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: 'inherit' }}>
                <span className={`text-xs font-semibold ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>Generated Agenda</span>
                <button onClick={async () => { try { await navigator.clipboard.writeText(generatedAgenda); setCopied(true); setTimeout(() => setCopied(false), 2000); showNotification('success', 'Copied!', 'Agenda copied to clipboard'); } catch (error) { showNotification('error', 'Copy Failed', 'Please select and copy manually'); } }}
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${isDark ? 'bg-slate-700 text-slate-200 hover:bg-slate-600' : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'}`}>
                  {copied ? '✅ Copied!' : '📋 Copy'}
                </button>
              </div>
              <div className={`p-3 text-xs whitespace-pre-wrap leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                style={{ fontFamily: 'inherit' }}>{generatedAgenda}</div>
            </div>
          )}
        </div>
      </div>

      {/* Post-meeting evidence */}
      {selectedPerson && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-3 flex items-center gap-2 border-b bg-gradient-to-r ${isDark ? 'from-green-600/20 to-teal-600/10 border-green-500/30' : 'from-green-50 to-teal-50 border-green-200'}`}>
            <span className="text-sm">📊</span>
            <h3 className={`text-xs font-semibold ${isDark ? 'text-green-300' : 'text-green-700'}`}>Post-Meeting Evidence Extraction</h3>
          </div>
          <div className="p-3 space-y-3">
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              💡 After your meeting, paste outcomes to auto-extract evidence!
            </p>

          {!showExtraction && (
            <button onClick={() => setShowExtraction(true)} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold">
              📊 Extract Evidence from Meeting
            </button>
          )}

          {showExtraction && (
            <div className="space-y-3">
              <textarea
                value={meetingOutcomes}
                onChange={(e) => setMeetingOutcomes(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                rows={6}
                placeholder="Paste meeting outcomes..."
              />

              <button onClick={extractPostMeetingEvidence} disabled={!meetingOutcomes.trim()} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Extract Evidence
              </button>

              {extractedEvidence.length > 0 && (
                <div>
                  <h4 className={`font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Found {extractedEvidence.length} Items:</h4>
                  <div className="space-y-2 mb-4">
                    {extractedEvidence.map((item, idx) => {
                      const categoryColor = item.category === 'delivery' ? statusColors.error :
                        item.category === 'coaching' ? statusColors.success :
                          item.category === 'strategic' ? categoryColors.strategic :
                            categoryColors.technical;
                      const vibrantColor = getVibrantColor(categoryColor, isVibrantMode);

                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg text-sm glass-blur-sm transition-all duration-300`}
                          style={{
                            backgroundColor: isDark
                              ? `${vibrantColor}${Math.round(getVibrantOpacity(isVibrantMode, 0.15) * 255).toString(16).padStart(2, '0')}`
                              : `${vibrantColor}${Math.round(getVibrantOpacity(isVibrantMode, 0.1) * 255).toString(16).padStart(2, '0')}`,
                            borderLeft: `3px solid ${vibrantColor}`,
                            boxShadow: isVibrantMode ? `0 0 10px ${vibrantColor}30` : undefined
                          }}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded`}
                              style={{
                                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                                color: vibrantColor
                              }}
                            >
                              {item.category}
                            </span>
                            <span
                              className={`text-xs px-2.5 py-1 rounded font-semibold`}
                              style={{
                                backgroundColor: item.priority === 'high'
                                  ? `${statusColors.error}30`
                                  : `${statusColors.warning}30`,
                                color: item.priority === 'high'
                                  ? getVibrantColor(statusColors.error, isVibrantMode)
                                  : getVibrantColor(statusColors.warning, isVibrantMode),
                                borderWidth: '1px',
                                borderStyle: 'solid',
                                borderColor: item.priority === 'high'
                                  ? `${statusColors.error}50`
                                  : `${statusColors.warning}50`
                              }}
                            >
                              {item.priority}
                            </span>
                          </div>
                          <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{item.description}</p>
                        </div>
                      );
                    })}
                  </div>

                  <button onClick={saveExtractedEvidence} className="w-full py-2 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-lg text-sm font-semibold">
                    💾 Save All Evidence ({extractedEvidence.length})
                  </button>
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-2xl p-5 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="flex items-start gap-3 mb-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${modalType === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                {modalType === 'success' ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
              </div>
              <div className="flex-1">
                <h3 className={`text-sm font-semibold mb-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{modalTitle}</h3>
                <p className={`text-xs whitespace-pre-line ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{modalMessage}</p>
              </div>
            </div>
            <button onClick={() => setShowModal(false)} className={`w-full py-1.5 rounded-lg text-xs font-semibold text-white ${modalType === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartAgenda;