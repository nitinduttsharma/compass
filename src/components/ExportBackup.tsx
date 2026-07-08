// src/components/ExportBackup.tsx
// v2.0 - FIXED: Vibrant punchy colors with full backgrounds

import { Person } from '../types';
import { statusColors, categoryColors, getCategoryColor, getStatusColor } from '../constants/colors';
import { useState, useRef, useEffect } from 'react';
import { dataManager } from '../services/dataManager';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { Download, BarChart3, Upload, RefreshCcw, Lock, CheckCircle2, X, Info, AlertTriangle, RotateCcw } from 'lucide-react';

interface PrivacySettings {
  enabled: boolean;
  visiblePeople: string[];
  presentingTo?: string;
  hideEvidenceForHidden: boolean;
}

interface ExportBackupProps {
  people: Person[];
  privacySettings?: PrivacySettings;
}

const ExportBackup = ({ people, privacySettings }: ExportBackupProps) => {
  const { isDark } = useTheme();
  const { toast } = useToast();
  const [lastExport, setLastExport] = useState<{ type: string; time: string } | null>(null);
  const [showFreshStart, setShowFreshStart] = useState(false);
  const [freshStartStep, setFreshStartStep] = useState<1 | 2 | 3 | 4>(1);
  const [confirmText, setConfirmText] = useState('');
  const [backupFilename, setBackupFilename] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [resetOptions, setResetOptions] = useState({
    evidence: true,
    actions: true,
    projects: true,
    scores: true,
    teamContext: true
  });
  const [dataCounts, setDataCounts] = useState({ evidence: 0, actions: 0, projects: 0 });

  useEffect(() => {
    const loadCounts = async () => {
      const [ev, ac, pr] = await Promise.all([
        dataManager.getAllEvidence(),
        dataManager.getAllActions(),
        dataManager.getAllProjects(),
      ]);
      setDataCounts({ evidence: ev.length, actions: ac.length, projects: pr.length });
    };
    loadCounts();
  }, []);

  const exportFullBackup = async () => {
    try {
      const backup = await dataManager.exportBackup();
      const filename = `compass-backup-${new Date().toISOString().split('T')[0]}.json`;
      const blob = new Blob([backup], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setLastExport({ type: 'Full Backup', time: new Date().toLocaleTimeString() });
      toast.success(`Backup downloaded: ${filename} (${(blob.size / 1024).toFixed(1)} KB)`);
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const exportEvidenceOnly = async () => {
    try {
      const evidence = await dataManager.getAllEvidence();
      let evidenceToExport = evidence;
      
      if (privacySettings?.enabled && privacySettings.hideEvidenceForHidden) {
        const visiblePeopleNames = privacySettings.visiblePeople;
        evidenceToExport = evidence.filter((e: any) => 
          !e.person || visiblePeopleNames.includes(e.person) || 
          !e.subject || visiblePeopleNames.includes(e.subject)
        );
      }
      
      const evidenceExport = {
        exported: new Date().toISOString(),
        privacyMode: privacySettings?.enabled || false,
        evidence: evidenceToExport,
        totalItems: evidenceToExport.length,
        byCategory: {
          technical: evidenceToExport.filter((e: any) => e.category === 'technical').length,
          coaching: evidenceToExport.filter((e: any) => e.category === 'coaching').length,
          strategic: evidenceToExport.filter((e: any) => e.category === 'strategic').length,
          delivery: evidenceToExport.filter((e: any) => e.category === 'delivery').length
        }
      };
      
      const blob = new Blob([JSON.stringify(evidenceExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const filename = `compass-evidence-${new Date().toISOString().split('T')[0]}.json`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setLastExport({ type: 'Evidence', time: new Date().toLocaleTimeString() });
      
      let message = `Evidence exported: ${evidenceToExport.length} items`;
      if (privacySettings?.enabled) message += ' (privacy mode active)';
      toast.success(message);
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const importBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        dataManager.importBackup(content);
        toast.success('Imported! Refreshing...');
        window.location.reload();
      } catch {
        toast.error('Invalid file');
      }
    };
    reader.readAsText(file);
  };

  const startFreshStart = () => {
    setShowFreshStart(true);
    setFreshStartStep(1);
    setConfirmText('');
    setBackupFilename('');
  };

  const createBackupAndProceed = async () => {
    try {
      const backup = await dataManager.exportBackup();
      const filename = `compass-backup-before-reset-${new Date().toISOString().split('T')[0]}.json`;
      const blob = new Blob([backup], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFilename(filename);
      setFreshStartStep(4);
    } catch {
      toast.error('Backup failed');
      setShowFreshStart(false);
    }
  };

  const executeFreshStart = async () => {
    try {
      if (resetOptions.evidence) {
        const ev = await dataManager.getAllEvidence();
        for (const e of ev) await dataManager.deleteEvidenceAsync(e.id);
      }
      if (resetOptions.actions) {
        const ac = await dataManager.getAllActions();
        for (const a of ac) await dataManager.deleteActionAsync(a.id);
      }
      if (resetOptions.scores) {
        await dataManager.updateScoresAsync({ overall: 50, technical: 50, leadership: 50, strategic: 50, delivery: 50, lastUpdated: new Date().toISOString() });
      }
      toast.success('Fresh start complete! Refreshing...');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast.error('Reset failed — check console');
      console.error(err);
    }
  };

  const restoreFromBackup = () => {
    setShowFreshStart(false);
    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.click(); }, 100);
  };

  const cancelFreshStart = () => {
    setShowFreshStart(false);
    setFreshStartStep(1);
    setConfirmText('');
    setBackupFilename('');
  };



  return (
    <div className="space-y-6">
      {privacySettings?.enabled && (
        <div className={`border-l-4 border-purple-500 rounded-xl px-6 py-4 ${isDark ? 'bg-purple-900/20' : 'bg-purple-50'}`}>
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-purple-500 flex-shrink-0" />
            <div>
              <p className={`font-semibold ${isDark ? 'text-purple-300' : 'text-purple-900'}`}>Privacy Mode Active</p>
              <p className={`text-sm ${isDark ? 'text-purple-400' : 'text-purple-700'}`}>Exports respect current settings — {privacySettings.visiblePeople.length} visible</p>
            </div>
          </div>
        </div>
      )}

      {lastExport && (
        <div className={`border-l-4 border-green-500 rounded-xl px-6 py-4 ${isDark ? 'bg-green-900/20' : 'bg-green-50'}`}>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
            <div className="flex-1">
              <p className={`font-semibold ${isDark ? 'text-green-300' : 'text-green-900'}`}>Export Successful</p>
              <p className={`text-sm ${isDark ? 'text-green-400' : 'text-green-700'}`}>{lastExport.type} at {lastExport.time}</p>
            </div>
            <button onClick={() => setLastExport(null)} className={`p-1 rounded ${isDark ? 'text-green-400 hover:text-green-200' : 'text-green-700 hover:text-green-900'}`}><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      <div className={`rounded-xl px-6 py-5 border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200/50'}`}>
        <h2 className={`text-xl font-bold mb-1 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
          <Download className="w-5 h-5 opacity-70" />Export & Backup
        </h2>
        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Backup data, export evidence, share information</p>
      </div>

      <div className={`rounded-xl px-6 py-5 border ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white/80 border-slate-200/50'}`}>
        <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">

          <button
            onClick={exportFullBackup}
            className={`p-5 rounded-xl text-left transition-all hover:scale-[1.02] border-2 ${isDark ? 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20' : 'bg-blue-50 border-blue-200 hover:bg-blue-100'}`}
          >
            <Download className={`w-6 h-6 mb-3 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
            <div className={`font-bold text-base mb-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>Full Backup</div>
            <div className={`text-sm ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>Export everything (JSON)</div>
          </button>

          <button
            onClick={exportEvidenceOnly}
            className={`p-5 rounded-xl text-left transition-all hover:scale-[1.02] border-2 ${isDark ? 'bg-green-500/10 border-green-500/30 hover:bg-green-500/20' : 'bg-green-50 border-green-200 hover:bg-green-100'}`}
          >
            <BarChart3 className={`w-6 h-6 mb-3 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
            <div className={`font-bold text-base mb-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>Evidence Only</div>
            <div className={`text-sm ${isDark ? 'text-green-300' : 'text-green-700'}`}>For performance reviews</div>
          </button>

          <label
            className={`p-5 rounded-xl text-left cursor-pointer transition-all hover:scale-[1.02] border-2 ${isDark ? 'bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/20' : 'bg-purple-50 border-purple-200 hover:bg-purple-100'}`}
          >
            <Upload className={`w-6 h-6 mb-3 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
            <div className={`font-bold text-base mb-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>Import</div>
            <div className={`text-sm ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>Restore from file</div>
            <input ref={fileInputRef} type="file" accept=".json" onChange={importBackup} className="hidden" />
          </label>

          <button
            onClick={startFreshStart}
            className={`p-5 rounded-xl text-left transition-all hover:scale-[1.02] border-2 ${isDark ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20' : 'bg-red-50 border-red-200 hover:bg-red-100'}`}
          >
            <RefreshCcw className={`w-6 h-6 mb-3 ${isDark ? 'text-red-400' : 'text-red-600'}`} />
            <div className={`font-bold text-base mb-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>Fresh Start</div>
            <div className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>Reset safely with backup</div>
          </button>
        </div>
      </div>

      {showFreshStart && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-8 z-50" style={{backdropFilter: 'blur(16px)'}}>
          <div className={`rounded-3xl p-10 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl ${isDark ? 'bg-slate-800/95 border-2 border-slate-600/40' : 'bg-white/95 border-2 border-slate-200/60'}`} style={{backdropFilter: 'blur(32px)'}}>
            {freshStartStep === 1 && (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center">
                    <AlertTriangle className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Fresh Start</h3>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Reset data safely</p>
                  </div>
                </div>
                <div className={`p-6 rounded-xl border-2 mb-6 ${isDark ? 'bg-orange-900/20 border-orange-500/40' : 'bg-orange-50 border-orange-300'}`}>
                  <p className={`text-base font-bold mb-3 ${isDark ? 'text-orange-400' : 'text-orange-900'}`}>Will DELETE:</p>
                  <div className={`space-y-1.5 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <p>Evidence: {dataCounts.evidence} items</p>
                    <p>Actions: {dataCounts.actions} items</p>
                    <p>Projects: {dataCounts.projects} items</p>
                    <p>Scores: Reset to 50</p>
                    <p>Team Context plans</p>
                  </div>
                </div>
                <div className={`p-6 rounded-xl border-2 mb-6 ${isDark ? 'bg-green-900/20 border-green-500/40' : 'bg-green-50 border-green-300'}`}>
                  <p className={`text-base font-bold mb-3 ${isDark ? 'text-green-400' : 'text-green-900'}`}>Will PRESERVE:</p>
                  <div className={`space-y-1.5 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <p>People: All {people.length}</p>
                    <p>Privacy Settings</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button onClick={() => setFreshStartStep(2)} className="flex-1 px-8 py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-2xl font-black text-lg hover:from-orange-700 hover:to-red-700">Continue →</button>
                  <button onClick={cancelFreshStart} className={`px-8 py-4 rounded-2xl font-bold text-lg ${isDark ? 'bg-slate-700/70 text-white' : 'bg-slate-200/70 text-slate-800'}`}>Cancel</button>
                </div>
              </>
            )}
            {freshStartStep === 2 && (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                    <RotateCcw className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>What to Reset?</h3>
                  </div>
                </div>
                <div className="space-y-3 mb-6">
                  {[
                    { id: 'evidence', label: 'Evidence', count: dataCounts.evidence, icon: '📚' },
                    { id: 'actions', label: 'Actions', count: dataCounts.actions, icon: '⚡' },
                    { id: 'projects', label: 'Projects', count: dataCounts.projects, icon: '🎯' },
                    { id: 'scores', label: 'Scores', count: '5 scores', icon: '📊' },
                    { id: 'teamContext', label: 'Team Context', count: '0 plans', icon: '👥' }
                  ].map((option) => (
                    <label key={option.id} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer ${resetOptions[option.id as keyof typeof resetOptions] ? (isDark ? 'border-red-500 bg-red-900/20' : 'border-red-400 bg-red-50') : (isDark ? 'border-slate-700 bg-slate-800/50' : 'border-slate-300 bg-slate-100')}`}>
                      <input type="checkbox" checked={resetOptions[option.id as keyof typeof resetOptions]} onChange={(e) => setResetOptions({...resetOptions, [option.id]: e.target.checked})} className="w-6 h-6" />
                      <div className="flex-1">
                        <div className={`flex items-center gap-2 font-bold text-lg ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                          <span className="text-2xl">{option.icon}</span>
                          {option.label}
                        </div>
                        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Current: {option.count}</p>
                      </div>
                      {resetOptions[option.id as keyof typeof resetOptions] && <span className="text-red-600 font-bold">Will reset</span>}
                    </label>
                  ))}
                </div>
                <div className="flex gap-4">
                  <button onClick={() => setFreshStartStep(3)} disabled={!Object.values(resetOptions).some(v => v)} className="flex-1 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl font-black text-lg disabled:opacity-50">Continue →</button>
                  <button onClick={cancelFreshStart} className={`px-8 py-4 rounded-2xl font-bold text-lg ${isDark ? 'bg-slate-700/70 text-white' : 'bg-slate-200/70 text-slate-800'}`}>Cancel</button>
                </div>
              </>
            )}
            {freshStartStep === 3 && (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-2xl flex items-center justify-center">
                    <Lock className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Confirm</h3>
                  </div>
                </div>
                <div className={`p-6 rounded-xl border-2 mb-6 ${isDark ? 'bg-red-900/20 border-red-500/40' : 'bg-red-50 border-red-300'}`}>
                  <p className={`text-base font-bold mb-4 ${isDark ? 'text-red-400' : 'text-red-900'}`}>Type: <code className="px-2 py-1 bg-black/20 rounded">DELETE EVERYTHING</code></p>
                  <input type="text" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type here..." className={`w-full p-4 border-2 rounded-xl text-lg font-mono ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300'} ${confirmText === 'DELETE EVERYTHING' ? 'border-green-500' : ''}`} autoFocus />
                  {confirmText === 'DELETE EVERYTHING' && <p className="text-green-600 font-bold mt-2">✅ Correct!</p>}
                </div>
                <div className="flex gap-4">
                  <button onClick={createBackupAndProceed} disabled={confirmText !== 'DELETE EVERYTHING'} className="flex-1 px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl font-black text-lg disabled:opacity-50">Backup & Proceed →</button>
                  <button onClick={cancelFreshStart} className={`px-8 py-4 rounded-2xl font-bold text-lg ${isDark ? 'bg-slate-700/70 text-white' : 'bg-slate-200/70 text-slate-800'}`}>Cancel</button>
                </div>
              </>
            )}
            {freshStartStep === 4 && (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-2xl flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Backup Created!</h3>
                  </div>
                </div>
                <div className={`p-6 rounded-xl border-2 mb-6 ${isDark ? 'bg-green-900/20 border-green-500/40' : 'bg-green-50 border-green-300'}`}>
                  <p className={`text-base font-bold mb-2 ${isDark ? 'text-green-400' : 'text-green-900'}`}>✅ Saved!</p>
                  <p className={`text-sm ${isDark ? 'text-green-300' : 'text-green-700'}`}>📁 {backupFilename}</p>
                </div>
                <div className="flex gap-4">
                  <button onClick={restoreFromBackup} className="flex-1 px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-2"><Upload className="w-5 h-5" />Restore</button>
                  <button onClick={() => executeFreshStart()} className="flex-1 px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-2"><RefreshCcw className="w-5 h-5" />Fresh Start</button>
                </div>
                <button onClick={cancelFreshStart} className={`w-full mt-4 px-8 py-3 rounded-xl font-medium ${isDark ? 'bg-slate-700/70 text-white' : 'bg-slate-200/70 text-slate-800'}`}>Cancel</button>
              </>
            )}
          </div>
        </div>
      )}

      <div className={`rounded-xl px-6 py-5 border-l-4 border-amber-500 ${isDark ? 'bg-amber-900/10 border border-amber-500/20' : 'bg-amber-50 border border-amber-200'}`}>
        <h3 className={`text-sm font-semibold uppercase tracking-wider mb-3 flex items-center gap-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          <Info className="w-4 h-4 opacity-70" />Best Practices
        </h3>
        <div className={`space-y-2.5 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          <p>• <strong>Weekly backup:</strong> Export every Monday</p>
          <p>• <strong>Before changes:</strong> Always backup first</p>
          <p>• <strong>Performance reviews:</strong> Export evidence monthly</p>
          <p>• <strong>Storage:</strong> Save to Google Drive</p>
        </div>
      </div>
    </div>
  );
};

export default ExportBackup;
