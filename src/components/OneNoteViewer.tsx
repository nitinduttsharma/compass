// src/components/OneNoteViewer.tsx - v2.0.7
// View persisted OneNote documents

import { useState, useEffect } from 'react';
import { Copy, Eye, FileText, RotateCcw, History, Check } from 'lucide-react';
import { OneNoteDocument } from '../types';
import { oneNoteDocumentService } from '../services/oneNoteDocumentService';
import { useTheme } from '../context/ThemeContext';
import { categoryColors, backgroundColors, getContrastText } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';

interface OneNoteViewerProps {
  people: Array<{ name: string; role: string; category: string }>;
  onRegenerate?: (person: string) => void;
}

const OneNoteViewer = ({ people, onRegenerate }: OneNoteViewerProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const [selectedPerson, setSelectedPerson] = useState('');
  const [currentNote, setCurrentNote] = useState<OneNoteDocument | undefined>();
  const [viewMode, setViewMode] = useState<'rendered' | 'markdown'>('rendered');
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<OneNoteDocument[]>([]);

  // Vibrant colors
  const headerColor = getVibrantColor(categoryColors.leadership, isVibrantMode);
  const headerBg = `${headerColor}${Math.round(getVibrantOpacity(isVibrantMode, isDark ? 0.15 : 0.1) * 255).toString(16).padStart(2, '0')}`;

  useEffect(() => {
    const loadData = async () => {
      if (selectedPerson) {
        const note = await oneNoteDocumentService.getCurrent(selectedPerson);
        console.log('🔍 DEBUG OneNote for', selectedPerson, {
          found: !!note,
          markdownLength: note?.markdownContent?.length || 0,
          htmlLength: note?.htmlContent?.length || 0,
          markdownPreview: note?.markdownContent?.substring(0, 100),
          htmlPreview: note?.htmlContent?.substring(0, 100)
        });
        setCurrentNote(note);
        console.log('✅ State updated with note:', !!note);
        const hist = await oneNoteDocumentService.getHistory(selectedPerson);
        setHistory(hist);
      }
    };
    loadData();
  }, [selectedPerson]);

  const handleCopy = async () => {
    if (!currentNote) return;
    const formatted = oneNoteDocumentService.formatForMobile(currentNote.markdownContent);
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [allCurrentNotes, setAllCurrentNotes] = useState<OneNoteDocument[]>([]);
  
  useEffect(() => {
    const loadAllCurrent = async () => {
      const notes = await oneNoteDocumentService.getAllCurrent();
      setAllCurrentNotes(notes);
    };
    loadAllCurrent();
  }, []);

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-blue-600/30 to-indigo-600/15 border-blue-500/40' : 'from-blue-100 to-indigo-50 border-blue-300'}`}>
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 flex-shrink-0 text-blue-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>OneNote Library</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>View and manage saved meeting notes</p>
            </div>
          </div>
          {currentNote && (
            <div className="flex gap-1.5">
              <button onClick={() => setViewMode(viewMode === 'rendered' ? 'markdown' : 'rendered')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>
                {viewMode === 'rendered' ? <FileText className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {viewMode === 'rendered' ? 'Markdown' : 'Rendered'}
              </button>
              <button onClick={handleCopy} className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                {copied ? <><Check className="w-3 h-3" />Copied!</> : <><Copy className="w-3 h-3" />Copy</>}
              </button>
              {onRegenerate && (
                <button onClick={() => onRegenerate(selectedPerson)} className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Regen
                </button>
              )}
              <button onClick={() => setShowHistory(!showHistory)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>
                <History className="w-3 h-3" /> History ({history.length})
              </button>
            </div>
          )}
        </div>
        {/* Person Selector */}
        <div className="px-4 py-3 flex items-center gap-3">
          <select value={selectedPerson} onChange={(e) => setSelectedPerson(e.target.value)}
            className={`flex-1 px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
            <option value="">-- Select Person --</option>
            {people.map(p => <option key={p.name} value={p.name}>{p.name} ({p.role})</option>)}
          </select>
          {currentNote && (
            <div className={`text-xs px-3 py-2 rounded-lg ${isDark ? 'bg-slate-700/50' : 'bg-slate-100'}`}>
              <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Meeting #{currentNote.meetingNumber}</span>
              <span className={`ml-2 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{new Date(currentNote.generatedAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      {selectedPerson && currentNote ? (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          {/* Inline stats bar */}
          <div className={`flex divide-x border-b ${isDark ? 'divide-slate-700/50 border-slate-700/50' : 'divide-slate-200 border-slate-200'}`}>
            {[
              { label: 'Evidence', value: currentNote.evidenceCreated, color: getVibrantColor(categoryColors.technical, isVibrantMode) },
              { label: 'Actions', value: currentNote.actionsCreated, color: getVibrantColor(categoryColors.delivery, isVibrantMode) },
              { label: 'Scores', value: currentNote.scoresUpdated.length, color: getVibrantColor(categoryColors.strategic, isVibrantMode) },
              { label: 'Model', value: currentNote.aiModel, color: isDark ? '#94a3b8' : '#64748b', isText: true },
            ].map(stat => (
              <div key={stat.label} className="flex-1 px-3 py-2 text-center">
                <div className={`${stat.isText ? 'text-xs' : 'text-base'} font-bold`} style={{ color: stat.color }}>{stat.value}</div>
                <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Content Display */}
          <div className={`border-0 p-4`}
            style={{
              backgroundColor: isDark ? backgroundColors.dark.surface : backgroundColors.light.surface,
              borderColor: isDark ? '#475569' : '#cbd5e1'
            }}
          >
            {viewMode === 'rendered' ? (
              <>
                {isDark && (
                  <style>{`
                    .onenote-content * {
                      color: ${getContrastText(backgroundColors.dark.surface, true)} !important;
                    }
                    .onenote-content h1,
                    .onenote-content h2,
                    .onenote-content h3 {
                      color: #ffffff !important;
                      font-weight: 600 !important;
                    }
                    .onenote-content strong {
                      color: #ffffff !important;
                      font-weight: 700 !important;
                    }
                    .onenote-content a {
                      color: ${getVibrantColor(categoryColors.technical, isVibrantMode)} !important;
                    }
                  `}</style>
                )}
                <div 
                  className="onenote-content prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: currentNote.htmlContent }}
                />
              </>
            ) : (
              <pre 
                className="text-sm whitespace-pre-wrap font-mono"
                style={{ 
                  fontSize: '14px', 
                  lineHeight: '1.6',
                  color: getContrastText(isDark ? backgroundColors.dark.surface : backgroundColors.light.surface, isDark)
                }}
              >
                {currentNote.markdownContent}
              </pre>
            )}
          </div>
        </div>
      ) : selectedPerson && !currentNote ? (
        <div className={`rounded-xl border flex flex-col items-center justify-center py-12 gap-2 ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
          <FileText className="w-8 h-8 opacity-40" />
          <p className="text-sm font-medium">No OneNote generated yet for {selectedPerson}</p>
          {onRegenerate && (
            <button onClick={() => onRegenerate(selectedPerson)} className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold">
              Generate First Meeting Note
            </button>
          )}
        </div>
      ) : (
        <div className={`rounded-xl border flex flex-col items-center justify-center py-12 gap-2 ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
          <FileText className="w-8 h-8 opacity-40" />
          <p className="text-sm font-medium">Select a person to view their meeting notes</p>
          <p className="text-xs">{allCurrentNotes.length} people have notes saved</p>
        </div>
      )}

      {/* History */}
      {showHistory && history.length > 0 && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-3 border-b ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
            <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Meeting History: {selectedPerson}</p>
          </div>
          <div className="p-3 space-y-2">
            {history.map(doc => (
              <div key={doc.id} onClick={() => setCurrentNote(doc)}
                className={`px-3 py-2.5 rounded-lg border cursor-pointer transition-all ${doc.isCurrent ? 'bg-blue-500/20 border-blue-500/30' : isDark ? 'bg-slate-700/30 border-slate-600 hover:bg-slate-700/50' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className={`text-xs font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{new Date(doc.meetingDate).toLocaleDateString()}</span>
                    {doc.isCurrent && <span className="ml-2 text-xs text-blue-400">Current</span>}
                    <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Meeting #{doc.meetingNumber} • {doc.evidenceCreated} evidence</div>
                  </div>
                  <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{new Date(doc.generatedAt).toLocaleTimeString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OneNoteViewer;
