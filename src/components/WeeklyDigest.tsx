// src/components/WeeklyDigest.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { Evidence, ActionItem, Person } from '../types';
import { categoryColors } from '../constants/colors';
import UnifiedCard from './ui/UnifiedCard';
import Button from './ui/Button';
import { RefreshCw, Clipboard, AlertTriangle, CheckCircle, Users, TrendingUp } from 'lucide-react';

const CATEGORY_BORDER: Record<string, string> = {
  technical:       categoryColors.technical,
  coaching:        categoryColors.coaching,
  strategic:       categoryColors.strategic,
  delivery:        categoryColors.delivery,
  leadership:      categoryColors.leadership,
  trust:           '#f59e0b',
  'platform-depth':'#0ea5e9',
};

interface WeeklyDigestProps {
  people: Person[];
  onUpdate?: () => void;
}

interface CoverageAlert {
  person: Person;
  daysSince: number;
  isParentalLeave: boolean;
}

const DIRECT_REPORTS = ['Brendan McKitrick', 'Corey Cross', 'Harpratap Singh', 'Chuck Daminato'];
const PARENTAL_LEAVE_NAMES = ['Oriol Lluch'];

const categoryLabel: Record<string, string> = {
  technical: 'Technical',
  coaching: 'Coaching',
  strategic: 'Strategic',
  delivery: 'Delivery',
  leadership: 'Leadership',
  trust: 'Trust',
  'platform-depth': 'Platform Depth',
};

const priorityColors = (priority: string, isDark: boolean) => {
  if (priority === 'high') return isDark ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-700';
  if (priority === 'medium') return isDark ? 'bg-yellow-500/20 text-yellow-300' : 'bg-yellow-100 text-yellow-700';
  return isDark ? 'bg-slate-700/40 text-slate-400' : 'bg-slate-100 text-slate-600';
};

