// src/components/GitLabSync.tsx
// ✅ COMPLETE FIX: Token save button + Evidence persistence + Score updates

import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { useToast } from '../hooks/useToast';
import { gitlabService, SavedPrompt, EvidencePreview } from '../services/gitlabService';
import { GitBranch, RefreshCw, CheckCircle, XCircle, Key, Calendar, Zap, Brain, MessageSquare, Link, Save, Sparkles, Send, Award, Code, Users, Target, Download, Plus, Trash2, Eye } from 'lucide-react';

interface GitLabSyncProps {
  onUpdate?: () => void;
}

type ChatTab = 'general' | 'analyze-url' | 'saved-prompts' | 'insights';

const GitLabSync = ({ onUpdate }: GitLabSyncProps) => {
  const { isDark } = useTheme();
  const { toast } = useToast();
  
  const [gitlabToken, setGitlabToken] = useState('');
  const [tokenInput, setTokenInput] = useState(''); // ✅ NEW: Separate input state
  const [isSavingToken, setIsSavingToken] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncResults, setSyncResults] = useState<any>(null);
  const [connectionStatus, setConnectionStatus] = useState<any>(null);
  
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [syncPreset, setSyncPreset] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom'>('daily');
  const [syncTime, setSyncTime] = useState('23:59');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [useAIMode, setUseAIMode] = useState(true);
  const [previewMode, setPreviewMode] = useState(true);
  const [includeAllMRStates, setIncludeAllMRStates] = useState(true);
  const [includeReviewedMRs, setIncludeReviewedMRs] = useState(true);
  const [includeIssues, setIncludeIssues] = useState(true);
  const [includeEvents, setIncludeEvents] = useState(true);
  
  const [showDuoChat, setShowDuoChat] = useState(false);
  const [chatTab, setChatTab] = useState<ChatTab>('general');
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp: string }>>([]);
  const [isChatting, setIsChatting] = useState(false);
  
  const [analyzeUrl, setAnalyzeUrl] = useState('');
  const [urlAnalysis, setUrlAnalysis] = useState('');
  const [isAnalyzingUrl, setIsAnalyzingUrl] = useState(false);
  
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [newPromptName, setNewPromptName] = useState('');
  const [newPromptText, setNewPromptText] = useState('');
  const [showAddPrompt, setShowAddPrompt] = useState(false);
  
  const [evidencePreviews, setEvidencePreviews] = useState<EvidencePreview[]>([]);
  
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error' | 'info'>('success');
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('gitlab-token');
    if (token) {
      setGitlabToken(token);
      setTokenInput(token);
      gitlabService.setToken(token);
      testConnection(token);
    }
    setLastSync(localStorage.getItem('gitlab-last-sync'));
    const preset = localStorage.getItem('gitlab-sync-preset');
    if (preset) setSyncPreset(preset as any);
    const time = localStorage.getItem('gitlab-sync-time');
    if (time) setSyncTime(time);
    const start = localStorage.getItem('gitlab-custom-start-date');
    if (start) setCustomStartDate(start);
    const end = localStorage.getItem('gitlab-custom-end-date');
    if (end) setCustomEndDate(end);
    setSavedPrompts(gitlabService.getSavedPrompts());
  }, []);

  useEffect(() => { if (syncPreset) localStorage.setItem('gitlab-sync-preset', syncPreset); }, [syncPreset]);
  useEffect(() => { if (syncTime) localStorage.setItem('gitlab-sync-time', syncTime); }, [syncTime]);
  useEffect(() => { if (customStartDate) localStorage.setItem('gitlab-custom-start-date', customStartDate); }, [customStartDate]);
  useEffect(() => { if (customEndDate) localStorage.setItem('gitlab-custom-end-date', customEndDate); }, [customEndDate]);
  useEffect(() => { localStorage.setItem('gitlab-auto-sync-enabled', String(autoSyncEnabled)); }, [autoSyncEnabled]);

  // Auto-sync: fires once when token becomes available, checks if interval has elapsed
  useEffect(() => {
    if (!gitlabToken || !autoSyncEnabled || syncPreset === 'custom') return;
    const last = localStorage.getItem('gitlab-last-sync');
    if (!last) return; // Never synced — don't auto-sync on first launch
    const presetMs: Record<string, number> = { daily: 86400000, weekly: 604800000, monthly: 2592000000, quarterly: 7776000000, yearly: 31536000000 };
    const intervalMs = presetMs[syncPreset] || 86400000;
    const msSinceLast = Date.now() - new Date(last).getTime();
    if (msSinceLast >= intervalMs) {
      const timer = setTimeout(() => syncNow(), 2000); // 2s delay so UI renders
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gitlabToken]);

  const testConnection = async (token: string) => {
    try {
      const status = await gitlabService.verifyDuoAccess();
      setConnectionStatus(status);
    } catch {
      setConnectionStatus({ connected: false, duoAvailable: false });
    }
  };

  // ✅ FIX: Explicit token save function
  const saveToken = async () => {
    if (!tokenInput.trim()) {
      toast.warning('Please enter a token');
      return;
    }

    setIsSavingToken(true);
    
    try {
      localStorage.setItem('gitlab-token', tokenInput);
      gitlabService.setToken(tokenInput);
      setGitlabToken(tokenInput);
      
      await testConnection(tokenInput);
      
      showNotification('success', 'Token Saved!', 'GitLab connection established');
    } catch (error) {
      showNotification('error', 'Save Failed', 'Could not save token');
    } finally {
      setIsSavingToken(false);
    }
  };

  const showNotification = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setShowModal(true);
  };

  const syncNow = async () => {
    if (!gitlabToken) { toast.warning('Enter and save token first'); return; }
    setIsSyncing(true);
    setSyncResults(null);
    setEvidencePreviews([]);

    let days = 30;
    if (syncPreset === 'custom' && customStartDate && customEndDate) {
      const start = new Date(customStartDate);
      const end = new Date(customEndDate);
      days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    } else {
      const presetDays: any = { daily: 1, weekly: 7, monthly: 30, quarterly: 90, yearly: 365 };
      days = presetDays[syncPreset] || 30;
    }

    try {
      const result = await gitlabService.sync({
        mode: useAIMode ? 'duo' : 'basic',
        days,
        extractCoaching: false,
        maxMRs: 50,
        maxIssues: 50,
        preview: previewMode,
        includeAllMRStates,
        includeReviewedMRs,
        includeIssues,
        includeEvents
      }, (msg) => console.log('📥', msg));

      if (!result.success) throw new Error(result.error || 'Failed');

      setSyncResults(result);
      const syncTs = new Date().toISOString();
      setLastSync(syncTs);
      localStorage.setItem('gitlab-last-sync', syncTs);

      if (previewMode && result.previews) {
        setEvidencePreviews(result.previews);
        showNotification('info', 'Review Evidence', `Found ${result.previews.length} items to review`);
      } else {
        if (onUpdate) await onUpdate();
        const breakdown = [
          `${result.evidenceCreated} evidence items created`,
          result.reviewedMRsFound ? `${result.reviewedMRsFound} reviews captured` : null,
          result.issuesProcessed ? `${result.issuesProcessed} issues processed` : null,
          result.eventsProcessed ? `${result.eventsProcessed} events processed` : null,
        ].filter(Boolean).join('\n');
        showNotification('success', 'Sync Complete!', breakdown + '\n\nAll dashboards updated');
      }
    } catch (error) {
      showNotification('error', 'Sync Failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsSyncing(false);
    }
  };

  // ✅ FIX: Proper async save with comprehensive updates
  const saveAllPreviews = async () => {
    if (evidencePreviews.length === 0) return;

    try {
      for (const preview of evidencePreviews) {
        gitlabService.saveEvidencePreview(preview);
      }

      const count = evidencePreviews.length;
      setEvidencePreviews([]);
      
      // ✅ FIX: Wait for parent update to complete
      if (onUpdate) {
        await onUpdate();
      }
      
      // ✅ FIX: Force score recalculation
      await dataManager.recalculateScores();
      
      showNotification('success', 'Evidence Saved!', `Saved ${count} items\n\n📈 Leadership scores updated\n👥 Team Performance updated\n🤝 Relationship Health updated\n📊 All dashboards refreshed`);
    } catch (error) {
      console.error('❌ Failed to save previews:', error);
      showNotification('error', 'Save Failed', 'Could not save evidence');
    }
  };

  const sendChat = async () => {
    if (!chatMessage.trim()) return;
    const msg = chatMessage;
    setChatHistory(prev => [...prev, { role: 'user', content: msg, timestamp: new Date().toISOString() }]);
    setChatMessage('');
    setIsChatting(true);
    try {
      const response = await gitlabService.chat(msg);
      setChatHistory(prev => [...prev, { role: 'assistant', content: response, timestamp: new Date().toISOString() }]);
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: `Error: ${error instanceof Error ? error.message : 'Unknown'}`, timestamp: new Date().toISOString() }]);
    } finally {
      setIsChatting(false);
    }
  };

  const quickInsight = async (type: 'promotion' | 'technical' | 'coaching' | 'strategic') => {
    setChatTab('insights');
    setShowDuoChat(true);
    setIsChatting(true);
    const labels: any = { promotion: '🏆 Promotion', technical: '💻 Technical', coaching: '👥 Coaching', strategic: '🎯 Strategic' };
    setChatHistory(prev => [...prev, { role: 'user', content: labels[type], timestamp: new Date().toISOString() }]);
    try {
      const response = await gitlabService.getInsights(type);
      setChatHistory(prev => [...prev, { role: 'assistant', content: response, timestamp: new Date().toISOString() }]);
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: `Error: ${error instanceof Error ? error.message : 'Failed'}`, timestamp: new Date().toISOString() }]);
    } finally {
      setIsChatting(false);
    }
  };

  const analyzeUrlSubmit = async () => {
    if (!analyzeUrl.trim()) return;
    setIsAnalyzingUrl(true);
    setUrlAnalysis('');
    try {
      const type = analyzeUrl.includes('/merge_requests/') || analyzeUrl.startsWith('!') ? 'mr' : 'issue';
      const response = await gitlabService.analyzeSpecificItem(analyzeUrl, type);
      setUrlAnalysis(response);
    } catch (error) {
      setUrlAnalysis(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    } finally {
      setIsAnalyzingUrl(false);
    }
  };

  const createEvidence = async () => {
    if (!analyzeUrl.trim()) return;
    try {
      const evidence = await gitlabService.generateEvidenceFromUrl(analyzeUrl);
      if (!evidence) throw new Error('Failed to generate evidence');
      
      await dataManager.addEvidenceAsync(evidence);
      
      if (onUpdate) await onUpdate();
      
      showNotification('success', 'Evidence Created!', `Category: ${evidence.category}\nScore: ${evidence.promotionRelevance}/100\n\n📊 Dashboards updated`);
      setAnalyzeUrl('');
      setUrlAnalysis('');
    } catch (error) {
      showNotification('error', 'Failed', error instanceof Error ? error.message : 'Unknown');
    }
  };

  const addPrompt = () => {
    if (!newPromptName.trim() || !newPromptText.trim()) { toast.warning('Enter name and text'); return; }
    const prompt: SavedPrompt = { id: `p-${Date.now()}`, name: newPromptName, prompt: newPromptText, category: 'custom', createdAt: new Date().toISOString() };
    gitlabService.savePrompt(prompt);
    setSavedPrompts(gitlabService.getSavedPrompts());
    setNewPromptName('');
    setNewPromptText('');
    setShowAddPrompt(false);
  };

  const runPrompt = async (id: string) => {
    setIsChatting(true);
    const prompt = savedPrompts.find(p => p.id === id);
    if (prompt) setChatHistory(prev => [...prev, { role: 'user', content: prompt.name, timestamp: new Date().toISOString() }]);
    try {
      const response = await gitlabService.runSavedPrompt(id);
      setChatHistory(prev => [...prev, { role: 'assistant', content: response, timestamp: new Date().toISOString() }]);
      setSavedPrompts(gitlabService.getSavedPrompts());
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: `Error: ${error instanceof Error ? error.message : 'Failed'}`, timestamp: new Date().toISOString() }]);
    } finally {
      setIsChatting(false);
    }
  };

  const deletePrompt = (id: string) => {
    if (confirm('Delete?')) {
      gitlabService.deletePrompt(id);
      setSavedPrompts(gitlabService.getSavedPrompts());
    }
  };

  const exportInsights = async () => {
    const lastMsg = [...chatHistory].reverse().find(m => m.role === 'assistant');
    if (!lastMsg) { toast.warning('Nothing to export'); return; }
    const markdown = await gitlabService.exportInsightsAsMarkdown(lastMsg.content, 'Duo Insights');
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `insights-${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('success', 'Exported!', 'Downloaded as Markdown');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-xl p-6 border-2 ${isDark ? 'border-orange-500/30 bg-gradient-to-r from-orange-900/20 to-red-900/20' : 'border-orange-200 bg-gradient-to-r from-orange-50 to-red-50'}`} style={{backdropFilter: 'blur(12px)'}}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
              <GitBranch className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>🦊 GitLab Duo Intelligence</h2>
              <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>AI sync + Chat + Analyze + Smart features</p>
              {lastSync && <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last: {new Date(lastSync).toLocaleString()}</p>}
            </div>
          </div>
          {gitlabToken && (
            <button onClick={() => { 
              gitlabService.clearToken(); 
              setGitlabToken(''); 
              setTokenInput('');
              setConnectionStatus(null); 
            }} className={`px-3 py-2 rounded-lg text-sm transition-smooth ${isDark ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}>
              Disconnect
            </button>
          )}
        </div>
      </div>

      {/* ✅ FIX: Token Section with EXPLICIT Save Button */}
      <div className={`rounded-xl p-6 ${isDark ? 'bg-slate-800/60' : 'bg-white/80'}`} style={{backdropFilter: 'blur(12px)'}}>
        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
          <Key className="w-5 h-5 inline mr-2" />
          Personal Access Token {gitlabToken && '✅'}
        </h3>
        
        <div className={`mb-4 p-4 rounded-lg ${isDark ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'}`}>
          <p className={`text-sm ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>
            <strong>Create at:</strong> GitLab → Avatar → Preferences → Access Tokens<br/>
            <strong>Recommended scopes:</strong> api (full access)<br/>
            <strong>Or minimal:</strong> read_user, read_api, ai_features
          </p>
        </div>

        <div className="flex gap-3">
          <input 
            type="password" 
            value={tokenInput} 
            onChange={(e) => setTokenInput(e.target.value)} 
            onKeyPress={(e) => e.key === 'Enter' && saveToken()}
            placeholder="glpat-xxxxxxxxxxxxxxxxxxxxx" 
            className={`flex-1 px-4 py-3 border-2 rounded-lg ${
              isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
            }`} 
          />
          <button
            onClick={saveToken}
            disabled={!tokenInput.trim() || isSavingToken}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold transition-smooth flex items-center gap-2 shadow-lg"
          >
            {isSavingToken ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Token
              </>
            )}
          </button>
        </div>

        {connectionStatus && gitlabToken && (
          <div className={`mt-4 p-4 rounded-lg ${connectionStatus.connected && connectionStatus.duoAvailable ? isDark ? 'bg-green-900/20 border border-green-500/30' : 'bg-green-50 border border-green-200' : isDark ? 'bg-yellow-900/20 border border-yellow-500/30' : 'bg-yellow-50 border border-yellow-200'}`}>
            <div className="flex items-start gap-3">
              {connectionStatus.connected && connectionStatus.duoAvailable ? <CheckCircle className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-yellow-500" />}
              <div>
                <p className={`text-sm font-semibold ${connectionStatus.connected && connectionStatus.duoAvailable ? 'text-green-600' : 'text-yellow-600'}`}>
                  {connectionStatus.connected && connectionStatus.duoAvailable ? '✅ GitLab + Duo Available' : '⚠️ GitLab OK, Duo Not Available'}
                </p>
                {connectionStatus.connected && !connectionStatus.duoAvailable && (
                  <p className={`text-xs mt-1 ${isDark ? 'text-yellow-300' : 'text-yellow-700'}`}>Using enhanced basic mode (still very smart!)</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Duo Assistant */}
      {gitlabToken && (
        <div className={`rounded-xl p-6 border-2 ${isDark ? 'border-purple-500/30 bg-gradient-to-r from-purple-900/20 to-blue-900/20' : 'border-purple-300 bg-gradient-to-r from-purple-50 to-blue-50'}`} style={{backdropFilter: 'blur(12px)'}}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Brain className="w-6 h-6 text-purple-500" />
              <h3 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>🤖 Duo Assistant</h3>
            </div>
            <button onClick={() => setShowDuoChat(!showDuoChat)} className={`px-4 py-2 rounded-lg transition-smooth ${showDuoChat ? 'bg-purple-600 text-white' : isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {showDuoChat ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { type: 'promotion', label: 'Promotion', icon: Award, color: 'from-green-600 to-emerald-600' },
              { type: 'technical', label: 'Technical', icon: Code, color: 'from-blue-600 to-cyan-600' },
              { type: 'coaching', label: 'Coaching', icon: Users, color: 'from-purple-600 to-pink-600' },
              { type: 'strategic', label: 'Strategic', icon: Target, color: 'from-orange-600 to-red-600' }
            ].map(({ type, label, icon: Icon, color }) => (
              <button key={type} onClick={() => quickInsight(type as any)} disabled={isChatting} className={`p-3 rounded-lg bg-gradient-to-r ${color} text-white hover:opacity-90 disabled:opacity-50 text-sm font-medium shadow-lg transition-smooth`}>
                <Icon className="w-4 h-4 mx-auto mb-1" />{label}
              </button>
            ))}
          </div>

          {showDuoChat && (
            <div className={`rounded-lg p-4 ${isDark ? 'bg-slate-800/80' : 'bg-white/80'}`}>
              <div className="flex gap-2 mb-4 pb-3" style={{borderBottom: `1px solid ${isDark ? '#475569' : '#e2e8f0'}`}}>
                {[
                  { id: 'general', label: 'Chat', icon: MessageSquare },
                  { id: 'analyze-url', label: 'Analyze', icon: Link },
                  { id: 'saved-prompts', label: 'Prompts', icon: Save },
                  { id: 'insights', label: 'Insights', icon: Sparkles }
                ].map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setChatTab(id as ChatTab)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-smooth ${chatTab === id ? 'bg-purple-600 text-white' : isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                    <Icon className="w-4 h-4" />{label}
                  </button>
                ))}
              </div>

              {chatTab === 'general' && (
                <div>
                  <div className={`h-80 overflow-y-auto mb-3 p-4 rounded-lg ${isDark ? 'bg-slate-900/60' : 'bg-slate-50'}`}>
                    {chatHistory.length === 0 ? (
                      <div className={`text-center py-12 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        <Brain className="w-12 h-12 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">Chat with Duo...</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {chatHistory.map((msg, idx) => (
                          <div key={idx} className={msg.role === 'user' ? 'text-right' : 'text-left'}>
                            <div className={`inline-block max-w-[85%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-purple-600 text-white' : isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-900'}`}>
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input type="text" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendChat()} placeholder="Ask Duo..." disabled={isChatting} className={`flex-1 px-4 py-3 border-2 rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                    <button onClick={sendChat} disabled={!chatMessage.trim() || isChatting} className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-smooth">
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                  {chatHistory.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      <button onClick={exportInsights} className={`flex-1 px-4 py-2 text-sm rounded-lg transition-smooth ${isDark ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}>
                        <Download className="w-4 h-4 inline mr-1" />Export
                      </button>
                      <button onClick={() => setChatHistory([])} className={`px-4 py-2 text-sm rounded-lg transition-smooth ${isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Clear</button>
                    </div>
                  )}
                </div>
              )}

              {chatTab === 'analyze-url' && (
                <div>
                  <div className="flex gap-2 mb-4">
                    <input type="text" value={analyzeUrl} onChange={(e) => setAnalyzeUrl(e.target.value)} placeholder="Paste MR URL, !123, or #456" className={`flex-1 px-4 py-3 border-2 rounded-lg ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                    <button onClick={analyzeUrlSubmit} disabled={!analyzeUrl.trim() || isAnalyzingUrl} className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-smooth">
                      {isAnalyzingUrl ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                    </button>
                  </div>
                  {urlAnalysis && (
                    <div>
                      <div className={`p-4 rounded-lg mb-3 max-h-80 overflow-y-auto ${isDark ? 'bg-slate-700/60' : 'bg-purple-50'}`}>
                        <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{urlAnalysis}</p>
                      </div>
                      <button onClick={createEvidence} className="w-full py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-smooth">
                        <Plus className="w-5 h-5 inline mr-2" />Create Evidence
                      </button>
                    </div>
                  )}
                </div>
              )}

              {chatTab === 'saved-prompts' && (
                <div>
                  <div className="flex justify-between mb-4">
                    <h4 className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Saved Prompts</h4>
                    <button onClick={() => setShowAddPrompt(!showAddPrompt)} className="px-3 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-smooth">
                      <Plus className="w-4 h-4 inline" />
                    </button>
                  </div>
                  {showAddPrompt && (
                    <div className={`p-4 rounded-lg mb-4 ${isDark ? 'bg-slate-700/60' : 'bg-purple-50'}`}>
                      <input type="text" value={newPromptName} onChange={(e) => setNewPromptName(e.target.value)} placeholder="Prompt name..." className={`w-full px-4 py-2 border rounded-lg mb-3 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                      <textarea value={newPromptText} onChange={(e) => setNewPromptText(e.target.value)} placeholder="Prompt text..." className={`w-full px-4 py-2 border rounded-lg h-24 mb-3 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                      <button onClick={addPrompt} className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-smooth">Save Prompt</button>
                    </div>
                  )}
                  <div className="space-y-2">
                    {savedPrompts.map(p => (
                      <div key={p.id} className={`p-4 rounded-lg ${isDark ? 'bg-slate-700/40' : 'bg-slate-50'}`}>
                        <div className="flex justify-between">
                          <div className="flex-1">
                            <h5 className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{p.name}</h5>
                            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{p.prompt.slice(0, 80)}...</p>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => runPrompt(p.id)} disabled={isChatting} className="px-3 py-1.5 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 disabled:opacity-50 transition-smooth">Run</button>
                            <button onClick={() => deletePrompt(p.id)} className="px-3 py-1.5 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-smooth">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {chatTab === 'insights' && (
                <div className={`p-4 rounded-lg max-h-96 overflow-y-auto ${isDark ? 'bg-slate-900/60' : 'bg-slate-50'}`}>
                  {chatHistory.length > 0 ? (
                    chatHistory.slice(-1).map((msg, idx) => (
                      <div key={idx}>
                        <div className={`p-4 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-white'}`}>
                          <p className={`text-sm whitespace-pre-wrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{msg.content}</p>
                        </div>
                        <button onClick={exportInsights} className={`w-full mt-3 px-4 py-2 rounded-lg transition-smooth ${isDark ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}>
                          <Download className="w-4 h-4 inline mr-2" />Export as Markdown
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className={`text-center py-12 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Click a Quick Insight button above</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sync Options + Schedule (unified) */}
      <div className={`rounded-xl p-6 ${isDark ? 'bg-slate-800/60' : 'bg-white/80'}`} style={{backdropFilter: 'blur(12px)'}}>
        <h3 className={`text-lg font-bold mb-5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
          <Calendar className="w-5 h-5 inline mr-2" />Sync Configuration
        </h3>

        {/* Activity scope */}
        <div className="mb-5">
          <p className={`text-xs font-semibold uppercase tracking-wider mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Activity Scope</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Merged MRs (authored)', sub: 'MRs you merged', checked: true, locked: true },
              { label: 'All MR states', sub: 'Open + closed + merged', checked: includeAllMRStates, onChange: setIncludeAllMRStates },
              { label: 'Code reviews', sub: 'MRs you reviewed', checked: includeReviewedMRs, onChange: setIncludeReviewedMRs },
              { label: 'Issues', sub: 'Created & assigned', checked: includeIssues, onChange: setIncludeIssues },
              { label: 'Comments & events', sub: 'Notes, approvals, closures', checked: includeEvents, onChange: setIncludeEvents },
            ].map(({ label, sub, checked, onChange, locked }) => (
              <label key={label} className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                locked ? 'opacity-60 cursor-default' : isDark ? 'hover:bg-slate-700/60' : 'hover:bg-slate-50'
              } ${isDark ? 'bg-slate-700/30' : 'bg-slate-50/80'}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={locked ? undefined : (e) => onChange?.(e.target.checked)}
                  disabled={locked}
                  className="mt-0.5 accent-orange-500"
                />
                <div>
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{label}</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{sub}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Mode toggles */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-slate-700/30' : 'bg-slate-50/80'}`}>
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>AI Analysis</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{useAIMode ? 'GitLab Duo' : 'Basic mode'}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={useAIMode} onChange={(e) => setUseAIMode(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>
          <div className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-slate-700/30' : 'bg-slate-50/80'}`}>
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Preview first</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{previewMode ? 'Review before saving' : 'Auto-save'}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={previewMode} onChange={(e) => setPreviewMode(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>

        {/* Auto-sync toggle + schedule */}
        <div className={`p-4 rounded-lg mb-5 ${isDark ? 'bg-slate-700/30' : 'bg-slate-50/80'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-orange-500" />
              <span className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Auto-Sync</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={autoSyncEnabled} onChange={(e) => setAutoSyncEnabled(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
            </label>
          </div>
          {autoSyncEnabled && (
            <div className="space-y-3">
              <div className="flex gap-3">
                <select value={syncPreset} onChange={(e) => setSyncPreset(e.target.value as any)} className={`flex-1 px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly (90 days)</option>
                  <option value="yearly">Yearly (365 days)</option>
                  <option value="custom">Custom Range</option>
                </select>
                {syncPreset !== 'custom' && (
                  <input type="time" value={syncTime} onChange={(e) => setSyncTime(e.target.value)} className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                )}
              </div>
              {syncPreset === 'custom' && (
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} max={customEndDate || new Date().toISOString().split('T')[0]} className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                  <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} min={customStartDate} max={new Date().toISOString().split('T')[0]} className={`px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
                </div>
              )}
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Syncs automatically on app open if {syncPreset === 'custom' ? 'date range selected' : `${syncPreset} interval`} has passed
              </p>
            </div>
          )}
        </div>

        {/* Single sync button */}
        <button onClick={syncNow} disabled={isSyncing || !gitlabToken || (syncPreset === 'custom' && (!customStartDate || !customEndDate))} className="w-full py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg disabled:opacity-50 font-bold text-lg shadow-lg transition-smooth hover:from-orange-700 hover:to-red-700 flex items-center justify-center gap-2">
          {isSyncing ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Analyzing GitLab Activity...
            </>
          ) : (
            <>
              <GitBranch className="w-5 h-5" />
              Sync GitLab Activity{previewMode ? ' (Preview)' : ''}
            </>
          )}
        </button>

        {/* Sync results */}
        {syncResults && !previewMode && (
          <div className={`mt-4 p-4 rounded-lg ${isDark ? 'bg-green-900/30 border border-green-500/30' : 'bg-green-50 border border-green-200'}`}>
            <p className={`text-sm font-semibold mb-2 ${isDark ? 'text-green-300' : 'text-green-800'}`}>
              Sync complete — {syncResults.evidenceCreated} evidence items created
            </p>
            <div className={`grid grid-cols-3 gap-2 text-xs ${isDark ? 'text-green-400' : 'text-green-700'}`}>
              {syncResults.reviewedMRsFound > 0 && <span>{syncResults.reviewedMRsFound} reviews</span>}
              {syncResults.issuesProcessed > 0 && <span>{syncResults.issuesProcessed} issues</span>}
              {syncResults.eventsProcessed > 0 && <span>{syncResults.eventsProcessed} events</span>}
            </div>
          </div>
        )}
      </div>

      {/* Evidence Preview Modal */}
      {evidencePreviews.length > 0 && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" style={{backdropFilter: 'blur(16px)'}}>
          <div className={`rounded-xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto ${isDark ? 'bg-slate-800/95' : 'bg-white/95'}`}>
            <div className="flex justify-between mb-6">
              <h3 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                📋 Review Evidence ({evidencePreviews.length} items)
              </h3>
              <button 
                onClick={saveAllPreviews} 
                className="px-6 py-3 bg-green-600 text-white rounded-lg font-bold shadow-lg hover:bg-green-700 transition-smooth"
              >
                💾 Save All
              </button>
            </div>
            <div className="space-y-4">
              {evidencePreviews.map((p, idx) => (
                <div key={idx} className={`p-4 rounded-lg border-2 ${isDark ? 'bg-slate-700/60 border-purple-500/30' : 'bg-purple-50 border-purple-200'}`}>
                  <div className="flex justify-between">
                    <div className="flex-1">
                      <div className="flex gap-2 mb-2">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-white text-slate-900'}`}>{p.category}</span>
                        <span className={`text-xs px-2 py-1 rounded ${p.promotionRelevance >= 80 ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{p.promotionRelevance}/100</span>
                      </div>
                      <h4 className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{p.title}</h4>
                      <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{p.description.slice(0, 150)}...</p>
                    </div>
                    <button 
                      onClick={async () => { 
                        gitlabService.saveEvidencePreview(p); 
                        setEvidencePreviews(prev => prev.filter(x => x.sourceItem !== p.sourceItem)); 
                        if (evidencePreviews.length === 1 && onUpdate) {
                          await onUpdate();
                          await dataManager.recalculateScores();
                        }
                      }} 
                      className="px-4 py-2 bg-green-600 text-white rounded ml-4 hover:bg-green-700 transition-smooth"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setEvidencePreviews([])} className={`w-full mt-4 px-6 py-3 rounded-lg transition-smooth ${isDark ? 'bg-slate-700 text-slate-200 hover:bg-slate-600' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" style={{backdropFilter: 'blur(12px)'}}>
          <div className={`rounded-xl p-8 max-w-md w-full ${isDark ? 'bg-slate-800/95' : 'bg-white/95'}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${modalType === 'success' ? 'bg-green-500/20' : modalType === 'error' ? 'bg-red-500/20' : 'bg-blue-500/20'}`}>
                {modalType === 'success' ? <CheckCircle className="w-6 h-6 text-green-500" /> : modalType === 'error' ? <XCircle className="w-6 h-6 text-red-500" /> : <Eye className="w-6 h-6 text-blue-500" />}
              </div>
              <div className="flex-1">
                <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{modalTitle}</h3>
                <p className={`text-sm whitespace-pre-line ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{modalMessage}</p>
              </div>
            </div>
            <button onClick={() => setShowModal(false)} className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-smooth">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GitLabSync;
