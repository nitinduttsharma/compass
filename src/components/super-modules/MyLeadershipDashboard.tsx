// src/components/super-modules/MyLeadershipDashboard.tsx
// v2.2.0 UPDATE - Platform Knowledge moved to AI Tools
// 4 tabs → 3 tabs: Command Center, Talent Development, My Profile

import React, { useState, useEffect } from 'react';
import { BarChart3, Users, Target, ClipboardList } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { dataManager } from '../../services/dataManager';
import { Person, Scores, PersonColor } from '../../types';
import CommandCenter from './CommandCenter';
import TalentDevelopment from './TalentDevelopment';
import MyProfileEnhanced from './MyProfileEnhanced';
import WeeklyDigest from '../WeeklyDigest';
import Breadcrumb from '../Breadcrumb';
import { getSubTabOrder, onLayoutChange } from '../../services/layoutPreferences';

type SectionId = 'command' | 'talent' | 'profile' | 'digest';

interface MyLeadershipDashboardProps {
  people: Person[];
  scores: Scores;
  evidenceData: {
    total: number;
    technical: number;
    coaching: number;
    strategic: number;
    delivery: number;
  };
  onScoreUpdate: (scores: Scores) => void;
  getDailyActions: () => any[];
  getPersonColor: (person: Person | undefined) => PersonColor;
  peopleVersion: number;
  onUpdate: () => void;
  privacySettings: any;
}

const MyLeadershipDashboard: React.FC<MyLeadershipDashboardProps> = (props) => {
  const { isDark, colorScheme } = useTheme();
  const [activeSection, setActiveSection] = useState<SectionId>('command');
  const [subTabOrder, setSubTabOrder] = useState<SectionId[]>([]);

  useEffect(() => {
    loadTabOrder();

    const unsubscribe = onLayoutChange(() => {
      loadTabOrder();
    });

    return unsubscribe;
  }, []);

  const loadTabOrder = () => {
    setSubTabOrder(['command', 'talent', 'profile', 'digest']);
  };

  const handleNavigateInternal = (path: string) => {
    // Handle navigation within the dashboard
    if (path.includes('/dashboard/talent')) {
      setActiveSection('talent');
    } else if (path.includes('/dashboard/profile')) {
      setActiveSection('profile');
    } else if (path.includes('/dashboard/command')) {
      setActiveSection('command');
    }
  };

  const getSectionName = (id: SectionId): string => {
    switch (id) {
      case 'command': return 'Command Center';
      case 'talent': return 'Talent Development';
      case 'profile': return 'My Profile';
      case 'digest': return 'Weekly Digest';
      default: return '';
    }
  };

  const getSectionIcon = (id: SectionId): React.ReactNode => {
    const iconClass = 'w-4 h-4 flex-shrink-0';
    switch (id) {
      case 'command': return <BarChart3 className={iconClass} />;
      case 'talent':  return <Users className={iconClass} />;
      case 'profile': return <Target className={iconClass} />;
      case 'digest':  return <ClipboardList className={iconClass} />;
      default:        return null;
    }
  };

  const getSectionContent = () => {
    switch (activeSection) {
      case 'command':
        return <CommandCenter people={props.people} onNavigate={handleNavigateInternal} />;
      case 'talent':
        return <TalentDevelopment people={props.people} />;
      case 'profile':
        return <MyProfileEnhanced people={props.people} />;
      case 'digest':
        return <WeeklyDigest people={props.people} onUpdate={props.onUpdate} />;
      default:
        return null;
    }
  };

  const orderedSections: SectionId[] = ['command', 'talent', 'profile', 'digest'];

  return (
    <div className="h-full flex flex-col px-6 py-4">
      {/* Breadcrumb */}
      <div className="mb-4">
        <Breadcrumb
          items={[
            { label: 'My Leadership Dashboard' },
            { label: getSectionName(activeSection) }
          ]}
        />
      </div>

      {/* Tab Navigation — underline style */}
      <div className={`flex border-b ${isDark ? 'border-[#2e3548]' : 'border-[#e2e8f0]'} -mt-1`}>
        {orderedSections.map((sectionId) => {
          const isActive = activeSection === sectionId;
          return (
            <button
              key={sectionId}
              onClick={() => setActiveSection(sectionId)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm whitespace-nowrap transition-colors duration-150 border-b-2 -mb-px ${
                isActive
                  ? `border-[${colorScheme.accentHex}]`
                  : 'border-transparent'
              } ${
                isActive
                  ? `font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`
                  : `font-medium ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'}`
              }`}
              style={isActive ? { borderBottomColor: colorScheme.accentHex, color: colorScheme.accentHex } : undefined}
            >
              {getSectionIcon(sectionId)}
              <span>{getSectionName(sectionId)}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div key={activeSection} className="flex-1 overflow-y-auto animate-fade-in">
        {getSectionContent()}
      </div>
    </div>
  );
};

export default MyLeadershipDashboard;