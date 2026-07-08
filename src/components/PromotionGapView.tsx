// src/components/PromotionGapView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { Evidence, Person } from '../types';
import UnifiedCard from './ui/UnifiedCard';
import { RefreshCw, TrendingUp, Clock } from 'lucide-react';

interface PromotionGapViewProps {
  people: Person[];
}

interface Competency {
  id: string;
  name: string;
  description: string;
  filter: (evidence: Evidence[], people: Person[]) => Evidence[];
}

interface CompetencyResult {
  competency: Competency;
  allTimeCount: number;
  last90dCount: number;
  traffic: 'green' | 'amber' | 'red';
  recentTitles: string[];
  gapMessage: string;
}

const FLORBELA_NAMES = ['Florbela Viegas'];
const LEADERSHIP_CATEGORIES: Evidence['category'][] = ['leadership', 'strategic', 'delivery', 'coaching', 'technical'];
const DIRECT_REPORT_NAMES = ['Brendan McKitrick', 'Corey Cross', 'Harpratap Singh', 'Chuck Daminato'];

const COMPETENCIES: Competency[] = [
  {
    id: 'strategic-influence',
    name: 'Strategic Influence',
    description: 'Driving strategy and influencing org direction',
    filter: (ev) => ev.filter(e => e.category === 'strategic'),
  },
  {
    id: 'cross-org-leadership',
    name: 'Cross-Org Leadership',
    description: 'Leading across teams with non-reports',
    filter: (ev) => ev.filter(e =>
      e.category === 'leadership' &&
      !DIRECT_REPORT_NAMES.includes(e.observer) &&
      !DIRECT_REPORT_NAMES.includes(e.subject)
    ),
  },
  {
    id: 'team-development',
    name: 'Team Development',
    description: 'Coaching and growing direct reports',
    filter: (ev) => ev.filter(e => e.category === 'coaching' && e.direction === 'about-them'),
  },
  {
    id: 'technical-credibility',
    name: 'Technical Credibility',
    description: 'Demonstrating hands-on technical depth',
    filter: (ev) => ev.filter(e => e.category === 'technical' && e.direction === 'about-me'),
  },
  {
    id: 'delivery-at-scale',
    name: 'Delivery at Scale',
    description: 'Shipping impactful work across the org',
    filter: (ev) => ev.filter(e => e.category === 'delivery' && e.direction === 'about-me'),
  },
  {
    id: 'executive-presence',
    name: 'Executive Presence',
    description: 'Visibility and credibility with leadership',
    filter: (ev) => ev.filter(e =>
      e.category === 'leadership' &&
      e.direction === 'about-me' &&
      (FLORBELA_NAMES.includes(e.observer) || e.observer === 'leadership')
    ),
  },
];

const TARGET = 15;

const getTraffic = (count: number): 'green' | 'amber' | 'red' => {
  if (count >= 10) return 'green';
  if (count >= 5) return 'amber';
  return 'red';
};

const gapMessages: Record<string, (count: number) => string> = {
  green: () => 'Strong evidence base.',
  amber: (count) => `${TARGET - count} more items to reach target.`,
  red: (count) => `Gap: need ${TARGET - count} more items. Prioritize now.`,
};

const trafficScore = { green: 3, amber: 2, red: 1 };

const START_DATE = new Date('2025-08-11');

