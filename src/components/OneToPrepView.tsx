// src/components/OneToPrepView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { oneNoteDocumentService } from '../services/oneNoteDocumentService';
import { Evidence, ActionItem, Person } from '../types';
import UnifiedCard from './ui/UnifiedCard';
import Button from './ui/Button';
import { RefreshCw, Calendar, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';

interface OneToPrepViewProps {
  people: Person[];
  onUpdate?: () => void;
}

interface PrepData {
  lastMeetingDate: string | null;
  openActions: ActionItem[];
  evidenceSinceLastMeeting: Evidence[];
  talkingPoints: string[];
}

const DEFAULT_PERSON_NAME = 'Brendan McKitrick';

const OneToPrepView: React.FC<OneToPrepViewProps> = ({ people, onUpdate }) => {
  const { isDark } = useTheme();
  const [selectedPersonId, setSelectedPersonId] = useState<string>('');
  const [prepData, setPrepData] = useState<PrepData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const defaultPerson = people.find(p => p.name === DEFAULT_PERSON_NAME) || people[0];

  useEffect(() => {
    if (people.length > 0 && !selectedPersonId) {
      const def = people.find(p => p.name === DEFAULT_PERSON_NAME) || people[0];
      if (def) setSelectedPersonId(def.id);
    }
  }, [people, selectedPersonId]);

  const selectedPerson = people.find(p => p.id === selectedPersonId) || null;

  const load = useCallback(async () => {
    if (!selectedPerson) return;
    setIsLoading(true);
    try {
      const [allEvidence, allActions] = await Promise.all([
        dataManager.getAllEvidence(),
        dataManager.getAllActions(),
      ]);

      let lastMeetingDate: string | null = null;
      try {
        const history = await oneNoteDocumentService.getHistory(selectedPerson.name);
        if (history.length > 0) {
          lastMeetingDate = history[0].meetingDate;
        }
      } catch (err) {
        console.error('OneToPrepView: oneNoteDocumentService error:', err);
      }

      const openActions = allActions.filter(a =>
        a.person === selectedPerson.name && !a.completed
      );

      const personEvidence = allEvidence.filter(
        e => e.subject === selectedPerson.name ||
          e.person === selectedPerson.name ||
          e.observer === selectedPerson.name
      );

      let evidenceSinceLastMeeting: Evidence[] = [];
      if (lastMeetingDate) {
        const since = new Date(lastMeetingDate);
        evidenceSinceLastMeeting = personEvidence.filter(e => new Date(e.date) > since);
      } else {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        evidenceSinceLastMeeting = personEvidence.filter(e => new Date(e.date) >= thirtyDaysAgo);
      }

      const talkingPoints = generateTalkingPoints(openActions, personEvidence, selectedPerson.name);

      setPrepData({ lastMeetingDate, openActions, evidenceSinceLastMeeting, talkingPoints });
    } catch (err) {
      console.error('OneToPrepView load error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPerson]);

  useEffect(() => {
    if (selectedPerson) load();
  }, [load, selectedPerson]);

  if (!people.length) {
    return (
      <UnifiedCard variant="elevated">
        <p className={`text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          No people found.
        </p>
      </UnifiedCard>
    );
  }

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-blue-600/30 to-cyan-600/15 border-blue-500/40' : 'from-blue-100 to-cyan-50 border-blue-300'}`}>
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 flex-shrink-0 text-blue-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>1:1 Prep</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Quick preparation view for your next 1:1</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedPersonId}
              onChange={e => setSelectedPersonId(e.target.value)}
              className={`px-3 py-1.5 rounded-lg text-xs border focus:outline-none transition-colors ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
            >
              <optgroup label="Team">
                {people.filter(p => p.category === 'team').map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
              <optgroup label="Leadership">
                {people.filter(p => p.category === 'leadership').map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
              <optgroup label="Peers">
                {people.filter(p => p.category === 'peers' || p.category === 'stakeholders').map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
            </select>
            <button onClick={load} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-40 gap-2">
          <RefreshCw className={`w-6 h-6 animate-spin ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
          <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Loading prep data for {selectedPerson?.name ?? '...'}
          </p>
        </div>
      ) : prepData && selectedPerson ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Last Meeting */}
          <UnifiedCard variant="elevated">
            <h3 className={`font-bold mb-3 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              <Calendar className="w-4 h-4 text-blue-500" />
              Last Meeting
            </h3>
            {prepData.lastMeetingDate ? (
              <div>
                <p className={`text-lg font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {new Date(prepData.lastMeetingDate).toLocaleDateString('en-US', {
                    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                  })}
                </p>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {Math.floor((new Date().getTime() - new Date(prepData.lastMeetingDate).getTime()) / (1000 * 60 * 60 * 24))} days ago
                </p>
              </div>
            ) : (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                No OneNote documents found for {selectedPerson.name}.
              </p>
            )}
          </UnifiedCard>

          {/* Open Actions */}
          <UnifiedCard variant="elevated">
            <h3 className={`font-bold mb-3 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              <AlertCircle className="w-4 h-4 text-orange-500" />
              Open Actions ({prepData.openActions.length})
            </h3>
            {prepData.openActions.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-green-400" /> No open actions.</span>
              </p>
            ) : (
              <div className="space-y-2">
                {prepData.openActions.map(a => (
                  <div
                    key={a.id}
                    className={`p-2.5 rounded-xl text-sm ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f8f9fc]'}`}
                  >
                    <span className={`text-xs font-bold mr-2 px-1.5 py-0.5 rounded uppercase ${a.priority === 'critical' ? 'bg-red-500/20 text-red-400' : a.priority === 'important' ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-500/20 text-slate-400'}`}>
                      {a.priority}
                    </span>
                    <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{a.item}</span>
                    {a.dueDate && (
                      <span className={`ml-2 text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                        Due: {new Date(a.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </UnifiedCard>

          {/* Evidence since last meeting */}
          <UnifiedCard variant="elevated">
            <h3 className={`font-bold mb-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Evidence Since Last Meeting ({prepData.evidenceSinceLastMeeting.length})
            </h3>
            {prepData.evidenceSinceLastMeeting.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                No new evidence since last meeting.
              </p>
            ) : (
              <div className="space-y-2">
                {prepData.evidenceSinceLastMeeting
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 8)
                  .map(e => (
                    <div
                      key={e.id}
                      className={`p-2.5 rounded-xl text-sm flex items-start gap-2 ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f8f9fc]'}`}
                    >
                      <span className={`text-xs px-1.5 py-0.5 rounded font-semibold flex-shrink-0 mt-0.5 ${isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-700'}`}>
                        {({'technical': 'Tech', 'coaching': 'Coach', 'strategic': 'Strat', 'delivery': 'Deliver', 'leadership': 'Lead'} as Record<string, string>)[e.category] ?? e.category}
                      </span>
                      <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{e.title}</span>
                    </div>
                  ))}
              </div>
            )}
          </UnifiedCard>

          {/* Suggested talking points */}
          <UnifiedCard variant="elevated">
            <h3 className={`font-bold mb-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Suggested Talking Points
            </h3>
            {prepData.talkingPoints.length === 0 ? (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                No specific talking points generated.
              </p>
            ) : (
              <ol className="space-y-2">
                {prepData.talkingPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="flex-shrink-0 text-xs font-bold font-feature-settings-tabular tabular-nums" style={{ color: isDark ? '#60a5fa' : '#2563eb', minWidth: '1.5rem' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{point}</span>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-4 pt-4 border-t" style={{ borderColor: isDark ? '#334155' : '#e2e8f0' }}>
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/onenote' }))}
              >
                Go to OneNote Generator
              </Button>
            </div>
          </UnifiedCard>
        </div>
      ) : (
        <UnifiedCard variant="elevated">
          <p className={`text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Select a person to generate prep notes.
          </p>
        </UnifiedCard>
      )}
    </div>
  );
};

function generateTalkingPoints(
  openActions: ActionItem[],
  allEvidence: Evidence[],
  personName: string
): string[] {
  const points: string[] = [];

  if (openActions.length > 0) {
    const oldest = [...openActions].sort(
      (a, b) => new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime()
    )[0];
    if (oldest) {
      points.push(`Follow up on: "${oldest.item}" (open since ${new Date(oldest.createdDate).toLocaleDateString()})`);
    }
  }

  const highPriority = allEvidence
    .filter(e => e.priority === 'high')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  if (highPriority) {
    points.push(`Celebrate/discuss recent win: "${highPriority.title}"`);
  }

  const categoryCounts: Record<string, number> = {};
  allEvidence.forEach(e => {
    categoryCounts[e.category] = (categoryCounts[e.category] || 0) + 1;
  });
  const patternCategories = Object.entries(categoryCounts)
    .filter(([, count]) => count >= 2)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 1);
  if (patternCategories.length > 0) {
    const [cat, count] = patternCategories[0];
    points.push(`Pattern: ${count} ${cat} evidence items — discuss progression and next steps`);
  }

  return points.slice(0, 3);
}

export default OneToPrepView;
