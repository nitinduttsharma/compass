// ----------------------------------------------------------------------------
// FILE 2: src/components/ultimate/CommandPalette.tsx
// Keyboard-driven command palette with Quick Evidence Capture
// ----------------------------------------------------------------------------

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, ChevronRight, Check } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { dataManager } from '../../services/dataManager';
import { Person, Evidence } from '../../types';

interface Action {
  id: string;
  label: string;
  shortcut?: string;
  category: string;
  action: () => void;
}

interface CommandPaletteProps {
  actions: Action[];
  onClose: () => void;
  onExecute: (action: Action) => void;
  people?: Person[];
}

type EvidenceCategory = Evidence['category'];

interface QuickCapturePreview {
  personName: string;
  title: string;
  category: EvidenceCategory;
  direction: 'about-me' | 'about-them';
  priority: 'high' | 'medium' | 'low';
}

const CATEGORY_KEYWORDS: Record<EvidenceCategory, string[]> = {
  technical: ['incident', 'on-call', 'oncall', 'technical', 'deploy', 'fix', 'bug', 'code', 'review', 'merge', 'architecture', 'sre', 'infra'],
  coaching: ['coached', 'feedback', 'growth', 'mentored', 'mentoring', 'coaching', '1:1', 'development'],
  strategic: ['decision', 'strategy', 'roadmap', 'planning', 'vision', 'direction', 'align', 'strategic'],
  delivery: ['shipped', 'deployed', 'completed', 'launched', 'delivered', 'finished', 'released', 'milestone'],
  leadership: ['led', 'lead', 'facilitated', 'presented', 'organized', 'drove', 'managed', 'aligned'],
  trust: ['trust', 'relied', 'dependable', 'transparent', 'honest'],
  'platform-depth': ['platform', 'gitlab', 'kubernetes', 'aws', 'terraform', 'go', 'ruby', 'database'],
};

const DIRECT_REPORTS = ['Brendan McKitrick', 'Corey Cross', 'Harpratap Singh', 'Chuck Daminato'];
const QUICK_CAPTURE_PREFIX = 'add evidence:';

function detectCategory(text: string): EvidenceCategory {
  const lower = text.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return cat as EvidenceCategory;
    }
  }
  return 'leadership';
}

function extractPerson(text: string, people: Person[]): { person: Person | null; remainder: string } {
  for (const person of people) {
    const firstName = person.name.split(' ')[0].toLowerCase();
    const fullName = person.name.toLowerCase();
    const lower = text.toLowerCase();
    if (lower.startsWith(firstName + ' ') || lower.startsWith(fullName + ' ')) {
      const match = lower.startsWith(fullName + ' ') ? person.name : person.name.split(' ')[0];
      const remainder = text.slice(match.length).trim();
      return { person, remainder };
    }
  }
  return { person: null, remainder: text };
}

function parseQuickCapture(rawText: string, people: Person[]): QuickCapturePreview {
  const { person, remainder } = extractPerson(rawText.trim(), people);
  const title = remainder || rawText.trim();
  const category = detectCategory(rawText);
  const direction: 'about-me' | 'about-them' = person && DIRECT_REPORTS.includes(person.name) ? 'about-them' : 'about-me';

  return {
    personName: person?.name || '',
    title: title || rawText.trim(),
    category,
    direction,
    priority: 'high',
  };
}

