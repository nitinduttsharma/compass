// src/components/super-modules/ExecutionDelivery.tsx
// v1.10.0 - OPERATIONAL MASTERY ADDED: New Operational Routine tab

import { useState, useEffect } from 'react';
import { Zap, Calendar, Target, Settings } from 'lucide-react';
import { Person } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { getSubTabOrder, onLayoutChange, layoutPreferences } from '../../services/layoutPreferences';
import { categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import DailyActions from '../DailyActions';
import WeekPlanner from '../WeekPlanner';
import RoadmapDashboard from '../RoadmapDashboard';
import OperationalMastery from '../OperationalMastery'; // ← NEW IMPORT

interface ExecutionDeliveryProps {
  people: Person[];
  onUpdate: () => void;
  peopleVersion: number;
  getDailyActions: () => any[];
}

const ALL_SUB_TABS = [
  { id: 'daily', label: 'Daily Actions', icon: Zap },
  { id: 'week', label: 'Week Planner', icon: Calendar },
  { id: 'operational', label: 'Operational Routine', icon: Settings }, // ← NEW TAB
  { id: 'roadmap', label: 'Roadmap', icon: Target }
];

const ExecutionDelivery = ({ people, onUpdate, peopleVersion, getDailyActions }: ExecutionDeliveryProps) => {
  const { isDark, colorScheme, isVibrantMode } = useTheme();
  const [subTabOrder, setSubTabOrder] = useState<string[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'daily' | 'week' | 'operational' | 'roadmap'>('daily');

  useEffect(() => {
    return () => {};
  }, []);

  useEffect(() => {
    const loadOrder = async () => {
      const savedOrder = await getSubTabOrder('execution');

      // 🔧 AUTO-FIX: Ensure operational tab is in the order
      let finalOrder = savedOrder;

      if (!savedOrder.includes('operational')) {
        const weekIndex = savedOrder.indexOf('week');
        if (weekIndex >= 0) {
          finalOrder = [
            ...savedOrder.slice(0, weekIndex + 1),
            'operational',
            ...savedOrder.slice(weekIndex + 1)
          ];
        } else {
          finalOrder = [...savedOrder, 'operational'];
        }

        // Save the fixed order back to preferences
        const currentPrefs = await layoutPreferences.get();
        currentPrefs.subTabOrder.execution = finalOrder;
        await layoutPreferences.save(currentPrefs);
      }

      setSubTabOrder(finalOrder);
      if (finalOrder.length > 0) setActiveSubTab(finalOrder[0] as 'daily' | 'week' | 'operational' | 'roadmap');
    };
    loadOrder();
    const unsubscribe = onLayoutChange(loadOrder);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleSubRoute = (event: Event) => {
      const customEvent = event as CustomEvent;
      const path = customEvent.detail as string;

      if (path.includes('roadmap')) {
        setActiveSubTab('roadmap');
      } else if (path.includes('actions')) {
        setActiveSubTab('daily');
      } else if (path.includes('week')) {
        setActiveSubTab('week');
      } else if (path.includes('operational')) {
        setActiveSubTab('operational');
      }
    };

    window.addEventListener('sub-route', handleSubRoute);
    return () => window.removeEventListener('sub-route', handleSubRoute);
  }, []);

  const orderedSubTabs = subTabOrder.length > 0
    ? subTabOrder.map(id => ALL_SUB_TABS.find(tab => tab.id === id)).filter(Boolean)
    : ALL_SUB_TABS;

  return (
    <div className="h-full flex flex-col px-6 py-4">
      {/* Sub-Tab Navigation — underline style */}
      <div className={`flex gap-0 border-b ${isDark ? 'border-[#2e3548]' : 'border-[#e2e8f0]'} mb-4 flex-shrink-0`}>
        {orderedSubTabs.map((tab) => {
          if (!tab) return null;
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as 'daily' | 'week' | 'operational' | 'roadmap')}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all duration-150 -mb-px ${
                isActive
                  ? isDark ? 'text-slate-100' : 'text-slate-900'
                  : isDark ? 'text-slate-500 hover:text-slate-300 border-transparent' : 'text-slate-400 hover:text-slate-600 border-transparent'
              }`}
              style={isActive ? { borderBottomColor: colorScheme.accentHex, color: colorScheme.accentHex } : {}}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <div key={activeSubTab} className="flex-1 overflow-y-auto animate-fade-in">
        {activeSubTab === 'daily' && <DailyActions key={`daily-${peopleVersion}`} people={people} />}
        {activeSubTab === 'week' && <WeekPlanner dailyActions={getDailyActions()} />}
        {activeSubTab === 'operational' && <OperationalMastery />} {/* ← NEW COMPONENT */}
        {activeSubTab === 'roadmap' && <RoadmapDashboard key={`roadmap-${peopleVersion}`} people={people} onUpdate={onUpdate} />}
      </div>
    </div>
  );
};

export default ExecutionDelivery;