// src/components/AppraisalGenerator.tsx
// v2.0.8 - GEMINI CLI INTEGRATION

import { useState } from 'react';
import { Award, Sparkles, Copy, FileText, CheckCircle, XCircle, Zap } from 'lucide-react';
import { dataManager } from '../services/dataManager';
import { promptLibraryService } from '../services/promptLibraryService';
import { callGeminiCLI, validateGeminiOutput } from '../services/geminiService';
import { useTheme } from '../context/ThemeContext';
import { categoryColors, statusColors, uiColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow } from '../utils/d3-helpers';
import PromotionBuilder from './PromotionBuilder';

interface AppraisalGeneratorProps {
  people: Array<{
    id: string;
    name: string;
    role: string;
    category: string;
  }>;
}

const AppraisalGenerator = ({ people }: AppraisalGeneratorProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'reviews' | 'promotions'>('reviews');
  const [selectedPerson, setSelectedPerson] = useState('');
  const [period, setPeriod] = useState('Q4 2025');
  const [generated, setGenerated] = useState('');
  const [copied, setCopied] = useState(false);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [modalMessage, setModalMessage] = useState('');

  const teamMembers = people.filter(p => p.category === 'team');

  const showNotification = (type: 'success' | 'error', message: string) => {
    setModalType(type);
    setModalMessage(message);
    setShowModal(true);
  };

  const generatePerformanceReview = async () => {
    if (!selectedPerson) {
      showNotification('error', 'Please select a team member');
      return;
    }

    const person = teamMembers.find(p => p.name === selectedPerson);
    if (!person) return;

    try {
      // 🎯 GET PROMPT FROM AI LIBRARY
      const prompt = await promptLibraryService.getById('performance-evidence');
      
      if (!prompt) {
        showNotification('error', 'performance-evidence prompt not found in AI Library');
        return;
      }

      const [allEvidence, allActions] = await Promise.all([
        dataManager.getAllEvidence(),
        dataManager.getAllActions(),
      ]);
      const evidence = allEvidence.filter((e: any) => e.person === selectedPerson);
      const actions = allActions.filter((a: any) => a.person === selectedPerson);

      // Format evidence for prompt
      const evidenceText = evidence.map(e => 
        `${e.category.toUpperCase()}: ${e.title} - ${e.description} (${e.date}, Priority: ${e.priority})`
      ).join('\n');

      // 🎯 SUBSTITUTE VARIABLES  
      const variables: Record<string, string> = {
        SOURCE_TEXT: evidenceText || 'No evidence available for this team member',
        PERSON_NAME: selectedPerson
      };

      let finalPrompt = prompt.promptText;
      
      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        finalPrompt = finalPrompt.replace(regex, value);
      });

      // Add period context
      finalPrompt += `\n\n**Review Period:** ${period}\n**Total Evidence Items:** ${evidence.length}\n**Actions Completed:** ${actions.filter(a => a.completed).length}/${actions.length}`;

      setGenerated(finalPrompt);
      
      console.log(`✅ Generated appraisal using AI Library: performance-evidence`);
      
    } catch (error) {
      console.error('❌ Appraisal generation failed:', error);
      showNotification('error', 'Generation failed - check console');
    }
  };

  // 🎯 AUTO-GENERATE with Gemini CLI
  const autoGenerateWithGemini = async () => {
    if (!selectedPerson) {
      showNotification('error', 'Please select a team member');
      return;
    }

    try {
      const prompt = await promptLibraryService.getById('performance-evidence');
      if (!prompt) {
        showNotification('error', 'performance-evidence prompt not found');
        return;
      }

      const person = teamMembers.find(p => p.name === selectedPerson);
      const allEvidence2 = await dataManager.getAllEvidence();
      const evidence = allEvidence2.filter((e: any) => e.person === selectedPerson);

      const evidenceText = evidence.map(e => 
        `${e.category.toUpperCase()}: ${e.title} - ${e.description} (${e.date}, Priority: ${e.priority})`
      ).join('\n');

      const variables: Record<string, string> = {
        SOURCE_TEXT: evidenceText || 'No evidence available',
        PERSON_NAME: selectedPerson
      };

      let finalPrompt = prompt.promptText;
      Object.entries(variables).forEach(([key, value]) => {
        finalPrompt = finalPrompt.replace(new RegExp(`{{${key}}}`, 'g'), value);
      });

      finalPrompt += `\n\n**Review Period:** ${period}`;

      console.log('🤖 Auto-generating appraisal with Gemini...');

      const result = await callGeminiCLI(finalPrompt, { autoApprove: true });

      if (!result.success) {
        showNotification('error', `Gemini failed: ${result.error}`);
        return;
      }

      setGenerated(result.output);
      showNotification('success', `✅ Generated in ${(result.executionTime / 1000).toFixed(1)}s`);

      console.log(`✅ Auto-generated appraisal in ${(result.executionTime / 1000).toFixed(1)}s`);

    } catch (error) {
      console.error('❌ Auto-generate failed:', error);
      showNotification('error', 'Auto-generate failed');
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generated);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showNotification('success', '✅ Review copied to clipboard!');
    } catch (err) {
      showNotification('error', '❌ Failed to copy to clipboard');
    }
  };

  const openInGoogleDocs = async () => {
    try {
      await navigator.clipboard.writeText(generated);
      window.open('https://docs.google.com/document/create', '_blank');
      showNotification('success', '✅ Copied! Press Cmd+V in Google Docs');
    } catch (err) {
      showNotification('error', '❌ Failed to copy to clipboard');
    }
  };

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-blue-600/30 to-purple-600/15 border-blue-500/40' : 'from-blue-100 to-purple-50 border-blue-300'}`}>
          <div className="flex items-center gap-2.5">
            <Award className="w-4 h-4 flex-shrink-0 text-blue-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Performance & Advancement</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Performance reviews and promotion documents</p>
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div className={`flex gap-1 p-1 border-b ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
          {[
            { id: 'reviews', label: 'Performance Reviews', Icon: Award },
            { id: 'promotions', label: 'Promotions', Icon: Sparkles },
          ].map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === id ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>

        {/* Reviews tab */}
        {activeTab === 'reviews' && (
          <div className="p-4 space-y-3">
            {/* Controls row */}
            <div className="grid grid-cols-4 gap-3 items-end">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Team Member</label>
                <select value={selectedPerson} onChange={(e) => setSelectedPerson(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                  <option value="">-- Select --</option>
                  {teamMembers.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Review Period</label>
                <select value={period} onChange={(e) => setPeriod(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                  <option value="Q4 2025">Q4 2025</option>
                  <option value="H2 2025">H2 2025</option>
                  <option value="FY2025">FY 2025</option>
                  <option value="Q1 2026">Q1 2026</option>
                </select>
              </div>
              <button onClick={generatePerformanceReview} disabled={!selectedPerson}
                className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Generate
              </button>
              <button onClick={autoGenerateWithGemini} disabled={!selectedPerson}
                className="py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> Generate with Gemini ⚡
              </button>
            </div>

            {/* Output */}
            {generated ? (
              <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
                <div className={`px-3 py-2 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-green-600/20 to-teal-600/10 border-green-500/30' : 'from-green-50 to-teal-50 border-green-200'}`}>
                  <span className={`text-xs font-semibold ${isDark ? 'text-green-300' : 'text-green-700'}`}>Generated Review — {selectedPerson} · {period}</span>
                  <div className="flex gap-2">
                    <button onClick={copyToClipboard}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                      <Copy className="w-3 h-3" />{copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button onClick={openInGoogleDocs}
                      className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                      title="Copies to clipboard and opens a blank Google Doc — paste with Cmd+V">
                      <FileText className="w-3 h-3" /> Copy + Open Google Docs
                    </button>
                  </div>
                </div>
                <div className={`p-4 text-sm whitespace-pre-wrap leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                  style={{ fontFamily: 'inherit' }}>{generated}</div>
              </div>
            ) : (
              <div className={`rounded-xl border border-dashed flex flex-col items-center justify-center py-12 gap-2 ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
                <FileText className="w-8 h-8 opacity-40" />
                <p className="text-sm font-medium">Select a team member and generate a review</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'promotions' && (
          <div className="p-4">
            <PromotionBuilder people={people} />
          </div>
        )}
      </div>

      {/* Compact Notification Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-2xl p-5 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="flex items-start gap-3 mb-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${modalType === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                {modalType === 'success' ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
              </div>
              <div className="flex-1">
                <h3 className={`text-sm font-semibold mb-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{modalType === 'success' ? 'Success' : 'Error'}</h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{modalMessage}</p>
              </div>
            </div>
            <button onClick={() => setShowModal(false)}
              className={`w-full py-1.5 rounded-lg text-xs font-semibold text-white ${modalType === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppraisalGenerator;
