// src/components/PrivacyControls.tsx
// v3.0 - Clean, minimal redesign

import { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, Shield, Users, Target, Crown, Handshake } from 'lucide-react';
import { Person, PersonColor } from '../types';
import { useTheme } from '../context/ThemeContext';

interface PrivacySettings {
  enabled: boolean;
  visiblePeople: string[];
  presentingTo?: string;
  hideEvidenceForHidden: boolean;
}

interface PrivacyControlsProps {
  people: Person[];
  onSettingsChange: (settings: PrivacySettings) => void;
  getPersonColor: (person: Person) => PersonColor;
}

const STORAGE_KEY = 'compass-privacy-v1';

const PrivacyControls = ({ people, onSettingsChange, getPersonColor }: PrivacyControlsProps) => {
  const { isDark, colorScheme } = useTheme();

  const [settings, setSettings] = useState<PrivacySettings>({
    enabled: false,
    visiblePeople: people.map(p => p.name),
    presentingTo: undefined,
    hideEvidenceForHidden: true
  });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSettings(parsed);
        onSettingsChange(parsed);
      } catch (error) {
        console.error('Failed to load privacy settings:', error);
      }
    }
  }, []);

  const updateSettings = (newSettings: PrivacySettings) => {
    setSettings(newSettings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
    onSettingsChange(newSettings);
  };

  const togglePrivacyMode = () => {
    updateSettings({ ...settings, enabled: !settings.enabled, presentingTo: undefined });
  };

  const togglePersonVisibility = (personName: string) => {
    const newVisible = settings.visiblePeople.includes(personName)
      ? settings.visiblePeople.filter(n => n !== personName)
      : [...settings.visiblePeople, personName];
    updateSettings({ ...settings, visiblePeople: newVisible, presentingTo: undefined });
  };

  const selectAllPeople = () => updateSettings({ ...settings, visiblePeople: people.map(p => p.name), presentingTo: undefined });
  const deselectAllPeople = () => updateSettings({ ...settings, visiblePeople: [], presentingTo: undefined });

  const setPresentationMode = (personName: string) => {
    if (personName === '') {
      updateSettings({ ...settings, visiblePeople: people.map(p => p.name), presentingTo: undefined });
    } else {
      updateSettings({ ...settings, visiblePeople: [personName], presentingTo: personName });
    }
  };

  const toggleHideEvidence = () => updateSettings({ ...settings, hideEvidenceForHidden: !settings.hideEvidenceForHidden });

  const firstLeader = people.find(p => p.category === 'leadership')?.name;
  const hiddenCount = people.length - settings.visiblePeople.length;

  const groupedPeople: Record<string, Person[]> = {
    leadership: people.filter(p => p.category === 'leadership'),
    team: people.filter(p => p.category === 'team'),
    peers: people.filter(p => p.category === 'peers'),
    stakeholders: people.filter(p => p.category === 'stakeholders')
  };

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200/70';
  const dividerCls = isDark ? 'border-slate-700/50' : 'border-slate-100';

  return (
    <div className="space-y-4 max-w-2xl">

      {/* Privacy toggle header */}
      <div className={`rounded-xl border px-5 py-4 ${surfaceCls}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              settings.enabled ? 'bg-purple-500/20' : isDark ? 'bg-slate-700' : 'bg-slate-100'
            }`}>
              <Shield className={`w-4 h-4 ${settings.enabled ? 'text-purple-400' : isDark ? 'text-slate-400' : 'text-slate-500'}`} />
            </div>
            <div>
              <p className={`font-semibold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Privacy Mode</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {settings.enabled
                  ? settings.presentingTo
                    ? `Presenting to ${settings.presentingTo}`
                    : `${hiddenCount} ${hiddenCount === 1 ? 'person' : 'people'} hidden`
                  : 'All data visible'}
              </p>
            </div>
          </div>

          {/* Toggle switch */}
          <button
            onClick={togglePrivacyMode}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
              settings.enabled ? 'bg-purple-500' : isDark ? 'bg-slate-600' : 'bg-slate-300'
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              settings.enabled ? 'translate-x-6' : 'translate-x-1'
            }`} />
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className={`rounded-xl border ${surfaceCls}`}>
        <div className={`px-5 py-3 border-b ${dividerCls}`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Quick Presets</p>
        </div>
        <div className="px-5 py-3 flex flex-wrap gap-2">
          <button
            onClick={() => setPresentationMode('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              !settings.presentingTo && settings.visiblePeople.length === people.length
                ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                : isDark
                  ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                  : 'border-slate-200 text-slate-600 hover:border-slate-400'
            }`}
          >
            Full View
          </button>

          {firstLeader && (
            <button
              onClick={() => setPresentationMode(firstLeader)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                settings.presentingTo === firstLeader
                  ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                  : isDark
                    ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                    : 'border-slate-200 text-slate-600 hover:border-slate-400'
              }`}
            >
              Present to {firstLeader.split(' ')[0]}
            </button>
          )}

          <button
            onClick={() => updateSettings({ ...settings, visiblePeople: groupedPeople.team.map(p => p.name), presentingTo: undefined })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              isDark ? 'border-slate-700 text-slate-300 hover:border-slate-500' : 'border-slate-200 text-slate-600 hover:border-slate-400'
            }`}
          >
            Team Only
          </button>

          <select
            value={settings.presentingTo || ''}
            onChange={(e) => setPresentationMode(e.target.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
            }`}
          >
            <option value="">Present to...</option>
            {people.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {/* Per-person visibility */}
      <div className={`rounded-xl border ${surfaceCls}`}>
        <div className={`px-5 py-3 border-b flex items-center justify-between ${dividerCls}`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Visible People</p>
          <div className="flex gap-2">
            <button
              onClick={selectAllPeople}
              className={`text-xs px-2.5 py-1 rounded font-medium transition-all ${
                isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              All
            </button>
            <span className={`text-xs ${isDark ? 'text-slate-600' : 'text-slate-300'}`}>·</span>
            <button
              onClick={deselectAllPeople}
              className={`text-xs px-2.5 py-1 rounded font-medium transition-all ${
                isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              None
            </button>
          </div>
        </div>

        <div className="divide-y" style={{ borderColor: isDark ? 'rgba(51,65,85,0.3)' : 'rgba(241,245,249,1)' }}>
          {Object.entries(groupedPeople).map(([category, peopleList]) => {
            if (peopleList.length === 0) return null;
            const CategoryIcon = category === 'leadership' ? Crown : category === 'peers' ? Handshake : category === 'stakeholders' ? Target : Users;

            return (
              <div key={category}>
                <div className={`px-5 py-2 flex items-center gap-1.5 ${isDark ? 'bg-slate-900/30' : 'bg-slate-50/80'}`}>
                  <CategoryIcon className={`w-3 h-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <span className={`text-xs font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </span>
                </div>
                {peopleList.map(person => {
                  const isVisible = settings.visiblePeople.includes(person.name);
                  const colors = getPersonColor(person);
                  return (
                    <div
                      key={person.id}
                      className={`flex items-center justify-between px-5 py-2.5 transition-all ${
                        isDark ? 'hover:bg-slate-700/30' : 'hover:bg-slate-50'
                      } ${!isVisible ? 'opacity-45' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: colors.hex }} />
                        <div>
                          <span className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{person.name}</span>
                          <span className={`text-xs ml-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{person.role}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => togglePersonVisibility(person.name)}
                        className={`p-1.5 rounded-lg transition-all focus:outline-none ${
                          isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-400'
                        }`}
                      >
                        {isVisible
                          ? <Eye className="w-3.5 h-3.5" style={{ color: colors.hex }} />
                          : <EyeOff className="w-3.5 h-3.5" />
                        }
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Options */}
      <div className={`rounded-xl border ${surfaceCls}`}>
        <div className={`px-5 py-3 border-b ${dividerCls}`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Options</p>
        </div>
        <label className={`flex items-center justify-between px-5 py-3.5 cursor-pointer transition-all ${isDark ? 'hover:bg-slate-700/30' : 'hover:bg-slate-50'}`}>
          <div>
            <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Hide evidence for hidden people</p>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Removes evidence about hidden people from Evidence Portfolio</p>
          </div>
          <button
            onClick={toggleHideEvidence}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none flex-shrink-0 ml-4 ${
              settings.hideEvidenceForHidden
                ? 'bg-purple-500'
                : isDark ? 'bg-slate-600' : 'bg-slate-300'
            }`}
          >
            <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
              settings.hideEvidenceForHidden ? 'translate-x-5' : 'translate-x-1'
            }`} />
          </button>
        </label>
      </div>

    </div>
  );
};

export default PrivacyControls;
