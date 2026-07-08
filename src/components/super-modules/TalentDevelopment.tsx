// src/components/super-modules/TalentDevelopment.tsx
// v2.3.1 - PROPER SECTIONS: Team | Leadership | Peers
// Different templates for each category
// COMPLETE FILE - Ready to replace

import React, { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { dataManager } from '../../services/dataManager';
import { calculateTrafficLight } from '../../services/intelligenceAnalyzer';
import { Evidence, Person } from '../../types';
import { statusColors, categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import UnifiedCard from '../ui/UnifiedCard';
import Button from '../ui/Button';
import { Plus, FileText, Calendar, Users, Crown, Handshake } from 'lucide-react';

// Inject CSS for highlight animation
if (typeof document !== 'undefined') {
  const styleId = 'talent-dev-highlight-styles';
  if (!document.getElementById(styleId)) {
    const styleSheet = document.createElement('style');
    styleSheet.id = styleId;
    styleSheet.textContent = `
      @keyframes person-card-highlight {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.02); }
      }

      .person-card-highlight {
        animation: person-card-highlight 0.5s ease-in-out 3 !important;
        border: 2px solid #fc6d26 !important;
        box-shadow: 0 0 20px rgba(252, 109, 38, 0.4) !important;
      }
    `;
    document.head.appendChild(styleSheet);
  }
}

interface TalentDevelopmentProps {
  people: Person[];
}

const TalentDevelopment: React.FC<TalentDevelopmentProps> = ({ people }) => {
  const { isDark, isVibrantMode, colorScheme } = useTheme();
  const [evidence, setEvidence] = useState<Evidence[]>([]);

  // Separate people by category
  const teamMembers = people.filter(p => p.category === 'team');
  const leadership = people.filter(p => p.category === 'leadership');
  const peersAndStakeholders = people.filter(p => p.category === 'peers' || p.category === 'stakeholders');

  const [selectedPerson, setSelectedPerson] = useState<Person | null>(teamMembers[0] || null);
  const [expandedCoaching, setExpandedCoaching] = useState(false);
  const [activeSection, setActiveSection] = useState<'team' | 'leadership' | 'peers'>('team');

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('data-updated', handleUpdate);
    window.addEventListener('evidence-saved', handleUpdate);
    return () => {
      window.removeEventListener('data-updated', handleUpdate);
      window.removeEventListener('evidence-saved', handleUpdate);
    };
  }, []);

  // Check localStorage for person navigation request (survives component mount)
  useEffect(() => {
    const checkForNavigationRequest = () => {
      const personName = localStorage.getItem('compass-navigate-to-person');

      if (personName) {
        localStorage.removeItem('compass-navigate-to-person');

        const person = people.find(p => p.name === personName);

        if (person) {
          setSelectedPerson(person);

          if (person.category === 'team') {
            setActiveSection('team');
          } else if (person.category === 'leadership') {
            setActiveSection('leadership');
          } else {
            setActiveSection('peers');
          }

          setTimeout(() => {
            const element = document.getElementById(`person-${personName}`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });

              // Add highlight animation
              element.classList.add('person-card-highlight');
              setTimeout(() => {
                element.classList.remove('person-card-highlight');
              }, 2000);
            } else {
              console.warn('❌ Element not found:', `person-${personName}`);
            }
          }, 300);
        } else {
          console.warn('❌ Person not found in people array:', personName);
        }
      }
    };

    // Check immediately on mount
    checkForNavigationRequest();

    // Also check when component updates
    const timer = setTimeout(checkForNavigationRequest, 100);
    return () => clearTimeout(timer);
  }, [people, teamMembers, leadership, peersAndStakeholders]);

  const loadData = async () => {
    try {
      const ev = await dataManager.getAllEvidence();
      setEvidence(ev);
    } catch (err) {
      console.error('Failed to load evidence:', err);
    }
  };

  const allCoachingEvidence = evidence.filter(e =>
    e.category === 'coaching' || e.category === 'leadership'
  );
  const iCoached = allCoachingEvidence.filter(e => e.direction === 'about-them').length;
  const theyCoached = allCoachingEvidence.filter(e => e.direction === 'about-me').length;
  const [coachingFilter, setCoachingFilter] = useState<string>('all');

  // Auto-update filter when person selected
  useEffect(() => {
    if (selectedPerson) {
      setCoachingFilter(selectedPerson.name);
    }
  }, [selectedPerson]);

  // Get current section's people
  const getCurrentPeople = () => {
    if (activeSection === 'team') return teamMembers;
    if (activeSection === 'leadership') return leadership;
    return peersAndStakeholders;
  };

  const currentPeople = getCurrentPeople();

  return (
    <div className="grid grid-cols-12 gap-6 h-full">
      <div className="col-span-12 lg:col-span-4 space-y-4">

        {/* Section Tabs */}
        <UnifiedCard variant="elevated">
          <div className="grid grid-cols-3 gap-2 mb-4">
            <button
              onClick={() => {
                setActiveSection('team');
                if (teamMembers.length > 0) setSelectedPerson(teamMembers[0]);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeSection === 'team'
                  ? 'text-white'
                  : isDark
                    ? 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              style={activeSection === 'team' ? { backgroundColor: colorScheme.accentHex } : {}}
            >
              <Users className="w-4 h-4" />
              <span>Team</span>
              <span className="text-xs opacity-70">({teamMembers.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveSection('leadership');
                if (leadership.length > 0) setSelectedPerson(leadership[0]);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeSection === 'leadership'
                  ? 'text-white'
                  : isDark
                    ? 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              style={activeSection === 'leadership' ? { backgroundColor: colorScheme.accentHex } : {}}
            >
              <Crown className="w-4 h-4" />
              <span>Leadership</span>
              <span className="text-xs opacity-70">({leadership.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveSection('peers');
                if (peersAndStakeholders.length > 0) setSelectedPerson(peersAndStakeholders[0]);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeSection === 'peers'
                  ? 'text-white'
                  : isDark
                    ? 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              style={activeSection === 'peers' ? { backgroundColor: colorScheme.accentHex } : {}}
            >
              <Handshake className="w-4 h-4" />
              <span>Peers</span>
              <span className="text-xs opacity-70">({peersAndStakeholders.length})</span>
            </button>
          </div>

          <PersonList
            people={currentPeople}
            selectedPerson={selectedPerson}
            onSelect={setSelectedPerson}
            evidence={evidence}
            isDark={isDark}
            isVibrantMode={isVibrantMode}
            sectionType={activeSection}
            accentHex={colorScheme.accentHex}
          />
        </UnifiedCard>

        {/* COACHING SUMMARY - Only show for team section */}
        {activeSection === 'team' && (
          <div
            className="cursor-pointer hover:bg-slate-700/20 rounded-xl"
            onClick={(e) => {
              if ((e.target as HTMLElement).tagName !== 'SELECT') {
                setExpandedCoaching(!expandedCoaching);
              }
            }}
          >
            <UnifiedCard variant="elevated">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Coaching Summary
                  </h4>
                  {coachingFilter !== 'all' && (
                    <div className="text-xs mt-1" style={{ color: colorScheme.accentHex }}>
                      Filtered: {coachingFilter.split(' ')[0]}
                    </div>
                  )}
                </div>
                <span className="text-xl">{expandedCoaching ? '▼' : '▶'}</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Total</span>
                  <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {allCoachingEvidence.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>I coached team</span>
                  <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {iCoached}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>They coached me</span>
                  <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {theyCoached}
                  </span>
                </div>
              </div>

              {expandedCoaching && (
                <div className="mt-4 pt-4 border-t border-slate-700/50">
                  <div className="mb-3">
                    <label className={`text-xs font-semibold mb-1 block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      Filter by person:
                    </label>
                    <select
                      value={coachingFilter}
                      onChange={(e) => {
                        e.stopPropagation();
                        setCoachingFilter(e.target.value);
                      }}
                      className={`w-full p-2 rounded-lg text-sm ${isDark ? 'bg-slate-700 text-slate-200 border border-slate-600' : 'bg-white text-slate-800 border border-slate-300'}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <option value="all">All Team Members</option>
                      {teamMembers.map(p => (
                        <option key={p.name} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="max-h-96 overflow-y-auto space-y-3">
                    <div>
                      <h5 className="font-semibold text-sm mb-2">
                        I Coached {coachingFilter === 'all' ? 'Team' : coachingFilter.split(' ')[0]} ({
                          coachingFilter === 'all'
                            ? iCoached
                            : allCoachingEvidence.filter(e =>
                              e.direction === 'about-them' &&
                              (e.subject === coachingFilter || e.person === coachingFilter)
                            ).length
                        }):
                      </h5>
                      {allCoachingEvidence
                        .filter(e => e.direction === 'about-them')
                        .filter(e => coachingFilter === 'all' || e.subject === coachingFilter || e.person === coachingFilter)
                        .slice(0, 50)
                        .map(m => (
                          <div key={m.id} className={`text-xs p-2 rounded mb-1 ${isDark ? 'bg-slate-800/30' : 'bg-slate-100'}`}>
                            <div className="font-medium">{m.title}</div>
                            <div className="text-slate-500">{m.subject || m.person} - {new Date(m.date).toLocaleDateString()}</div>
                          </div>
                        ))
                      }
                    </div>
                    <div>
                      <h5 className="font-semibold text-sm mb-2">
                        {coachingFilter === 'all' ? 'Team' : coachingFilter.split(' ')[0]} Coached Me ({
                          coachingFilter === 'all'
                            ? theyCoached
                            : allCoachingEvidence.filter(e =>
                              e.direction === 'about-me' &&
                              (e.subject === coachingFilter || e.person === coachingFilter)
                            ).length
                        }):
                      </h5>
                      {allCoachingEvidence
                        .filter(e => e.direction === 'about-me')
                        .filter(e => coachingFilter === 'all' || e.subject === coachingFilter || e.person === coachingFilter)
                        .slice(0, 50)
                        .map(m => (
                          <div key={m.id} className={`text-xs p-2 rounded mb-1 ${isDark ? 'bg-slate-800/30' : 'bg-slate-100'}`}>
                            <div className="font-medium">{m.title}</div>
                            <div className="text-slate-500">{m.subject || m.person} - {new Date(m.date).toLocaleDateString()}</div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                </div>
              )}
            </UnifiedCard>
          </div>
        )}
      </div>

      <div className="col-span-12 lg:col-span-8">
        {selectedPerson ? (
          selectedPerson.category === 'team' ? (
            <TeamMemberDetailPanel
              person={selectedPerson}
              evidence={evidence}
              isDark={isDark}
              isVibrantMode={isVibrantMode}
            />
          ) : selectedPerson.category === 'leadership' ? (
            <LeadershipDetailPanel
              person={selectedPerson}
              evidence={evidence}
              isDark={isDark}
              isVibrantMode={isVibrantMode}
            />
          ) : (
            <PeerDetailPanel
              person={selectedPerson}
              evidence={evidence}
              isDark={isDark}
              isVibrantMode={isVibrantMode}
            />
          )
        ) : (
          <UnifiedCard variant="elevated">
            <div className="text-center py-12">
              <p className={`text-lg ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Select a person to view details
              </p>
            </div>
          </UnifiedCard>
        )}
      </div>
    </div>
  );
};

// Person List Component
const PersonList: React.FC<{
  people: Person[];
  selectedPerson: Person | null;
  onSelect: (person: Person) => void;
  evidence: Evidence[];
  isDark: boolean;
  isVibrantMode: boolean;
  sectionType: 'team' | 'leadership' | 'peers';
  accentHex: string;
}> = ({ people, selectedPerson, onSelect, evidence, isDark, isVibrantMode, sectionType, accentHex }) => {

  const getSectionTitle = () => {
    if (sectionType === 'team') return 'Team Members';
    if (sectionType === 'leadership') return 'Leadership';
    return 'Peers & Stakeholders';
  };

  return (
    <div>
      <h3 className={`text-base font-bold mb-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
        {getSectionTitle()}
      </h3>
      <div className="space-y-2">
        {people.map((person) => {
          const personEvidence = evidence.filter(e =>
            e.subject === person.name || e.person === person.name
          );
          const coachingCount = personEvidence.filter(e =>
            e.category === 'coaching' || e.category === 'leadership'
          ).length;

          const trafficLight = calculateTrafficLight(personEvidence);
          const isSelected = selectedPerson?.name === person.name;

          return (
            <button
              key={person.id}
              id={`person-${person.name}`}
              onClick={() => onSelect(person)}
              className={`w-full p-3 rounded-lg text-left transition-all ${isSelected
                  ? isDark ? 'bg-[#1a1f2e] border-[#2e3548]' : 'bg-white border-[#e2e8f0]'
                  : isDark
                    ? 'bg-slate-800/40 border border-slate-700/50 hover:bg-slate-700/40'
                    : 'bg-slate-50 border border-slate-200 hover:bg-slate-100'
                }`}
              style={{
                borderWidth: isSelected ? 1 : undefined,
                borderLeftWidth: isSelected ? 3 : undefined,
                borderLeftColor: isSelected ? accentHex : undefined,
                boxShadow: isSelected && isVibrantMode ? `0 0 15px ${accentHex}40` : undefined
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: isSelected ? accentHex : '#64748b' }} />
                  <span className={`font-semibold text-sm ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {person.name}
                  </span>
                </div>
                <span className="text-3xl">{trafficLight.emoji}</span>
              </div>

              <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {personEvidence.length} evidence • {coachingCount} coaching
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// TEAM MEMBER DETAIL PANEL (for direct reports)
const TeamMemberDetailPanel: React.FC<{
  person: Person;
  evidence: Evidence[];
  isDark: boolean;
  isVibrantMode: boolean;
}> = ({ person, evidence, isDark, isVibrantMode }) => {
  const { colorScheme } = useTheme();

  const personEvidence = evidence.filter(e =>
    e.subject === person.name || e.person === person.name
  );

  const techEvidence = personEvidence.filter(e => e.category === 'technical');
  const coachingEvidence = personEvidence.filter(e => e.category === 'coaching' || e.category === 'leadership');
  const deliveryEvidence = personEvidence.filter(e => e.category === 'delivery');
  const strategicEvidence = personEvidence.filter(e => e.category === 'strategic');

  const techTraffic = calculateTrafficLight(techEvidence);
  const leadTraffic = calculateTrafficLight(coachingEvidence);
  const delivTraffic = calculateTrafficLight(deliveryEvidence);
  const stratTraffic = calculateTrafficLight(strategicEvidence);
  const overallTraffic = calculateTrafficLight(personEvidence);

  const getTrafficColor = (status: string) => {
    if (status === 'strong') return getVibrantColor(statusColors.success, isVibrantMode);
    if (status === 'building') return getVibrantColor(statusColors.warning, isVibrantMode);
    return getVibrantColor(statusColors.error, isVibrantMode);
  };

  const needs = determineTeamMemberNeeds(person, personEvidence);
  const prepNotes = generateTeamPrepNotes(person, personEvidence);

  return (
    <UnifiedCard variant="elevated" className="h-full overflow-y-auto">
      <div className="flex items-start justify-between mb-6 pb-4 border-b" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <div className="flex-1">
          <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            {person.name}
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {person.role || 'Team Member'} • Reports to Me
          </p>
        </div>
        <span className="text-5xl">{overallTraffic.emoji}</span>
      </div>

      <div className="mb-6">
        <div
          className="inline-block px-4 py-2 rounded-lg font-semibold text-sm"
          style={{
            backgroundColor: isDark
              ? `${getTrafficColor(overallTraffic.status)}20`
              : `${getTrafficColor(overallTraffic.status)}15`,
            color: getTrafficColor(overallTraffic.status),
            border: `1px solid ${getTrafficColor(overallTraffic.status)}40`
          }}
        >
          {overallTraffic.label.toUpperCase()}
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          PERFORMANCE:
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <TrafficLightPill label="Technical" traffic={techTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Leadership" traffic={leadTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Delivery" traffic={delivTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Strategic" traffic={stratTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          WHAT {person.name.split(' ')[0].toUpperCase()} NEEDS FROM ME:
        </h3>
        {needs.length > 0 ? (
          <div className="space-y-2">
            {needs.map((need, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg border ${isDark ? 'bg-slate-800/30 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}
              >
                <label className="flex items-start gap-3 cursor-pointer">
                   <input
                    type="checkbox"
                    className="mt-1 w-4 h-4 rounded border-2"
                    style={{ accentColor: colorScheme.accentHex }}
                  />
                  <div className="flex-1">
                    <div className={`font-medium text-sm ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {need.title}
                    </div>
                    {need.rationale && (
                      <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        → {need.rationale}
                      </div>
                    )}
                    {need.action && (
                      <div className="text-xs mt-1 font-medium" style={{ color: colorScheme.accentHex }}>
                        Action: {need.action}
                      </div>
                    )}
                  </div>
                </label>
              </div>
            ))}
          </div>
        ) : (
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            No specific actions identified. Continue supporting their current momentum.
          </p>
        )}
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          NEXT 1:1 PREP:
        </h3>
        {prepNotes.length > 0 ? (
          <ul className="space-y-1">
            {prepNotes.map((note, index) => (
              <li key={index} className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                • {note}
              </li>
            ))}
          </ul>
        ) : (
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Review recent evidence and coaching moments
          </p>
        )}
      </div>

      <div className="flex gap-3 pt-4 border-t" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
        >
          Add Evidence
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<FileText className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
        >
          Add Coaching Note
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Calendar className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/execution-delivery/week-planner' }))}
        >
          Schedule 1:1
        </Button>
      </div>
    </UnifiedCard>
  );
};

// LEADERSHIP DETAIL PANEL (for directors, skip-levels)
const LeadershipDetailPanel: React.FC<{
  person: Person;
  evidence: Evidence[];
  isDark: boolean;
  isVibrantMode: boolean;
}> = ({ person, evidence, isDark, isVibrantMode }) => {

  const personEvidence = evidence.filter(e =>
    e.subject === person.name || e.person === person.name
  );

  const techEvidence = personEvidence.filter(e => e.category === 'technical');
  const strategicEvidence = personEvidence.filter(e => e.category === 'strategic');
  const deliveryEvidence = personEvidence.filter(e => e.category === 'delivery');

  const techTraffic = calculateTrafficLight(techEvidence);
  const stratTraffic = calculateTrafficLight(strategicEvidence);
  const delivTraffic = calculateTrafficLight(deliveryEvidence);
  const overallTraffic = calculateTrafficLight(personEvidence);

  const getTrafficColor = (status: string) => {
    if (status === 'strong') return getVibrantColor(statusColors.success, isVibrantMode);
    if (status === 'building') return getVibrantColor(statusColors.warning, isVibrantMode);
    return getVibrantColor(statusColors.error, isVibrantMode);
  };

  return (
    <UnifiedCard variant="elevated" className="h-full overflow-y-auto">
      <div className="flex items-start justify-between mb-6 pb-4 border-b" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <div className="flex-1">
          <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            {person.name}
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {person.role || 'Leadership'} • I Report To
          </p>
        </div>
        <span className="text-5xl">{overallTraffic.emoji}</span>
      </div>

      <div className="mb-6">
        <div
          className="inline-block px-4 py-2 rounded-lg font-semibold text-sm"
          style={{
            backgroundColor: isDark
              ? `${getTrafficColor(overallTraffic.status)}20`
              : `${getTrafficColor(overallTraffic.status)}15`,
            color: getTrafficColor(overallTraffic.status),
            border: `1px solid ${getTrafficColor(overallTraffic.status)}40`
          }}
        >
          {overallTraffic.label.toUpperCase()}
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          MY EVIDENCE WITH {person.name.split(' ')[0].toUpperCase()}:
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <TrafficLightPill label="Technical" traffic={techTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Strategic" traffic={stratTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Delivery" traffic={delivTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          WHAT {person.name.split(' ')[0].toUpperCase()} NEEDS FROM ME:
        </h3>
        <div className="space-y-2">
          <div className={`p-3 rounded-lg ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Regular updates on team progress and deliverables
            </p>
          </div>
          <div className={`p-3 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Proactive flagging of risks and blockers
            </p>
          </div>
          <div className={`p-3 rounded-lg ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Strategic thinking and recommendations
            </p>
          </div>
          <div className={`p-3 rounded-lg ${isDark ? 'bg-orange-500/10' : 'bg-orange-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Technical credibility through hands-on work
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          NEXT 1:1 PREP:
        </h3>
        <ul className="space-y-1">
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Team deliverables update and progress
          </li>
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Risk/blocker transparency
          </li>
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Strategic observations or questions
          </li>
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Technical work showcase
          </li>
        </ul>
      </div>

      <div className="flex gap-3 pt-4 border-t" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
        >
          Add Evidence
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Calendar className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/execution-delivery/week-planner' }))}
        >
          Schedule 1:1
        </Button>
      </div>
    </UnifiedCard>
  );
};

// PEER DETAIL PANEL (for peers and stakeholders)
const PeerDetailPanel: React.FC<{
  person: Person;
  evidence: Evidence[];
  isDark: boolean;
  isVibrantMode: boolean;
}> = ({ person, evidence, isDark, isVibrantMode }) => {

  const personEvidence = evidence.filter(e =>
    e.subject === person.name || e.person === person.name
  );

  const techEvidence = personEvidence.filter(e => e.category === 'technical');
  const strategicEvidence = personEvidence.filter(e => e.category === 'strategic');
  const collaborationEvidence = personEvidence.filter(e =>
    e.category === 'delivery' || e.description.toLowerCase().includes('collaboration')
  );

  const techTraffic = calculateTrafficLight(techEvidence);
  const stratTraffic = calculateTrafficLight(strategicEvidence);
  const collabTraffic = calculateTrafficLight(collaborationEvidence);
  const overallTraffic = calculateTrafficLight(personEvidence);

  const getTrafficColor = (status: string) => {
    if (status === 'strong') return getVibrantColor(statusColors.success, isVibrantMode);
    if (status === 'building') return getVibrantColor(statusColors.warning, isVibrantMode);
    return getVibrantColor(statusColors.error, isVibrantMode);
  };

  return (
    <UnifiedCard variant="elevated" className="h-full overflow-y-auto">
      <div className="flex items-start justify-between mb-6 pb-4 border-b" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <div className="flex-1">
          <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            {person.name}
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {person.role || 'Peer'} • Collaborative Relationship
          </p>
        </div>
        <span className="text-5xl">{overallTraffic.emoji}</span>
      </div>

      <div className="mb-6">
        <div
          className="inline-block px-4 py-2 rounded-lg font-semibold text-sm"
          style={{
            backgroundColor: isDark
              ? `${getTrafficColor(overallTraffic.status)}20`
              : `${getTrafficColor(overallTraffic.status)}15`,
            color: getTrafficColor(overallTraffic.status),
            border: `1px solid ${getTrafficColor(overallTraffic.status)}40`
          }}
        >
          {overallTraffic.label.toUpperCase()}
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          COLLABORATION AREAS:
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <TrafficLightPill label="Technical" traffic={techTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Strategic" traffic={stratTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
          <TrafficLightPill label="Projects" traffic={collabTraffic} isDark={isDark} isVibrantMode={isVibrantMode} />
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          COLLABORATION FOCUS:
        </h3>
        <div className="space-y-2">
          <div className={`p-3 rounded-lg ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              🔧 Technical knowledge sharing and expertise exchange
            </p>
          </div>
          <div className={`p-3 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              🎯 Cross-team project collaboration
            </p>
          </div>
          <div className={`p-3 rounded-lg ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              💡 Strategic alignment and mutual support
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h3 className={`text-base font-semibold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
          NEXT SYNC PREP:
        </h3>
        <ul className="space-y-1">
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Review recent collaborative work
          </li>
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Identify mutual support opportunities
          </li>
          <li className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            • Share knowledge or resources
          </li>
        </ul>
      </div>

      <div className="flex gap-3 pt-4 border-t" style={{
        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'
      }}>
        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/ai-tools/evidence-portfolio' }))}
        >
          Add Evidence
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Calendar className="w-4 h-4" />}
          onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: '/execution-delivery/week-planner' }))}
        >
          Schedule Sync
        </Button>
      </div>
    </UnifiedCard>
  );
};

const TrafficLightPill: React.FC<{
  label: string;
  traffic: any;
  isDark: boolean;
  isVibrantMode: boolean;
}> = ({ label, traffic, isDark, isVibrantMode }) => {

  const getTrafficColor = (status: string) => {
    if (status === 'strong') return getVibrantColor(statusColors.success, isVibrantMode);
    if (status === 'building') return getVibrantColor(statusColors.warning, isVibrantMode);
    return getVibrantColor(statusColors.error, isVibrantMode);
  };

  const bgColor = isDark
    ? `${getTrafficColor(traffic.status)}20`
    : `${getTrafficColor(traffic.status)}15`;

  return (
    <div
      className="text-center p-3 rounded-lg border"
      style={{
        backgroundColor: bgColor,
        borderColor: `${getTrafficColor(traffic.status)}40`
      }}
    >
      <div className="text-3xl mb-1">{traffic.emoji}</div>
      <div
        className="text-xs font-semibold"
        style={{ color: getTrafficColor(traffic.status) }}
      >
        {label}
      </div>
    </div>
  );
};

function determineTeamMemberNeeds(person: Person, evidence: Evidence[]): Array<{
  title: string;
  rationale?: string;
  action?: string;
}> {
  const needs: Array<{ title: string; rationale?: string; action?: string }> = [];

  const hasHighPriorityWork = evidence.filter(e => e.priority === 'high').length >= 3;
  const needsVisibility = evidence.some(e =>
    e.description.toLowerCase().includes('visibility') ||
    e.description.toLowerCase().includes('exposure') ||
    e.description.toLowerCase().includes('public')
  );
  const recentWins = evidence.filter(e => {
    const daysSince = (new Date().getTime() - new Date(e.date).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince <= 14 && (e.category === 'delivery' || e.priority === 'high');
  });

  const isStaffTrack = person.role?.toLowerCase().includes('senior');
  const isIntermediateTrack = person.role?.toLowerCase().includes('intermediate');

  if (needsVisibility || (isStaffTrack && hasHighPriorityWork)) {
    needs.push({
      title: 'Public leadership opportunity',
      rationale: isStaffTrack
        ? 'Staff/Senior progression requires visible leadership'
        : 'Building confidence through exposure',
      action: 'Schedule presentation or demo opportunity'
    });
  }

  if (isStaffTrack || isIntermediateTrack) {
    needs.push({
      title: 'Next-level architecture project',
      rationale: 'Technical depth growth path',
      action: 'Identify suitable complex project'
    });
  }

  if (recentWins.length >= 2) {
    needs.push({
      title: 'Recognition for recent achievements',
      rationale: `${recentWins.length} significant accomplishments in last 2 weeks`,
      action: 'Create evidence and share with leadership'
    });
  }

  return needs;
}

function generateTeamPrepNotes(person: Person, evidence: Evidence[]): string[] {
  const notes: string[] = [];

  const recentEvidence = evidence
    .filter(e => {
      const daysSince = (new Date().getTime() - new Date(e.date).getTime()) / (1000 * 60 * 60 * 24);
      return daysSince <= 30;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  if (recentEvidence.length > 0) {
    notes.push(`Discuss recent work: ${recentEvidence[0].title}`);
  }

  if (person.role) {
    notes.push(`Review progression toward next level`);
  }

  const needsVisibility = evidence.some(e =>
    e.description.toLowerCase().includes('visibility')
  );
  if (needsVisibility) {
    notes.push('Identify visibility opportunities');
  }

  return notes;
}

export default TalentDevelopment;