const WeeklyDigest: React.FC<WeeklyDigestProps> = ({ people, onUpdate }) => {
  const { isDark } = useTheme();
  const [weekEvidence, setWeekEvidence] = useState<Evidence[]>([]);
  const [completedActions, setCompletedActions] = useState<ActionItem[]>([]);
  const [coverageAlerts, setCoverageAlerts] = useState<CoverageAlert[]>([]);
  const [coachingAboutMeCount, setCoachingAboutMeCount] = useState(0);
  const [coachingAboutThemCount, setCoachingAboutThemCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const now = new Date();
      const sevenDaysAgo = new Date(now);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const fourteenDaysAgo = new Date(now);
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const allEvidence = await dataManager.getAllEvidence();
      const allActions = await dataManager.getAllActions();

      const week = allEvidence.filter(e => new Date(e.date) >= sevenDaysAgo);
      setWeekEvidence(week);

      const completed = allActions.filter(a => {
        if (!a.completed) return false;
        const createdDate = new Date(a.createdDate);
        return createdDate >= sevenDaysAgo;
      });
      setCompletedActions(completed);

      const coachingWeek = week.filter(e => e.category === 'coaching');
      setCoachingAboutThemCount(coachingWeek.filter(e => e.direction === 'about-them').length);
      const aboutMeAll = allEvidence.filter(e => e.category === 'coaching' && e.direction === 'about-me');
      setCoachingAboutMeCount(aboutMeAll.length);

      const alerts: CoverageAlert[] = [];
      for (const person of people) {
        const isParentalLeave = PARENTAL_LEAVE_NAMES.includes(person.name);
        const personEvidence = allEvidence.filter(
          e => e.subject === person.name || e.person === person.name || e.observer === person.name
        );
        const recent = personEvidence.filter(e => new Date(e.date) >= thirtyDaysAgo);
        if (recent.length === 0) {
          let daysSince = 999;
          if (personEvidence.length > 0) {
            const latest = personEvidence.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
            daysSince = Math.floor((now.getTime() - new Date(latest.date).getTime()) / (1000 * 60 * 60 * 24));
          }
          alerts.push({ person, daysSince, isParentalLeave });
        } else {
          const latest = recent.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
          const days = Math.floor((now.getTime() - new Date(latest.date).getTime()) / (1000 * 60 * 60 * 24));
          if (days >= 14) {
            alerts.push({ person, daysSince: days, isParentalLeave });
          }
        }
      }
      setCoverageAlerts(alerts);
    } catch (err) {
      console.error('WeeklyDigest load error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [people]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handle = () => load();
    window.addEventListener('evidence-saved', handle);
    window.addEventListener('data-updated', handle);
    return () => {
      window.removeEventListener('evidence-saved', handle);
      window.removeEventListener('data-updated', handle);
    };
  }, [load]);

  const groupedByCategory = weekEvidence.reduce<Record<string, Evidence[]>>((acc, e) => {
    const cat = e.category || 'other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(e);
    return acc;
  }, {});

  const copyForFlorbela = () => {
    const lines: string[] = [];
    lines.push(`# Weekly Digest — ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`);
    lines.push('');
    lines.push(`📊 ${weekEvidence.length} items captured this week`);
    lines.push('');

    lines.push('## This Week\'s Wins');
    for (const [cat, items] of Object.entries(groupedByCategory)) {
      lines.push(`\n### ${categoryLabel[cat] ?? cat}`);
      items.forEach(e => lines.push(`• [${e.priority.toUpperCase()}] ${e.title}`));
    }
    if (weekEvidence.length === 0) lines.push('No evidence captured this week.');

    lines.push('');
    lines.push('## Completed Actions');
    if (completedActions.length > 0) {
      completedActions.forEach(a => lines.push(`✅ ${a.item}${a.person ? ` (${a.person})` : ''}`));
    } else {
      lines.push('No actions completed this week.');
    }

    lines.push('');
    lines.push('## Relationship Coverage Alerts');
    const redAlerts = coverageAlerts.filter(a => !a.isParentalLeave && a.daysSince >= 30);
    const amberAlerts = coverageAlerts.filter(a => !a.isParentalLeave && a.daysSince >= 14 && a.daysSince < 30);
    if (redAlerts.length === 0 && amberAlerts.length === 0) {
      lines.push('All relationships active. 🟢');
    } else {
      redAlerts.forEach(a => lines.push(`🔴 ${a.person.name} — ${a.daysSince}+ days since last evidence`));
      amberAlerts.forEach(a => lines.push(`🟡 ${a.person.name} — ${a.daysSince} days since last evidence`));
    }

    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className={`w-8 h-8 animate-spin ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
      </div>
    );
  }

  const redAlerts = coverageAlerts.filter(a => !a.isParentalLeave && a.daysSince >= 30);
  const amberAlerts = coverageAlerts.filter(a => !a.isParentalLeave && a.daysSince >= 14 && a.daysSince < 30);
  const plAlerts = coverageAlerts.filter(a => a.isParentalLeave);

  const showCoachingGap = coachingAboutMeCount < 5 && coachingAboutThemCount > 0;

  const { colorScheme } = useTheme();

  return (
    <div className="space-y-6">
      {/* Header */}
      <UnifiedCard variant="elevated" padding="md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className={`text-lg font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Weekly Digest
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className={`text-center px-4 py-3 rounded-xl ${isDark ? 'bg-[#1a1f2e]' : 'bg-white border border-[#e2e8f0]'}`}>
              <div className="stat-value" style={{ fontSize: '1.5rem', color: isDark ? '#f1f5f9' : '#0f172a' }}>
                {weekEvidence.length}
              </div>
              <div className={`label-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>captured</div>
            </div>
            <div className={`text-center px-4 py-3 rounded-xl ${isDark ? 'bg-[#1a1f2e]' : 'bg-white border border-[#e2e8f0]'}`}>
              <div className="stat-value" style={{ fontSize: '1.5rem', color: isDark ? '#f1f5f9' : '#0f172a' }}>
                {completedActions.length}
              </div>
              <div className={`label-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>done</div>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Clipboard className="w-3.5 h-3.5" />}
              onClick={copyForFlorbela}
            >
              {copied ? 'Copied!' : 'Copy for Florbela 1:1'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={load}
            >
              Refresh
            </Button>
          </div>
        </div>
      </UnifiedCard>

      {/* Coaching Capture Gap */}
      {showCoachingGap && (
        <div className={`p-4 rounded-xl border-l-4 border-amber-500 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'}`}>
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className={`text-sm font-semibold ${isDark ? 'text-yellow-300' : 'text-yellow-800'}`}>
                Coaching Capture Gap
              </p>
              <p className={`text-sm mt-1 ${isDark ? 'text-yellow-200' : 'text-yellow-700'}`}>
                You've coached your team {coachingAboutThemCount} time{coachingAboutThemCount !== 1 ? 's' : ''} this week but only captured {coachingAboutMeCount} coaching item{coachingAboutMeCount !== 1 ? 's' : ''} about yourself.{' '}
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
                  className="underline font-semibold"
                >
                  Add coaching evidence →
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* This Week's Wins */}
        <UnifiedCard variant="elevated" padding="md">
          <h3 className={`text-sm font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            <TrendingUp className="w-4 h-4 text-green-500" />
            This Week's Wins
          </h3>
          {weekEvidence.length === 0 ? (
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              No evidence captured this week yet. Add some!
            </p>
          ) : (
            <div className="space-y-5">
              {Object.entries(groupedByCategory).map(([cat, items]) => {
                const borderColor = CATEGORY_BORDER[cat] ?? '#64748b';
                return (
                  <div key={cat}>
                    <p className={`label-xs mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {categoryLabel[cat] ?? cat} · {items.length}
                    </p>
                    <div className="space-y-1.5">
                      {items.slice(0, 5).map(e => (
                        <div
                          key={e.id}
                          className={`flex items-start gap-2 pl-2.5 py-1 rounded-r-md ${
                            isDark ? 'bg-slate-700/30' : 'bg-slate-50'
                          }`}
                          style={{ borderLeft: `2.5px solid ${borderColor}` }}
                        >
                          <span className={`text-[10px] px-1 py-0.5 rounded font-bold flex-shrink-0 mt-0.5 ${priorityColors(e.priority, isDark)}`}>
                            {e.priority[0].toUpperCase()}
                          </span>
                          <span className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {e.title}
                          </span>
                        </div>
                      ))}
                      {items.length > 5 && (
                        <p className={`text-[10px] pl-2.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                          +{items.length - 5} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </UnifiedCard>

        {/* Completed Actions */}
        <UnifiedCard variant="elevated">
          <h3 className={`text-sm font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            <CheckCircle className="w-4 h-4 text-blue-500" />
            Completed Actions
          </h3>
          {completedActions.length === 0 ? (
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              No actions completed this week.
            </p>
          ) : (
            <div className="space-y-2">
              {completedActions.map(a => (
                <div
                  key={a.id}
                  className={`p-2.5 rounded-xl text-sm flex items-start gap-2 ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f8f9fc]'}`}
                >
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{a.item}</span>
                    {a.person && (
                      <span className={`ml-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        ({a.person})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </UnifiedCard>

        {/* Relationship Coverage */}
        <UnifiedCard variant="elevated" padding="md">
          <h3 className={`text-sm font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            <Users className="w-4 h-4 text-purple-500" />
            Relationship Coverage
          </h3>
          {redAlerts.length === 0 && amberAlerts.length === 0 && plAlerts.length === 0 ? (
            <p className={`text-xs ${isDark ? 'text-green-400' : 'text-green-700'}`}>
              All relationships active in the last 14 days
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {redAlerts.map(a => (
                <button
                  key={a.person.id}
                  onClick={() => {
                    localStorage.setItem('compass-navigate-to-person', a.person.name);
                    window.dispatchEvent(new CustomEvent('navigate', { detail: '/dashboard/talent' }));
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-500 border border-red-500/25 hover:bg-red-500/25 transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                  {a.person.name} · {a.daysSince}d
                </button>
              ))}
              {amberAlerts.map(a => (
                <button
                  key={a.person.id}
                  onClick={() => {
                    localStorage.setItem('compass-navigate-to-person', a.person.name);
                    window.dispatchEvent(new CustomEvent('navigate', { detail: '/dashboard/talent' }));
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/25 hover:bg-amber-500/25 transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                  {a.person.name} · {a.daysSince}d
                </button>
              ))}
              {plAlerts.map(a => (
                <span
                  key={a.person.id}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${isDark ? 'bg-slate-700/40 text-slate-400 border border-slate-600/30' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" />
                  {a.person.name} · leave
                </span>
              ))}
            </div>
          )}
        </UnifiedCard>

        {/* Coaching Gap Stats */}
        <UnifiedCard variant="elevated">
          <h3 className={`text-sm font-semibold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Coaching Balance
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Team coaching (this week)
              </span>
              <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {coachingAboutThemCount}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                About-me coaching (all time)
              </span>
              <span className={`font-bold ${coachingAboutMeCount < 5 ? 'text-red-400' : isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {coachingAboutMeCount}
                {coachingAboutMeCount < 5 && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 inline ml-1" />}
              </span>
            </div>
            {coachingAboutMeCount < 5 && (
              <div className={`mt-2 p-2.5 rounded-lg text-xs ${isDark ? 'bg-amber-500/10 text-amber-300' : 'bg-amber-50 text-amber-700'}`}>
                Target: 5 about-me coaching items. Add {5 - coachingAboutMeCount} more.
              </div>
            )}
          </div>
        </UnifiedCard>
      </div>
    </div>
  );
};

export default WeeklyDigest;