export function CommandPalette({ actions, onClose, onExecute, people = [] }: CommandPaletteProps) {
  const { isDark } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [quickPreview, setQuickPreview] = useState<QuickCapturePreview | null>(null);
  const [captureText, setCaptureText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isQuickCapture = query.toLowerCase().startsWith(QUICK_CAPTURE_PREFIX);

  useEffect(() => {
    if (isQuickCapture) {
      const raw = query.slice(QUICK_CAPTURE_PREFIX.length).trim();
      setCaptureText(raw);
      if (raw.length > 0) {
        setQuickPreview(parseQuickCapture(raw, people));
      } else {
        setQuickPreview(null);
      }
    } else {
      setQuickPreview(null);
    }
  }, [query, people, isQuickCapture]);

  const filteredActions = isQuickCapture
    ? []
    : query
      ? actions.filter(action => action.label.toLowerCase().includes(query.toLowerCase()))
      : actions;

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const saveQuickEvidence = useCallback(async (preview: QuickCapturePreview) => {
    setSaveStatus('saving');
    try {
      await dataManager.addEvidenceAsync({
        title: preview.title,
        description: `Quick capture via ⌘K: ${preview.title}`,
        category: preview.category,
        priority: preview.priority,
        direction: preview.direction,
        subject: preview.direction === 'about-them' ? preview.personName : 'Nitin Dutt Sharma',
        observer: preview.direction === 'about-them' ? 'Nitin Dutt Sharma' : preview.personName,
        person: preview.personName || undefined,
        date: new Date().toISOString().split('T')[0],
        impact: '',
        source: 'manual',
        tags: [],
        verified: true,
        promotionRelevance: preview.priority === 'high' ? 80 : 60,
      });
      setSaveStatus('saved');
      window.dispatchEvent(new CustomEvent('evidence-saved'));
      window.dispatchEvent(new CustomEvent('data-updated'));
      setTimeout(() => onClose(), 800);
    } catch (err) {
      console.error('Quick evidence save failed:', err);
      setSaveStatus('idle');
    }
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isQuickCapture) setSelectedIndex(i => Math.min(i + 1, filteredActions.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isQuickCapture) setSelectedIndex(i => Math.max(i - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (isQuickCapture && quickPreview && saveStatus === 'idle') {
            saveQuickEvidence(quickPreview);
          } else if (!isQuickCapture && filteredActions[selectedIndex]) {
            onExecute(filteredActions[selectedIndex]);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, filteredActions, onClose, onExecute, isQuickCapture, quickPreview, saveStatus, saveQuickEvidence]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[9999] flex items-start justify-center pt-32 animate-fade-in"
      onClick={onClose}
      style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-scale-in ${
          isDark ? 'bg-slate-900 border border-slate-700' : 'bg-white border border-slate-200'
        }`}
      >
        {/* Search input */}
        <div className={`flex items-center gap-3 px-4 py-4 border-b ${
          isDark ? 'border-slate-700' : 'border-slate-200'
        }`}>
          <Search className={`w-5 h-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search actions or type "add evidence: Brendan led incident call"'
            className={`flex-1 bg-transparent outline-none text-lg ${
              isDark ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'
            }`}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className={`p-1 rounded ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
            >
              <X className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
            </button>
          )}
        </div>

        {/* Quick Capture Mode */}
        {isQuickCapture && (
          <div className="p-4 space-y-3">
            {saveStatus === 'saved' ? (
              <div className={`flex items-center gap-2 p-3 rounded-lg ${isDark ? 'bg-green-500/20 text-green-300' : 'bg-green-50 text-green-700'}`}>
                <Check className="w-5 h-5" />
                <span className="font-semibold">✅ Saved!</span>
              </div>
            ) : captureText.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Type your evidence after "add evidence:" e.g. "Brendan led incident call autonomously"
              </p>
            ) : quickPreview ? (
              <>
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Quick Capture Preview
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold w-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Title</span>
                      <span className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {quickPreview.title || '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold w-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Person</span>
                      <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {quickPreview.personName || '(none detected)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold w-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Category</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-700'}`}>
                        {quickPreview.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold w-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Direction</span>
                      <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{quickPreview.direction}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold w-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Priority</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold bg-red-500/20 text-red-400`}>
                        {quickPreview.priority}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => saveQuickEvidence(quickPreview)}
                    disabled={saveStatus === 'saving'}
                    className="flex-1 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saveStatus === 'saving' ? (
                      'Saving...'
                    ) : (
                      <>Save Evidence ↩</>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }));
                      onClose();
                    }}
                    className={`px-4 py-2.5 rounded-lg font-semibold text-sm transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
                  >
                    Open Full Form
                  </button>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* Normal Results */}
        {!isQuickCapture && (
          <div className="max-h-96 overflow-y-auto">
            {filteredActions.length === 0 ? (
              <div className={`p-8 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {query ? 'No actions found' : 'Start typing to search...'}
              </div>
            ) : (
              <div className="py-2">
                {filteredActions.map((action, index) => (
                  <button
                    key={action.id}
                    onClick={() => onExecute(action)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center gap-3 px-4 py-3 transition-colors ${
                      index === selectedIndex
                        ? isDark
                          ? 'bg-blue-500/10'
                          : 'bg-blue-50'
                        : isDark
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex-1 text-left">
                      <div className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {action.label}
                      </div>
                      <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                        {action.category}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {action.shortcut && (
                        <kbd className={`px-2 py-1 text-xs rounded font-mono ${
                          isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {action.shortcut}
                        </kbd>
                      )}
                      <ChevronRight className={`w-4 h-4 ${
                        index === selectedIndex
                          ? isDark ? 'text-slate-400' : 'text-slate-600'
                          : 'text-transparent'
                      }`} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer hints */}
        <div className={`px-4 py-3 border-t text-xs flex items-center gap-4 ${
          isDark ? 'border-slate-700 text-slate-500' : 'border-slate-200 text-slate-400'
        }`}>
          {isQuickCapture ? (
            <span className="flex items-center gap-1">
              <kbd className={`px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>↵</kbd>
              Save Evidence
            </span>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <kbd className={`px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className={`px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>↵</kbd>
                Select
              </span>
            </>
          )}
          <span className="flex items-center gap-1">
            <kbd className={`px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>ESC</kbd>
            Close
          </span>
          {!isQuickCapture && (
            <span className={`ml-auto ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
              Tip: type "add evidence:" to quick-capture
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
