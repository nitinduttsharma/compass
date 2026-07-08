// src/components/QuarterlyReview.tsx
// Q1 FY26 Quarterly Review Summary

import { useState, useEffect } from 'react';
import { dataManager } from '../services/dataManager';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { Person } from '../types';

interface QuarterlyReviewProps {
  people: Person[];
}

const Q1_START = new Date('2026-02-02');
const Q1_END = new Date('2026-05-02');

const CATEGORIES = ['technical', 'leadership', 'strategic', 'delivery', 'coaching'] as const;

const QuarterlyReview = ({ people }: QuarterlyReviewProps) => {
  const { isDark, colorScheme } = useTheme();
  const { toast } = useToast();
  const [evidence, setEvidence] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [relationshipScores, setRelationshipScores] = useState<Record<string, number>>({});

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const ev = await dataManager.getAllEvidence();
        setEvidence(ev);

        const scores: Record<string, number> = {};
        for (const person of people) {
          const score = await dataManager.getRelationshipScore(person.name);
          if (score !== null) scores[person.name] = score;
        }
        setRelationshipScores(scores);
      } catch (err) {
        console.error('Failed to load quarterly review data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [people]);

  const q1Evidence = evidence.filter(e => {
    const d = new Date(e.date);
    return d >= Q1_START && d <= Q1_END;
  });

  const highPriority = q1Evidence.filter(e => e.priority === 'high');
  const coachingSessions = q1Evidence.filter(e => e.direction === 'about-them' && e.category === 'coaching');
  const strategicItems = q1Evidence.filter(e => e.category === 'strategic');

  const kpis = [
    { label: 'Total Evidence', value: q1Evidence.length },
    { label: 'High Priority', value: highPriority.length },
    { label: 'Coaching Sessions', value: coachingSessions.length },
    { label: 'Strategic Items', value: strategicItems.length },
  ];

  const topWinsByCategory = CATEGORIES.map(cat => {
    const items = q1Evidence
      .filter(e => e.category === cat && e.direction === 'about-me' && e.priority === 'high')
      .slice(0, 3);
    return { category: cat, items };
  });

  const teamMembers = people.filter(p => p.category === 'team');
  const teamDevelopment = teamMembers.map(person => {
    const personEv = q1Evidence.filter(e =>
      e.direction === 'about-them' &&
      (e.subject === person.name || e.person === person.name)
    );
    const coachingCount = personEv.filter(e => e.category === 'coaching').length;
    const deliveryCount = personEv.filter(e => e.category === 'delivery').length;
    const keyWins = personEv.filter(e => e.priority === 'high').slice(0, 2);
    return { person, coachingCount, deliveryCount, keyWins, total: personEv.length };
  }).filter(d => d.total > 0);

  const relationshipsStrengthened = people.filter(p => {
    return q1Evidence.some(e =>
      e.subject === p.name || e.person === p.name
    );
  });

  const copyForFlorbela = async () => {
    const lines: string[] = [
      `# Q1 FY26 Quarterly Review — Nitin Dutt Sharma`,
      `**Period:** Feb 2 – May 2, 2026`,
      ``,
      `## Quarter at a Glance`,
      ...kpis.map(k => `- **${k.label}:** ${k.value}`),
      ``,
      `## Top Wins by Category`,
    ];

    for (const { category, items } of topWinsByCategory) {
      if (items.length === 0) continue;
      lines.push(`### ${category.charAt(0).toUpperCase() + category.slice(1)}`);
      for (const item of items) {
        lines.push(`- **${item.title}** (${item.date})`);
      }
      lines.push('');
    }

    lines.push(`## Team Development`);
    for (const { person, coachingCount, deliveryCount, keyWins } of teamDevelopment) {
      lines.push(`### ${person.name}`);
      lines.push(`- Coaching: ${coachingCount} sessions`);
      lines.push(`- Delivery: ${deliveryCount} items`);
      if (keyWins.length > 0) {
        lines.push(`- Key wins: ${keyWins.map(w => w.title).join('; ')}`);
      }
      lines.push('');
    }

    lines.push(`## Relationships Strengthened`);
    for (const person of relationshipsStrengthened) {
      const score = relationshipScores[person.name];
      lines.push(`- **${person.name}** (${person.role})${score !== undefined ? ` — Health: ${score}` : ''}`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Copy failed — please copy manually');
    }
  };

  const card = `rounded-xl p-4 border ${isDark ? 'bg-[#1a1f2e] border-[#2e3548]' : 'bg-white border-[#e2e8f0]'}`;

  if (isLoading) {
    return (
      <div className={`${card} text-center py-12`}>
        <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>Loading Q1 FY26 data...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 min-h-full">
      <div className={`${card} flex items-center justify-between`}>
        <div>
          <p className={`text-xs font-semibold uppercase tracking-widest mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            QUARTERLY REVIEW
          </p>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Q1 FY26
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Feb 2 – May 2, 2026
          </p>
        </div>
        <button
          onClick={copyForFlorbela}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ backgroundColor: colorScheme.accentHex }}
        >
          Copy for Florbela
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <div key={i} className={card}>
            <p className={`text-xs font-semibold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              {kpi.label}
            </p>
            <p className="text-4xl font-bold" style={{ color: colorScheme.accentHex }}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className={card}>
        <p className={`text-xs font-semibold uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          TOP WINS BY CATEGORY
        </p>
        <div className="grid grid-cols-5 gap-4">
          {topWinsByCategory.map(({ category, items }) => (
            <div key={category}>
              <p className={`text-xs font-bold uppercase mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {category}
              </p>
              {items.length === 0 ? (
                <p className={`text-xs ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>None</p>
              ) : (
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <div key={i} className={`p-2 rounded-lg text-xs ${isDark ? 'bg-[#242938]' : 'bg-[#f8f9fc]'}`}>
                      <p className={`font-medium leading-snug ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {item.title}
                      </p>
                      <p className={`mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.date}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <p className={`text-xs font-semibold uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          TEAM DEVELOPMENT
        </p>
        {teamDevelopment.length === 0 ? (
          <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No team evidence this quarter</p>
        ) : (
          <div className="space-y-4">
            {teamDevelopment.map(({ person, coachingCount, deliveryCount, keyWins }) => (
              <div key={person.id} className={`p-4 rounded-xl ${isDark ? 'bg-[#242938]' : 'bg-[#f8f9fc]'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{person.name}</p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{person.role}</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="text-center">
                      <p className="text-lg font-bold" style={{ color: colorScheme.accentHex }}>{coachingCount}</p>
                      <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Coaching</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold" style={{ color: colorScheme.accentHex }}>{deliveryCount}</p>
                      <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Delivery</p>
                    </div>
                  </div>
                </div>
                {keyWins.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {keyWins.map((w, i) => (
                      <p key={i} className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        • {w.title}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={card}>
        <p className={`text-xs font-semibold uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          RELATIONSHIPS STRENGTHENED
        </p>
        {relationshipsStrengthened.length === 0 ? (
          <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No relationship data this quarter</p>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {relationshipsStrengthened.map(person => {
              const score = relationshipScores[person.name];
              return (
                <div key={person.id} className={`p-3 rounded-xl flex items-center justify-between ${isDark ? 'bg-[#242938]' : 'bg-[#f8f9fc]'}`}>
                  <div>
                    <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{person.name}</p>
                    <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{person.role}</p>
                  </div>
                  {score !== undefined && (
                    <p className="text-sm font-bold" style={{ color: colorScheme.accentHex }}>{score}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuarterlyReview;
