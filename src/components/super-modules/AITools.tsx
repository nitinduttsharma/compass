// src/components/super-modules/AITools.tsx
// v2.3.0 - WITH PROMOTION GAP VIEW + 1:1 PREP

import { useState, useEffect } from 'react';
import { Award, MessageSquare, Brain, FileText, Rocket, Sparkles, Library, BookOpen, Calendar, BarChart3, NotepadText, ClipboardList, Construction } from 'lucide-react';
import { Person, PersonColor } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { getSubTabOrder, onLayoutChange } from '../../services/layoutPreferences';
import { categoryColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import Breadcrumb from '../Breadcrumb';
import EvidenceIntelligenceHub from '../EvidenceIntelligenceHub';
import AppraisalGenerator from '../AppraisalGenerator';
import SmartAgenda from '../SmartAgenda';
import OneNote from '../OneNote';
import Communication from '../Communication';
import PromotionGapView from '../PromotionGapView';
import OneToPrepView from '../OneToPrepView';
import QuarterlyReview from '../QuarterlyReview';

// 🎯 EXPLICIT STATIC IMPORTS (not lazy)
import AIPromptLibrary from '../AIPromptLibrary';
import OneNoteViewer from '../OneNoteViewer';
import PlatformKnowledge from '../PlatformKnowledge';

// Force bundler to include these components
const FORCE_INCLUDE = [AIPromptLibrary, OneNoteViewer, PlatformKnowledge];

interface AIToolsProps {
  people: Person[];
  peopleVersion: number;
  onUpdate?: () => void;
  getPersonColor: (person: Person | undefined) => PersonColor;
}

const ALL_SUB_TABS = [
  { id: 'evidence', label: 'Evidence Portfolio', icon: ClipboardList, group: 'career' },
  { id: 'appraisal', label: 'Appraisal Generator', icon: Award, group: 'career' },
  { id: 'promotion', label: 'Promotion Builder', icon: Rocket, group: 'career' },
  { id: 'quarterly', label: 'Quarterly Review', icon: BarChart3, group: 'career' },
  { id: 'agenda', label: 'Smart Agenda', icon: Brain, group: 'meeting' },
  { id: 'onenote', label: 'OneNote Generator', icon: NotepadText, group: 'meeting' },
  { id: 'onenote-viewer', label: 'OneNote Library', icon: BookOpen, group: 'meeting' },
  { id: 'communication', label: 'Communication Assistant', icon: MessageSquare, group: 'meeting' },
  { id: 'prep', label: '1:1 Prep', icon: Calendar, group: 'meeting' },
  { id: 'prompt-library', label: 'AI Prompt Library', icon: Library, group: 'intelligence' },
  { id: 'platform-knowledge', label: 'Platform Knowledge', icon: FileText, group: 'intelligence' },
  { id: 'future', label: 'Coming Soon', icon: Construction, group: 'intelligence' }
];

const AITools = ({ people, peopleVersion, onUpdate, getPersonColor }: AIToolsProps) => {
  const { isDark, colorScheme, isVibrantMode } = useTheme();
  const [subTabOrder, setSubTabOrder] = useState<string[]>([]);
  const [activeGroup, setActiveGroup] = useState<'career' | 'meeting' | 'intelligence'>('career');
  const [activeSubTab, setActiveSubTab] = useState<string>('evidence');

  useEffect(() => {
    return () => {};
  }, []);

  useEffect(() => {
    const order = ALL_SUB_TABS.map(t => t.id);
    setSubTabOrder(order);
    setActiveSubTab('evidence');
    setActiveGroup('career');

    const unsubscribe = onLayoutChange(() => {});
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleSubRoute = (event: Event) => {
      const customEvent = event as CustomEvent;
      const path = customEvent.detail as string;

      if (path.includes('evidence-portfolio')) {
        setActiveSubTab('evidence');
        setActiveGroup('career');
      } else if (path.includes('smart-agenda')) {
        setActiveSubTab('agenda');
        setActiveGroup('meeting');
      } else if (path.includes('platform-knowledge')) {
        setActiveSubTab('platform-knowledge');
        setActiveGroup('intelligence');
      } else if (path.includes('intelligence-extractor') || path.includes('prompt-library')) {
        setActiveSubTab('prompt-library');
        setActiveGroup('intelligence');
      } else if (path.includes('onenote-viewer')) {
        setActiveSubTab('onenote-viewer');
        setActiveGroup('meeting');
      } else if (path.includes('onenote')) {
        setActiveSubTab('onenote');
        setActiveGroup('meeting');
      } else if (path.includes('appraisal')) {
        setActiveSubTab('appraisal');
        setActiveGroup('career');
      } else if (path.includes('communication')) {
        setActiveSubTab('communication');
        setActiveGroup('meeting');
      } else if (path.includes('prep')) {
        setActiveSubTab('prep');
        setActiveGroup('meeting');
      } else if (path.includes('quarterly')) {
        setActiveSubTab('quarterly');
        setActiveGroup('career');
      }
    };

    window.addEventListener('sub-route', handleSubRoute);
    return () => window.removeEventListener('sub-route', handleSubRoute);
  }, []);

  const careerTabs = ALL_SUB_TABS.filter(t => t.group === 'career');
  const meetingTabs = ALL_SUB_TABS.filter(t => t.group === 'meeting');
  const intelligenceTabs = ALL_SUB_TABS.filter(t => t.group === 'intelligence');

  const getBreadcrumbItems = () => {
    const items = [{ label: 'AI Tools' }];

    if (activeGroup === 'career') {
      items.push({ label: 'Career & Performance' });
    } else if (activeGroup === 'meeting') {
      items.push({ label: 'Meeting & Communication' });
    } else if (activeGroup === 'intelligence') {
      items.push({ label: 'Intelligence' });
    }

    const activeTab = ALL_SUB_TABS.find(t => t.id === activeSubTab);
    if (activeTab) {
      items.push({ label: activeTab.label });
    }

    return items;
  };

  // Vibrant color helpers
  const getGroupColor = (group: string): string => {
    const map: Record<string, string> = {
      career: categoryColors.leadership,
      meeting: categoryColors.technical,
      intelligence: categoryColors.strategic
    };
    return getVibrantColor(map[group] || categoryColors.technical, isVibrantMode);
  };

  return (
    <div className="h-full flex flex-col px-6 py-4 gap-4">
      <Breadcrumb items={getBreadcrumbItems()} />

      {/* Group Navigation — iOS-style segmented control */}
      <div className={`inline-flex rounded-xl p-1 ${isDark ? 'bg-[#1a1f2e] border border-[#2e3548]' : 'bg-[#f1f4f9] border border-[#e2e8f0]'}`}>
        {[
          { id: 'career', label: 'Career & Performance', icon: Award },
          { id: 'meeting', label: 'Meeting & Communication', icon: MessageSquare },
          { id: 'intelligence', label: 'Intelligence', icon: Brain },
        ].map((group) => {
          const Icon = group.icon;
          const isActive = activeGroup === group.id;
          return (
            <button
              key={group.id}
              onClick={() => {
                setActiveGroup(group.id as 'career' | 'meeting' | 'intelligence');
                const groupTabs =
                  group.id === 'career'
                    ? careerTabs
                    : group.id === 'meeting'
                    ? meetingTabs
                    : intelligenceTabs;
                if (groupTabs.length > 0 && groupTabs[0]) setActiveSubTab(groupTabs[0].id);
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? isDark
                    ? 'bg-[#242938] text-slate-100 shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              style={isActive ? { color: colorScheme.accentHex } : undefined}
            >
              <Icon className="w-3.5 h-3.5" />
              {group.label}
            </button>
          );
        })}
      </div>

      {/* Sub-Tab Navigation — underline style */}
      <div className={`border-b ${isDark ? 'border-[#2e3548]' : 'border-[#e2e8f0]'}`}>
        <div className="flex gap-1 flex-wrap">
          {(activeGroup === 'career' ? careerTabs : activeGroup === 'meeting' ? meetingTabs : intelligenceTabs).map((tab) => {
            if (!tab) return null;
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors duration-150 ${
                  isActive
                    ? isDark ? 'text-slate-100' : 'text-slate-900'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
                }`}
                style={
                  isActive
                    ? { borderBottomColor: colorScheme.accentHex, color: colorScheme.accentHex }
                    : { borderBottomColor: 'transparent' }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      <div key={`${activeGroup}-${activeSubTab}`} className="flex-1 overflow-y-auto animate-fade-in">
        {activeGroup === 'career' && (
          <>
            {activeSubTab === 'evidence' && <EvidenceIntelligenceHub key={`evidence-${peopleVersion}`} people={people} onUpdate={onUpdate} />}
            {activeSubTab === 'appraisal' && <AppraisalGenerator key={`appraisal-${peopleVersion}`} people={people} />}
            {activeSubTab === 'promotion' && (
              <PromotionGapView key={`promotion-${peopleVersion}`} people={people} />
            )}
            {activeSubTab === 'quarterly' && <QuarterlyReview key={`quarterly-${peopleVersion}`} people={people} />}
          </>
        )}
        {activeGroup === 'meeting' && (
          <>
            {activeSubTab === 'agenda' && <SmartAgenda key={`agenda-${peopleVersion}`} people={people} />}
            {activeSubTab === 'onenote' && <OneNote key={`onenote-${peopleVersion}`} people={people} onUpdate={onUpdate} />}
            {activeSubTab === 'onenote-viewer' && (
              <OneNoteViewer
                key={`onenote-viewer-${peopleVersion}`}
                people={people}
                onRegenerate={(personName) => {
                  setActiveSubTab('onenote');
                }}
              />
            )}
            {activeSubTab === 'communication' && <Communication key={`communication-${peopleVersion}`} people={people} onUpdate={onUpdate} />}
            {activeSubTab === 'prep' && <OneToPrepView key={`prep-${peopleVersion}`} people={people} onUpdate={onUpdate} />}

            {/* Hidden preload to ensure bundling */}
            <div style={{ display: 'none' }}>
              <OneNoteViewer people={[]} />
            </div>
          </>
        )}
        {activeGroup === 'intelligence' && (
          <>
            {activeSubTab === 'prompt-library' && (
              <AIPromptLibrary key={`prompt-library-${peopleVersion}`} people={people} />
            )}
            {activeSubTab === 'platform-knowledge' && (
              <PlatformKnowledge key="platform-knowledge" />
            )}

            {/* Hidden preload to ensure bundling */}
            <div style={{ display: 'none' }}>
              <AIPromptLibrary people={[]} />
              <PlatformKnowledge />
            </div>
            {activeSubTab === 'future' && (
              <div className="flex flex-col gap-4">
                <div className={`rounded-xl border p-6 ${isDark ? 'bg-[#1a1f2e] border-[#2e3548]' : 'bg-white border-[#e2e8f0]'}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ background: `${getVibrantColor(categoryColors.strategic, isVibrantMode)}20` }}>
                      <Construction className="w-5 h-5" style={{ color: getVibrantColor(categoryColors.strategic, isVibrantMode) }} />
                    </div>
                    <div>
                      <h3 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Coming Soon</h3>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tools in planning and development</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { icon: Sparkles, title: 'AI Meeting Summariser', desc: 'Auto-summarise meeting transcripts into action items and evidence', status: 'Planned' },
                      { icon: Brain, title: 'Pattern Detector', desc: 'Surface recurring themes across your OneNote history and evidence log', status: 'Planned' },
                      { icon: MessageSquare, title: 'Slack Intelligence', desc: 'Extract evidence and coaching moments from Slack threads', status: 'Exploring' },
                      { icon: BarChart3, title: 'Career Trajectory Chart', desc: 'Visual timeline of your growth from Manager → Senior Manager', status: 'Exploring' },
                    ].map(({ icon: Icon, title, desc, status }) => (
                      <div key={title} className={`p-4 rounded-xl border ${isDark ? 'bg-[#242938] border-[#3a4156]' : 'bg-[#f8f9fc] border-[#e8ecf4]'}`}>
                        <div className="flex items-start gap-3">
                          <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{title}</p>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                status === 'Planned'
                                  ? isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-700'
                                  : isDark ? 'bg-slate-600/50 text-slate-400' : 'bg-slate-200 text-slate-500'
                              }`}>{status}</span>
                            </div>
                            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{desc}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AITools;