const PromotionGapView: React.FC<PromotionGapViewProps> = ({ people }) => {
  const { isDark, colorScheme } = useTheme();
  const [results, setResults] = useState<CompetencyResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const allEvidence = await dataManager.getAllEvidence();
      const now = new Date();
      const ninetyDaysAgo = new Date(now);
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      const computed: CompetencyResult[] = COMPETENCIES.map(comp => {
        const all = comp.filter(allEvidence, people);
        const last90 = all.filter(e => new Date(e.date) >= ninetyDaysAgo);
        const traffic = getTraffic(last90.length);
        const recent = [...last90]
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 2)
          .map(e => e.title);

        return {
          competency: comp,
          allTimeCount: all.length,
          last90dCount: last90.length,
          traffic,
          recentTitles: recent,
          gapMessage: gapMessages[traffic](last90.length),
        };
      });

      setResults(computed);
    } catch (err) {
      console.error('PromotionGapView load error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [people]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handle = () => load();
    window.addEventListener('data-updated', handle);
    window.addEventListener('evidence-saved', handle);
    return () => {
      window.removeEventListener('data-updated', handle);
      window.removeEventListener('evidence-saved', handle);
    };
  }, [load]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className={`w-8 h-8 animate-spin ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
      </div>
    );
  }

  const avgScore = results.length > 0
    ? results.reduce((sum, r) => sum + trafficScore[r.traffic], 0) / results.length
    : 0;
  const readinessPct = Math.round((avgScore / 3) * 100);

  const tenureDays = Math.floor((new Date().getTime() - START_DATE.getTime()) / (1000 * 60 * 60 * 24));

  const readinessColor =
    readinessPct >= 70 ? '#22c55e' : readinessPct >= 45 ? '#eab308' : '#ef4444';

  const targetDate = new Date('2027-08-01');
  const now2 = new Date();
  const monthsAway = Math.round(
    (targetDate.getTime() - now2.getTime()) / (1000 * 60 * 60 * 24 * 30.44)
  );

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Header — KPI-style */}
      <UnifiedCard variant="elevated" padding="lg">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h2 className={`text-lg font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                Promotion Readiness
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Clock className="w-3 h-3" />
                {monthsAway} months away
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Senior Manager · Target Aug 2027
            </p>

            <div className="mt-5">
              <div className="flex items-baseline gap-2 mb-2">
                <span
                  className="stat-value"
                  style={{ color: readinessColor }}
                >
                  {readinessPct}%
                </span>
                <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>overall readiness</span>
              </div>
              <div className="progress-bar-track" style={{ height: '6px', backgroundColor: isDark ? '#2e3548' : '#e8ecf2' }}>
                <div
                  className="progress-bar-fill"
                  style={{ width: `${readinessPct}%`, backgroundColor: readinessColor }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Start</span>
                <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Senior Manager</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-shrink-0">
            <div className={`text-center px-4 py-3 rounded-xl ${isDark ? 'bg-[#1a1f2e]' : 'bg-white border border-[#e2e8f0]'}`}>
              <div className="stat-value" style={{ fontSize: '1.75rem', color: isDark ? '#f1f5f9' : '#0f172a' }}>
                {tenureDays}
              </div>
              <div className={`label-xs mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>days as mgr</div>
            </div>
            <button
              onClick={load}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </UnifiedCard>

      {/* Competency cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {results.map(r => {
          const trafficColor =
            r.traffic === 'green' ? '#22c55e' : r.traffic === 'amber' ? '#eab308' : '#ef4444';
          const borderLeft = `3px solid ${trafficColor}`;
          return (
            <UnifiedCard
              key={r.competency.id}
              variant="flat"
              padding="md"
              className={isDark ? 'border-[#2e3548] rounded-2xl' : 'border-[#e2e8f0] rounded-2xl'}
              style={{ borderLeft }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 pr-3">
                  <h4 className={`font-semibold text-sm ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {r.competency.name}
                  </h4>
                  <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {r.competency.description}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="stat-value" style={{ fontSize: '1.5rem', color: trafficColor }}>
                    {r.last90dCount}
                  </div>
                  <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                    / {TARGET}
                  </div>
                </div>
              </div>

              <div className="progress-bar-track mb-2.5" style={{ height: '6px', backgroundColor: isDark ? '#2e3548' : '#e8ecf2' }}>
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${Math.min(100, (r.last90dCount / TARGET) * 100)}%`,
                    backgroundColor: trafficColor,
                  }}
                />
              </div>

              {r.traffic !== 'green' && (
                <p
                  className="text-[11px] mb-2"
                  style={{ color: r.traffic === 'amber' ? '#ca8a04' : '#dc2626' }}
                >
                  {r.gapMessage}
                </p>
              )}

              {r.recentTitles.length > 0 && (
                <div className="space-y-1 mt-2">
                  <p className={`label-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Recent</p>
                  {r.recentTitles.map((title, i) => (
                    <p key={i} className={`text-[11px] leading-relaxed truncate ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                      · {title}
                    </p>
                  ))}
                </div>
              )}

              <div
                className="flex items-center justify-between mt-3 pt-2.5"
                style={{ borderTop: `1px solid ${isDark ? '#334155' : '#e2e8f0'}` }}
              >
                <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                  All time: {r.allTimeCount}
                </span>
                <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                  Last 90d: {r.last90dCount}
                </span>
              </div>
            </UnifiedCard>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
          className="flex items-center gap-2 px-5 py-2.5 text-white rounded-xl font-semibold transition-all text-sm shadow-sm hover:shadow-md"
          style={{ backgroundColor: colorScheme.accentHex }}
        >
          <TrendingUp className="w-4 h-4" />
          Add Evidence to Close Gaps
        </button>
      </div>
    </div>
  );
};

export default PromotionGapView;
