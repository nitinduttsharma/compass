// src/components/PromotionBuilder.tsx
// v2.0.7 - Ready for AI Prompt Library integration

import { useState } from 'react';
import { FileText, Sparkles, Users, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { dataManager } from '../services/dataManager';
import { promptLibraryService } from '../services/promptLibraryService';
import { useTheme } from '../context/ThemeContext';

interface Evidence {
  id: string;
  title: string;
  description: string;
  date: string;
  category: string;
  priority: string;
  person?: string;
  subject?: string;
  impact?: string;
}

interface PromotionBuilderProps {
  people: Array<{
    id: string;
    name: string;
    role: string;
    category: string;
  }>;
}

const PromotionBuilder = ({ people }: PromotionBuilderProps) => {
  const { isDark } = useTheme();
  const [selectedPerson, setSelectedPerson] = useState('');
  const [evidencePeriod, setEvidencePeriod] = useState('6');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [useCustomPeriod, setUseCustomPeriod] = useState(false);
  const [generatedDoc, setGeneratedDoc] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [evidenceStats, setEvidenceStats] = useState({ technical: 0, coaching: 0, strategic: 0, delivery: 0 });
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [modalMessage, setModalMessage] = useState('');

  const teamMembers = people.filter(p => p.category === 'team');

  const showNotification = (type: 'success' | 'error', message: string) => {
    setModalType(type);
    setModalMessage(message);
    setShowModal(true);
  };

  const detectPromotionLevel = (role: string): string => {
    const roleLower = role.toLowerCase();
    if (roleLower.includes('intermediate')) return 'Grade 6 to Grade 7 (Senior)';
    if (roleLower.includes('senior') && !roleLower.includes('staff')) return 'Grade 7 to Grade 8 (Staff)';
    if (roleLower.includes('associate')) return 'Grade 5 to Grade 6 (Intermediate)';
    return 'Custom Level';
  };

  const matchesPersonName = (evidencePerson: string | undefined, targetName: string): boolean => {
    if (!evidencePerson) return false;
    const cleaned = evidencePerson.replace(/@/g, '').trim();
    if (cleaned === targetName || cleaned.toLowerCase() === targetName.toLowerCase()) return true;
    const firstName = targetName.split(' ')[0];
    if (cleaned.toLowerCase().includes(firstName.toLowerCase())) return true;
    const lastName = targetName.split(' ').pop();
    return !!(lastName && cleaned.toLowerCase().includes(lastName.toLowerCase()));
  };

  const generateDocument = async () => {
    if (!selectedPerson) {
      showNotification('error', 'Please select a team member');
      return;
    }
    setIsGenerating(true);
    const person = teamMembers.find(p => p.name === selectedPerson);
    if (!person) return;
    const promotionLevel = detectPromotionLevel(person.role);
    const allEvidence = await dataManager.getAllEvidence();
    let startDate: Date;
    let endDate = new Date();
    if (useCustomPeriod && customStartDate && customEndDate) {
      startDate = new Date(customStartDate);
      endDate = new Date(customEndDate);
    } else {
      const monthsAgo = parseInt(evidencePeriod);
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - monthsAgo);
    }
    const relevantEvidence = allEvidence.filter((e: Evidence) => {
      const evidenceDate = new Date(e.date);
      const inPeriod = evidenceDate >= startDate && evidenceDate <= endDate;
      const matchesBySubject = e.subject && matchesPersonName(e.subject, selectedPerson);
      const matchesByPerson = e.person && matchesPersonName(e.person, selectedPerson);
      const matchesByContent = e.title?.includes(selectedPerson) || e.description?.includes(selectedPerson);
      return inPeriod && (matchesBySubject || matchesByPerson || matchesByContent);
    }) || [];
    const technical = relevantEvidence.filter(e => e.category === 'technical');
    const coaching = relevantEvidence.filter(e => e.category === 'coaching');
    const strategic = relevantEvidence.filter(e => e.category === 'strategic');
    const delivery = relevantEvidence.filter(e => e.category === 'delivery');
    setEvidenceStats({technical: technical.length, coaching: coaching.length, strategic: strategic.length, delivery: delivery.length});
    setTimeout(() => {
      const monthsOrPeriod = useCustomPeriod ? `${customStartDate} to ${customEndDate}` : `${evidencePeriod} months`;
      let document = '';
      if (promotionLevel.includes('Grade 7 to Grade 8')) {
        document = `# Engineering Promotion Proposal
## ${person.name}: Senior (Grade 7) → Staff Engineer (Grade 8)

**Candidate:** ${person.name}  
**Current Role:** ${person.role}  
**Proposed Role:** Staff Engineer (Grade 8)  
**Evaluation Period:** ${monthsOrPeriod}  
**Evidence Items:** ${technical.length + coaching.length + strategic.length + delivery.length}

## 1. Technical Leadership

${person.name} demonstrates broad technical expertise with in-depth knowledge of the EA Ecosystems domain.

**Technical Contributions (${technical.length}):**
${technical.length > 0 ? technical.slice(0,5).map(e => `- **${e.title}** (${new Date(e.date).toLocaleDateString()})\n  ${e.description}`).join('\n\n') : '*Manager observation: Consistent technical contributions.*'}

**Delivery Evidence (${delivery.length}):**
${delivery.length > 0 ? delivery.slice(0,3).map(e => `- **${e.title}** (${new Date(e.date).toLocaleDateString()})\n  ${e.description}`).join('\n\n') : '*Manager observation: Consistent delivery.*'}

## 2. Team Leadership

**Coaching & Mentorship (${coaching.length}):**
${coaching.length > 0 ? coaching.slice(0,4).map(e => `- **${e.title}** (${new Date(e.date).toLocaleDateString()})\n  ${e.description}`).join('\n\n') : '*Manager observation: Regular mentoring.*'}

**Strategic Thinking (${strategic.length}):**
${strategic.length > 0 ? strategic.slice(0,3).map(e => `- **${e.title}** (${new Date(e.date).toLocaleDateString()})\n  ${e.description}`).join('\n\n') : '*Manager observation: Strategic thinking demonstrated.*'}

## Manager Assessment
**Recommendation:** APPROVE promotion to Staff Engineer (Grade 8)

**Prepared:** ${new Date().toLocaleDateString()}  
**Manager:** Nitin Dutt Sharma`;
      } else {
        document = `# Engineering Promotion Proposal
## ${person.name}: Intermediate (Grade 6) → Senior Engineer (Grade 7)

**Candidate:** ${person.name}  
**Evaluation Period:** ${monthsOrPeriod}  
**Evidence Items:** ${technical.length + coaching.length + strategic.length + delivery.length}

## Technical Execution
${technical.length > 0 ? technical.slice(0,5).map(e => `- **${e.title}**\n  ${e.description}`).join('\n\n') : '*Consistent technical contributions.*'}

## Manager Assessment
**Recommendation:** APPROVE promotion to Senior Engineer (Grade 7)`;
      }
      setGeneratedDoc(document);
      setIsGenerating(false);
    }, 1500);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedDoc);
      showNotification('success', '✅ Copied to clipboard!');
    } catch {
      showNotification('error', '❌ Copy failed');
    }
  };

  const openInGoogleDocs = async () => {
    try {
      await navigator.clipboard.writeText(generatedDoc);
      window.open('https://docs.google.com/document/create', '_blank');
      showNotification('success', '✅ Opening Google Docs - Press Cmd+V!');
    } catch {
      showNotification('error', '❌ Copy failed');
    }
  };

  const selectedPersonData = teamMembers.find(p => p.name === selectedPerson);
  const promotionLevel = selectedPersonData ? detectPromotionLevel(selectedPersonData.role) : '';

  return (
    <div className="space-y-6">
      <div className={`rounded-xl p-6 border-2 shadow-lg ${isDark ? 'border-purple-500/30 bg-gradient-to-r from-purple-900/20 to-blue-900/20' : 'border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50'}`} style={{backdropFilter: 'blur(12px)'}}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Promotion Document Generator</h2>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>GitLab official framework</p>
          </div>
        </div>
      </div>

      <div className={`rounded-xl p-6 shadow-lg border ${isDark ? 'bg-slate-800/60 border-slate-700/30' : 'bg-white/80 border-slate-200/40'}`} style={{backdropFilter: 'blur(12px)'}}>
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Team Member</label>
            <select value={selectedPerson} onChange={(e) => setSelectedPerson(e.target.value)} className={`w-full px-4 py-3 border rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
              <option value="">-- Select --</option>
              {teamMembers.map(p => <option key={p.id} value={p.name}>{p.name} ({p.role})</option>)}
            </select>
            {selectedPersonData && (
              <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-purple-900/20' : 'bg-purple-50'}`}>
                <p className={`text-sm font-bold ${isDark ? 'text-purple-300' : 'text-purple-900'}`}>{promotionLevel}</p>
              </div>
            )}
          </div>
          <div>
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Evidence Period</label>
            <div className="flex gap-2 mb-3">
              <button onClick={() => setUseCustomPeriod(false)} className={`px-4 py-2 rounded-lg text-sm ${!useCustomPeriod ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>Preset</button>
              <button onClick={() => setUseCustomPeriod(true)} className={`px-4 py-2 rounded-lg text-sm ${useCustomPeriod ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>Custom</button>
            </div>
            {!useCustomPeriod ? (
              <select value={evidencePeriod} onChange={(e) => setEvidencePeriod(e.target.value)} className={`w-full px-4 py-3 border rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`}>
                <option value="3">Last 3 months</option>
                <option value="6">Last 6 months</option>
                <option value="12">Last 12 months</option>
              </select>
            ) : (
              <div className="space-y-2">
                <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} className={`w-full px-4 py-3 border rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`} />
                <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} className={`w-full px-4 py-3 border rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'}`} />
              </div>
            )}
          </div>
        </div>
        <button onClick={generateDocument} disabled={!selectedPerson || isGenerating} className="w-full py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 font-bold flex items-center justify-center gap-2">
          {isGenerating ? <><div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Generating...</> : <><Sparkles className="w-6 h-6" />Generate Document</>}
        </button>
      </div>

      {generatedDoc && evidenceStats.technical + evidenceStats.coaching + evidenceStats.strategic + evidenceStats.delivery > 0 && (
        <div className={`border-2 rounded-xl p-5 ${isDark ? 'border-green-500/30 bg-green-900/20' : 'border-green-300 bg-green-50'}`}>
          <h3 className={`font-bold mb-3 ${isDark ? 'text-green-400' : 'text-green-800'}`}>📊 Evidence Used:</h3>
          <div className="grid grid-cols-4 gap-4">
            {[
              { value: evidenceStats.technical, label: 'Technical' },
              { value: evidenceStats.coaching, label: 'Coaching' },
              { value: evidenceStats.strategic, label: 'Strategic' },
              { value: evidenceStats.delivery, label: 'Delivery' }
            ].map((stat, idx) => (
              <div key={idx} className={`text-center p-4 rounded-lg ${isDark ? 'bg-slate-700/60' : 'bg-white/80'}`}>
                <p className="text-3xl font-bold text-blue-600">{stat.value}</p>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {generatedDoc && (
        <div className={`rounded-xl p-6 shadow-lg ${isDark ? 'bg-slate-800/60' : 'bg-white/80'}`}>
          <div className="flex justify-between mb-4">
            <h3 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Generated Document</h3>
            <div className="flex gap-2">
              <button onClick={copyToClipboard} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">📋 Copy</button>
              <button onClick={openInGoogleDocs} className="px-5 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700">📄 Google Docs</button>
            </div>
          </div>
          <div className={`rounded-lg p-6 max-h-[600px] overflow-y-auto ${isDark ? 'bg-slate-700/60' : 'bg-slate-50/80'}`}>
            <pre className={`text-sm whitespace-pre-wrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{generatedDoc}</pre>
          </div>
        </div>
      )}

      {!generatedDoc && (
        <div className={`rounded-xl p-12 text-center ${isDark ? 'bg-slate-800/60' : 'bg-white/80'}`}>
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-purple-900/40' : 'bg-purple-100'}`}>
            <FileText className="w-10 h-10 text-purple-600" />
          </div>
          <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Ready to Generate</h3>
          <p className={`max-w-md mx-auto ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Select team member and period above</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" style={{backdropFilter: 'blur(12px)'}}>
          <div className={`rounded-xl p-8 max-w-md w-full ${isDark ? 'bg-slate-800/95 border border-slate-700/50' : 'bg-white/95 border border-slate-200'}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${modalType === 'success' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                {modalType === 'success' ? <CheckCircle className="w-6 h-6 text-green-500" /> : <XCircle className="w-6 h-6 text-red-500" />}
              </div>
              <div className="flex-1">
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{modalType === 'success' ? 'Success' : 'Error'}</h3>
                <p className={`text-sm whitespace-pre-line ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{modalMessage}</p>
              </div>
            </div>
            <button onClick={() => setShowModal(false)} className={`w-full px-6 py-3 rounded-lg font-semibold ${modalType === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white`}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromotionBuilder;
