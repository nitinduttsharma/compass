// src/components/super-modules/CommandCenter.tsx
// v2.3.2 - WITH COVERAGE ALERTS

import React, { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { dataManager } from '../../services/dataManager';
import { useToast } from '../../hooks/useToast';
import { analyzeCommandCenter, WeeklyPriority, Opportunity, RelationshipAlert } from '../../services/intelligenceAnalyzer';
import { Person, Evidence } from '../../types';
import { statusColors, categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import UnifiedCard from '../ui/UnifiedCard';
import Button from '../ui/Button';
import { Plus, ArrowRight, Zap, Brain, FileText, RefreshCw, Sparkles, ChevronDown, ChevronUp, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';

const PARENTAL_LEAVE_NAMES = ['Oriol Lluch'];

interface CoverageChip {
  person: Person;
  daysSince: number;
  level: 'red' | 'amber' | 'leave';
}

interface CommandCenterProps {
  people: Person[];
  onNavigate?: (path: string) => void;
}

const CommandCenter: React.FC<CommandCenterProps> = ({ people, onNavigate }) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [intelligence, setIntelligence] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAllPriorities, setShowAllPriorities] = useState(false);
  const [expandedRelationships, setExpandedRelationships] = useState<Set<string>>(new Set());
  const [coverageChips, setCoverageChips] = useState<CoverageChip[]>([]);

  useEffect(() => {
    loadIntelligence();
    const handleUpdate = () => loadIntelligence();
    window.addEventListener('data-updated', handleUpdate);
    return () => window.removeEventListener('data-updated', handleUpdate);
  }, [people]);

  const loadIntelligence = async () => {
    setIsLoading(true);
    try {
      const [evidence, actions] = await Promise.all([
        dataManager.getAllEvidence(),
        dataManager.getAllActions(),
      ]);
      const analysis = await analyzeCommandCenter(evidence, people, actions);
      setIntelligence(analysis);
    } catch (error) {
      console.error('Failed to load intelligence:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCoverageChips();
  }, [people]);

  const loadCoverageChips = async () => {
    try {
      const allEvidence = await dataManager.getAllEvidence();
      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const fourteenDaysAgo = new Date(now);
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const chips: CoverageChip[] = [];

      for (const person of people) {
        if (PARENTAL_LEAVE_NAMES.includes(person.name)) {
          chips.push({ person, daysSince: 999, level: 'leave' });
          continue;
        }

        const personEvidence = allEvidence.filter(
          (e: Evidence) => e.subject === person.name || e.person === person.name || e.observer === person.name
        );
        const recent30 = personEvidence.filter((e: Evidence) => new Date(e.date) >= thirtyDaysAgo);

        if (recent30.length === 0) {
          let days = 999;
          if (personEvidence.length > 0) {
            const latest = personEvidence.sort(
              (a: Evidence, b: Evidence) => new Date(b.date).getTime() - new Date(a.date).getTime()
            )[0];
            days = Math.floor((now.getTime() - new Date(latest.date).getTime()) / (1000 * 60 * 60 * 24));
          }
          chips.push({ person, daysSince: days, level: 'red' });
        } else {
          const latest = recent30.sort(
            (a: Evidence, b: Evidence) => new Date(b.date).getTime() - new Date(a.date).getTime()
          )[0];
          const days = Math.floor((now.getTime() - new Date(latest.date).getTime()) / (1000 * 60 * 60 * 24));
          if (days >= 14) {
            chips.push({ person, daysSince: days, level: 'amber' });
          }
        }
      }

      setCoverageChips(chips);
    } catch (err) {
      console.error('Failed to load coverage chips:', err);
    }
  };

  const navigate = (path: string) => {
    window.dispatchEvent(new CustomEvent('navigate', { detail: path }));

    if (onNavigate && path.includes('/dashboard')) {
      onNavigate(path);
    }
  };

  const toggleRelationship = (personName: string) => {
    const newExpanded = new Set(expandedRelationships);
    if (newExpanded.has(personName)) {
      newExpanded.delete(personName);
    } else {
      newExpanded.add(personName);
    }
    setExpandedRelationships(newExpanded);
  };

  const viewInTalentDev = (personName: string) => {
    localStorage.setItem('compass-navigate-to-person', personName);
    navigate('/dashboard/talent');
  };

  const createQuickAction = (alert: RelationshipAlert) => {
    const priority = alert.healthScore < 40 ? 'critical' : 'important';
    const item = alert.healthScore < 40
      ? `URGENT: 1:1 with ${alert.person} (health: ${alert.healthScore})`
      : `Schedule ${alert.person} 1:1`;

    dataManager.addActionAsync({
      priority,
      item,
      person: alert.person,
      dueDate: alert.healthScore < 40 ? new Date(Date.now() + 86400000).toISOString() : undefined,
      source: 'manual',
      completed: false
    });

    toast.success(`Action created: ${item}`);
  };

  const scheduleOneNote = (personName: string) => {
    localStorage.setItem('compass-onenote-prefill-person', personName);
    navigate('/ai-tools/onenote-generator');
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        {[1,2,3].map(i => (
          <div key={i} className={`h-16 rounded-2xl skeleton-loading ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`} />
        ))}
      </div>
    );
  }

  if (!intelligence) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className={`text-center ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <p>No intelligence data available</p>
        </div>
      </div>
    );
  }

  const redColor = getVibrantColor(statusColors.error, isVibrantMode);
  const yellowColor = getVibrantColor(statusColors.warning, isVibrantMode);
  const greenColor = getVibrantColor(statusColors.success, isVibrantMode);

  const urgentPriorities = intelligence.weeklyPriorities.high || [];
  const mediumPriorities = intelligence.weeklyPriorities.medium || [];
  const opportunities = intelligence.opportunities || [];
  const relationships = intelligence.relationshipAlerts || [];

  const visibleChips = coverageChips;

  return (
    <div className="h-full pb-8 space-y-4">
      {/* COVERAGE ALERTS ROW */}
      {visibleChips.length > 0 && (
        <div className={`px-4 py-3 rounded-xl border ${isDark ? 'bg-[#1a1f2e] border-[#2e3548]' : 'bg-white border-[#e2e8f0]'}`}>
          <div className="label-xs mb-2" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
            Coverage Alerts
          </div>
          <div className="flex flex-wrap gap-2">
            {visibleChips.map(chip => {
              if (chip.level === 'leave') {
                return (
                  <span
                    key={chip.person.id}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${isDark ? 'bg-[#242938] text-slate-400 border border-[#2e3548]' : 'bg-[#f1f4f9] text-slate-500 border border-[#e2e8f0]'}`}
                  >
                    ⏸ {chip.person.name} · On parental leave
                  </span>
                );
              }
              return (
                <button
                  key={chip.person.id}
                  onClick={() => viewInTalentDev(chip.person.name)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${chip.level === 'red'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                      : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${chip.level === 'red' ? 'bg-red-500' : 'bg-amber-400'}`} />
                  {chip.person.name} · {chip.daysSince < 999 ? `${chip.daysSince}d` : '30+ days'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 VERTICAL LANES */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">

        {/* LANE 1: THIS WEEK */}
        <div className="flex flex-col gap-4">
          <div className={`px-4 py-2 rounded-lg ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}>
            <h2 className="label-xs" style={{ color: redColor }}>
              THIS WEEK
            </h2>
          </div>

          {urgentPriorities.slice(0, showAllPriorities ? undefined : 2).map((priority: WeeklyPriority, index: number) => (
            <UnifiedCard key={index} variant="flat">
              <div className="mb-3">
                <h3 className={`text-lg font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {priority.title}
                </h3>
                {priority.description && (
                  <p className={`text-sm mt-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {priority.description}
                  </p>
                )}
              </div>

              {priority.evidenceValue && priority.evidenceValue.length > 0 && (
                <div className="mb-3">
                  <div className={`text-xs font-semibold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    EVIDENCE VALUE:
                  </div>
                  {priority.evidenceValue.slice(0, 2).map((value: string, i: number) => (
                    <div key={i} className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      • {value}
                    </div>
                  ))}
                </div>
              )}

                  {priority.actions && priority.actions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {priority.actions.map((action, i) => (
                    <Button
                      key={i}
                      variant="primary"
                      size="sm"
                      onClick={() => { /* action.action */ }}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              )}
            </UnifiedCard>
          ))}

          {urgentPriorities.length === 0 && (
            <div className={`text-center py-10 rounded-2xl ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>No urgent priorities</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Check "Next 2 Weeks" for upcoming work</p>
            </div>
          )}

          {urgentPriorities.length > 2 && (
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => setShowAllPriorities(!showAllPriorities)}
            >
              {showAllPriorities ? 'Show Less' : `Show All (${urgentPriorities.length})`}
            </Button>
          )}
        </div>

        {/* LANE 2: NEXT 2 WEEKS */}
        <div className="flex flex-col gap-4">
          <div className={`px-4 py-2 rounded-lg ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}>
            <h2 className="label-xs" style={{ color: greenColor }}>
              NEXT 2 WEEKS
            </h2>
          </div>

          {mediumPriorities.slice(0, 3).map((priority: WeeklyPriority, index: number) => (
            <UnifiedCard key={index} variant="flat">
              <div className="mb-2">
                <h3 className={`text-base font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {priority.title}
                </h3>
                {priority.description && (
                  <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {priority.description}
                  </p>
                )}
              </div>

              {priority.actions && priority.actions.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {priority.actions.slice(0, 2).map((action, i) => (
                    <Button
                      key={i}
                      variant="secondary"
                      size="sm"
                      onClick={() => { /* action.action */ }}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              )}
            </UnifiedCard>
          ))}

          {opportunities.slice(0, 2).map((opp: Opportunity, index: number) => (
            <UnifiedCard key={index} variant="flat">
              <div className="flex items-start gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {opp.title}
                  </h3>
                  <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {opp.value}
                  </p>
                </div>
              </div>
            </UnifiedCard>
          ))}

          {mediumPriorities.length === 0 && opportunities.length === 0 && (
            <div className={`text-center py-10 rounded-2xl ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>All planning complete</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Focus on execution</p>
            </div>
          )}

          <div className="mt-auto">
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/execution/roadmap')}
            >
              View Full Roadmap
            </Button>
          </div>
        </div>

        {/* LANE 3: RELATIONSHIPS */}
        <div className="flex flex-col gap-4">
          <div className={`px-4 py-2 rounded-lg ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}>
            <h2 className="label-xs" style={{ color: yellowColor }}>
              RELATIONSHIPS ({relationships.length})
            </h2>
          </div>

          <UnifiedCard variant="elevated">
            <div className="space-y-3 max-h-[600px] overflow-y-auto mb-4">
              {relationships.map((alert: RelationshipAlert, index: number) => {
                const isExpanded = expandedRelationships.has(alert.person);
                const trafficColor =
                  alert.traffic === '🟢' ? greenColor :
                    alert.traffic === '🟡' ? yellowColor : redColor;

                return (
                  <div
                    key={index}
                    className={`p-3 rounded-xl border transition-all ${isDark
                        ? 'bg-[#1a1f2e] border-[#2e3548] hover:border-[#3d4a61]'
                        : 'bg-[#f8f9fc] border-[#e2e8f0] hover:border-[#cbd5e1]'
                      }`}
                  >
                    {/* Header - Always Visible */}
                    <div
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => toggleRelationship(alert.person)}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <span className={`w-3 h-3 rounded-full flex-shrink-0 ${alert.traffic === "🟢" ? "bg-green-500" : alert.traffic === "🟡" ? "bg-amber-500" : "bg-red-500"}`} />
                        <div className="flex-1">
                          <div className={`font-semibold text-sm ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                            {alert.person}
                          </div>
                          <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {alert.role}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div
                          className={`px-2 py-1 rounded text-xs font-bold ${alert.healthScore >= 70
                              ? 'bg-green-500/20 text-green-300'
                              : alert.healthScore >= 40
                                ? 'bg-yellow-500/20 text-yellow-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                        >
                          {alert.healthScore}
                        </div>

                        {isExpanded ? (
                          <ChevronUp className={`w-5 h-5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} />
                        ) : (
                          <ChevronDown className={`w-5 h-5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} />
                        )}
                      </div>
                    </div>

                    {/* Quick Stats */}
                    <div className={`flex items-center gap-4 mt-2 text-xs ${isDark ? 'text-slate-500' : 'text-slate-600'}`}>
                      <span>{alert.daysSince} days</span>
                      <span>•</span>
                      <span>{alert.cadenceExpected}d cadence</span>
                      <span>•</span>
                      <span className={
                        alert.cadenceStatus === 'overdue' ? 'text-red-400' :
                          alert.cadenceStatus === 'due-soon' ? 'text-yellow-400' : 'text-green-400'
                      }>
                        {alert.cadenceStatus === 'overdue' ? 'Overdue' :
                          alert.cadenceStatus === 'due-soon' ? 'Due Soon' : 'On Track'}
                      </span>
                    </div>

                    {/* Expandable Details */}
                    {isExpanded && (
                      <div className="mt-4 space-y-4 pt-4 border-t" style={{ borderColor: isDark ? '#475569' : '#cbd5e1' }}>

                        {/* 4-Factor Breakdown */}
                        <div>
                          <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            Health Breakdown
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Evidence Quality (40%)</span>
                              <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                {alert.evidenceScore}/100
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>OneNote Engagement (30%)</span>
                              <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                {alert.oneNoteScore}/100
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Cadence Adherence (20%)</span>
                              <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                {alert.cadenceScore}/100
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Trust Signals (10%)</span>
                              <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                {alert.trustScore}/100
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Evidence Counts */}
                        <div>
                          <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            Evidence: {alert.evidenceCounts.total} items
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-blue-500/25 text-blue-200' : 'bg-blue-100 text-blue-800'}`}>
                              {alert.evidenceCounts.technical} technical
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-purple-500/25 text-purple-200' : 'bg-purple-100 text-purple-800'}`}>
                              {alert.evidenceCounts.coaching} coaching
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-green-500/25 text-green-200' : 'bg-green-100 text-green-800'}`}>
                              {alert.evidenceCounts.strategic} strategic
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-amber-500/25 text-amber-200' : 'bg-amber-100 text-amber-800'}`}>
                              {alert.evidenceCounts.trust} trust
                            </span>
                          </div>
                        </div>

                        {/* Evidence Gaps */}
                        {alert.evidenceGaps.length > 0 && (
                          <div>
                            <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              Evidence Gaps
                            </div>
                            <div className="space-y-1">
                              {alert.evidenceGaps.map((gap, i) => (
                                <div key={i} className={`text-xs flex items-center justify-between ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                  <span>
                                    <span className={`inline-block w-2 h-2 rounded-full mr-1.5 flex-shrink-0 ${gap.priority === 'high' ? 'bg-red-500' : gap.priority === 'medium' ? 'bg-amber-500' : 'bg-green-500'}`} />{gap.category}
                                  </span>
                                  <span>Need {gap.target - gap.current} more</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recent Activity */}
                        {alert.recentActivity.length > 0 && (
                          <div>
                            <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              Recent Activity (Last 14 days)
                            </div>
                            <div className="space-y-1 max-h-32 overflow-y-auto">
                              {alert.recentActivity.slice(0, 5).map((activity, i) => (
                                <div key={i} className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                  <span className="font-mono">{new Date(activity.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                                  {' • '}
                                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${activity.type === 'onenote' ? 'bg-blue-400' : activity.type === 'trust' ? 'bg-green-400' : 'bg-purple-400'}`} />
                                  {' '}
                                  <span className="truncate">{activity.description}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommendations */}
                        {(alert.recommendations.urgent.length > 0 || alert.recommendations.thisWeek.length > 0) && (
                          <div>
                            <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              Recommendations
                            </div>
                            <div className="space-y-2">
                              {alert.recommendations.urgent.map((rec, i) => (
                                <div key={i} className={`text-xs p-2 rounded ${isDark ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-800'}`}>
                                  {rec}
                                </div>
                              ))}
                              {alert.recommendations.thisWeek.map((rec, i) => (
                                <div key={i} className={`text-xs p-2 rounded ${isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'}`}>
                                  {rec}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Quick Action Buttons */}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => viewInTalentDev(alert.person)}
                          >
                            View Full Profile
                          </Button>
                          {alert.healthScore < 70 && (
                            <Button
                              variant={alert.healthScore < 40 ? 'primary' : 'secondary'}
                              size="sm"
                              onClick={() => {
                                createQuickAction(alert);
                              }}
                            >
                              {alert.healthScore < 40 ? 'Schedule Now' : 'Add to Week'}
                            </Button>
                          )}
                           <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => scheduleOneNote(alert.person)}
                          >
                            Generate Note
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Actions */}
            <div className="space-y-2 pt-4 border-t" style={{ borderColor: isDark ? '#475569' : '#cbd5e1' }}>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                icon={<Plus className="w-4 h-4" />}
                onClick={() => navigate('/ai-tools/evidence-portfolio')}
              >
                Add Evidence
              </Button>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                icon={<Brain className="w-4 h-4" />}
                onClick={() => navigate('/ai-tools/smart-agenda')}
              >
                Smart Agenda
              </Button>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                icon={<FileText className="w-4 h-4" />}
                onClick={() => navigate('/ai-tools/onenote-generator')}
              >
                OneNote
              </Button>
            </div>
          </UnifiedCard>
        </div>
      </div>
    </div>
  );
};

export default CommandCenter;