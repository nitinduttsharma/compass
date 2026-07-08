// src/components/super-modules/SystemSettings.tsx
// v2.1 - COMPLETE with universal vibrant mode support

import { useState, useEffect } from 'react';
import { Settings, Download, GitBranch, Shield, Layout, GripVertical } from 'lucide-react';
import { Person, PersonColor } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { getSubTabOrder, onLayoutChange } from '../../services/layoutPreferences';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import Breadcrumb from '../Breadcrumb';
import PrivacyControls from '../PrivacyControls';
import CustomizeLayout from '../CustomizeLayout';
import ExportBackup from '../ExportBackup';
import GitLabSync from '../GitLabSync';
import { VibrantColorToggle } from '../settings/VibrantColorToggle';


interface PrivacySettings {
  enabled: boolean;
  visiblePeople: string[];
  presentingTo?: string;
  hideEvidenceForHidden: boolean;
}

interface SystemSettingsProps {
  people: Person[];
  onSavePeople: (people: Person[]) => void;
  onDeletePerson: (id: string) => void;
  getPersonColor: (person: Person) => PersonColor;
  availableColors: PersonColor[];
  getUsedColors: () => string[];
  suggestNextColor: () => string;
  getRelationshipTypeOptions: (category: string) => Array<{ value: string; label: string }>;
  peopleVersion: number;
  onUpdate?: () => void;
  privacySettings?: PrivacySettings;
  onPrivacySettingsChange?: (settings: PrivacySettings) => void;
}

type SubTabId = 'people' | 'privacy' | 'layout' | 'export' | 'gitlab';

const ALL_SUB_TABS = [
  { id: 'people' as SubTabId, label: 'People Management', icon: Settings },
  { id: 'privacy' as SubTabId, label: 'Privacy & Demo Mode', icon: Shield },
  { id: 'layout' as SubTabId, label: 'Customize Layout', icon: Layout },
  { id: 'export' as SubTabId, label: 'Export & Backup', icon: Download },
  { id: 'gitlab' as SubTabId, label: 'GitLab Sync', icon: GitBranch }
];

const RELATIONSHIP_WEIGHTS: { [key: string]: number } = {
  'direct-manager': 100,
  'direct-report': 100,
  'direct-peer': 85,
  'skip-level': 75,
  'indirect-peer': 60,
  'stakeholder': 50,
  'leadership-peer': 40
};

const SystemSettings = ({
  people,
  onSavePeople,
  onDeletePerson,
  getPersonColor,
  availableColors,
  getUsedColors,
  suggestNextColor,
  getRelationshipTypeOptions,
  peopleVersion,
  onUpdate,
  privacySettings,
  onPrivacySettingsChange
}: SystemSettingsProps) => {

  const { isDark, colorScheme, isVibrantMode } = useTheme();
  const [subTabOrder, setSubTabOrder] = useState<string[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('people');
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [draggedPerson, setDraggedPerson] = useState<Person | null>(null);

  useEffect(() => {
    const loadOrder = async () => {
      const order = await getSubTabOrder('system');
      setSubTabOrder(order);
      if (order.length > 0) {
        setActiveSubTab(order[0] as SubTabId);
      }
    };

    loadOrder();
    const unsubscribe = onLayoutChange(loadOrder);
    return unsubscribe;
  }, []);

  const handleAddPerson = () => {
    const suggestedColor = suggestNextColor();
    const newPerson: Person = {
      id: `person-${Date.now()}`,
      name: 'New Person',
      role: 'Enter Role',
      category: 'team',
      relationshipType: 'direct-report',
      relationshipWeight: 100,
      reportsTo: 'Nitin Dutt Sharma',
      score: 50,
      trend: 'stable',
      lastInteraction: 'Just added',
      trustSignals: 0,
      googleDocUrl: '',
      oneNoteUrl: '',
      meetingPattern: '',
      colorName: suggestedColor
    };
    setEditingPerson(newPerson);
  };

  const handleSavePerson = () => {
    if (!editingPerson) return;

    const existingIndex = people.findIndex(p => p.id === editingPerson.id);
    let updated;

    if (existingIndex >= 0) {
      updated = [...people];
      updated[existingIndex] = editingPerson;
    } else {
      updated = [...people, editingPerson];
    }

    onSavePeople(updated);
    setEditingPerson(null);
  };

  const handleDragStart = (person: Person) => {
    setDraggedPerson(person);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetPerson: Person) => {
    if (!draggedPerson || draggedPerson.id === targetPerson.id) {
      setDraggedPerson(null);
      return;
    }

    const reordered = [...people];
    const draggedIndex = reordered.findIndex(p => p.id === draggedPerson.id);
    const targetIndex = reordered.findIndex(p => p.id === targetPerson.id);

    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, removed);

    const updated = reordered.map((p, index) => ({
      ...p,
      displayOrder: index
    }));

    onSavePeople(updated);
    setDraggedPerson(null);
  };

  const orderedSubTabs = subTabOrder.length > 0
    ? subTabOrder.map(id => ALL_SUB_TABS.find(tab => tab.id === id)).filter((tab): tab is { id: SubTabId; label: string; icon: any } => tab !== undefined)
    : ALL_SUB_TABS;

  const getBreadcrumbItems = () => {
    return [{ label: 'System & Settings', icon: '' }];
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className={`px-6 pt-4 pb-3 flex-shrink-0 border-b ${isDark ? 'border-[#2e3548]' : 'border-slate-200'}`}>
        <Breadcrumb items={getBreadcrumbItems()} />
      </div>

      {/* Body: sidebar + content */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar nav */}
        <div className={`w-56 flex-shrink-0 border-r flex flex-col gap-1 py-3 px-2 overflow-y-auto ${isDark ? 'border-[#2e3548] bg-slate-900/40' : 'border-slate-200 bg-slate-50/60'}`}>
          {orderedSubTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-smooth focus:outline-none ${
                  isActive
                    ? 'text-white shadow-md'
                    : isDark
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
                style={isActive ? { backgroundColor: colorScheme.accentHex } : {}}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content area */}
        <div key={activeSubTab} className="flex-1 overflow-y-auto px-6 py-5 animate-fade-in">
        {activeSubTab === 'people' && (
          <div className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl p-6 shadow-lg border glass-blur-md ${isDark ? 'border-slate-700/50' : 'border-slate-200/50'
            }`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className={`text-2xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>People Management</h2>
              <button
                onClick={handleAddPerson}
                className={`px-4 py-2.5 ${colorScheme.accent} text-white rounded-lg hover:opacity-90 flex items-center gap-2 font-semibold transition-smooth shadow-lg focus:ring-2 focus:ring-blue-500 focus:outline-none`}
              >
                <span className="text-lg">+</span>
                Add Person
              </button>
            </div>

            <div className="space-y-4">
              {people.map((person) => {
                const colors = getPersonColor(person);
                const vibrantHex = getVibrantColor(colors.hex, isVibrantMode);
                const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.5);

                return (
                  <div
                    key={person.id}
                    draggable
                    onDragStart={() => handleDragStart(person)}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(person)}
                    className={`p-4 rounded-xl transition-smooth cursor-move shadow-md hover:shadow-lg ${draggedPerson?.id === person.id ? 'opacity-50 scale-95' : ''
                      }`}
                    style={{
                      backgroundColor: isDark
                        ? `${vibrantHex}${Math.round(vibrantOpacity * 255).toString(16).padStart(2, '0')}`
                        : `${vibrantHex}${Math.round(vibrantOpacity * 0.8 * 255).toString(16).padStart(2, '0')}`,
                      border: `3px solid ${vibrantHex}`,
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      boxShadow: isVibrantMode
                        ? `0 8px 24px rgba(0,0,0,0.3), 0 0 25px ${vibrantHex}60`
                        : undefined
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <GripVertical className={`cursor-move w-5 h-5 flex-shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-400'}`} />
                        <div>
                          <h3 className={`font-bold text-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {person.name}
                          </h3>
                          <p className={`text-sm font-medium mt-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                            {person.role}
                          </p>
                          <p className={`text-xs mt-1.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                            {person.category} • {person.relationshipType || 'Not set'} • Score: {person.score}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingPerson(person)}
                          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-smooth shadow-md hover:shadow-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => onDeletePerson(person.id)}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-smooth shadow-md hover:shadow-lg"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {editingPerson && (
              <div
                className="fixed inset-0 bg-black/70 flex items-center justify-center p-8 z-50"
                style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
              >
                <div className={`${isDark ? 'bg-slate-800/95' : 'bg-white/95'} rounded-xl p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto border ${isDark ? 'border-slate-700/40' : 'border-slate-200/60'
                  }`}>
                  <h3 className={`text-2xl font-bold mb-6 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    {people.find(p => p.id === editingPerson.id) ? 'Edit Person' : 'Add New Person'}
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Name *</label>
                      <input
                        type="text"
                        value={editingPerson.name}
                        onChange={(e) => setEditingPerson({ ...editingPerson, name: e.target.value })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      />
                    </div>

                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Role *</label>
                      <input
                        type="text"
                        value={editingPerson.role}
                        onChange={(e) => setEditingPerson({ ...editingPerson, role: e.target.value })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Category *</label>
                      <select
                        value={editingPerson.category}
                        onChange={(e) => setEditingPerson({
                          ...editingPerson,
                          category: e.target.value as any,
                          relationshipType: undefined
                        })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      >
                        <option value="team">Team (Direct Reports)</option>
                        <option value="leadership">Leadership (Managers)</option>
                        <option value="peers">Peers (Same Level)</option>
                        <option value="stakeholders">Stakeholders</option>
                      </select>
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Relationship Type *</label>
                      <select
                        value={editingPerson.relationshipType || ''}
                        onChange={(e) => {
                          const relationshipType = e.target.value as any;
                          const weight = RELATIONSHIP_WEIGHTS[relationshipType] || 50;
                          setEditingPerson({
                            ...editingPerson,
                            relationshipType,
                            relationshipWeight: weight
                          });
                        }}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      >
                        <option value="">Select relationship...</option>
                        {getRelationshipTypeOptions(editingPerson.category).map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Color *</label>
                      <div className="grid grid-cols-8 gap-3">
                        {availableColors.map((color) => {
                          const isSelected = editingPerson.colorName === color.name;
                          const isUsed = getUsedColors().includes(color.name) && !isSelected;
                          const vibrantHex = getVibrantColor(color.hex, isVibrantMode);
                          const whiteBorder = getVibrantColor('#ffffff', isVibrantMode);

                          return (
                            <button
                              key={color.name}
                              type="button"
                              onClick={() => setEditingPerson({ ...editingPerson, colorName: color.name })}
                              disabled={isUsed}
                              className={`relative h-14 rounded-xl transition-all duration-200 shadow-md ${isSelected
                                  ? 'ring-4 ring-white/60 scale-110 shadow-2xl'
                                  : isUsed
                                    ? 'opacity-30 cursor-not-allowed'
                                    : 'hover:scale-105 hover:shadow-lg'
                                }`}
                              style={{
                                backgroundColor: vibrantHex,
                                border: `3px solid ${isSelected ? whiteBorder : vibrantHex}`,
                                boxShadow: isSelected && isVibrantMode
                                  ? `0 0 20px ${vibrantHex}80`
                                  : undefined
                              }}
                              title={`${color.name}${isUsed ? ' (In Use)' : ''}`}
                            >
                              {isSelected && (
                                <span className="absolute inset-0 flex items-center justify-center text-white text-3xl font-black drop-shadow-2xl">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Meeting Pattern</label>
                      <input
                        type="text"
                        value={editingPerson.meetingPattern}
                        onChange={(e) => setEditingPerson({ ...editingPerson, meetingPattern: e.target.value })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                        placeholder="e.g. Weekly 1:1 Tuesdays"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Google Doc URL</label>
                      <input
                        type="url"
                        value={editingPerson.googleDocUrl}
                        onChange={(e) => setEditingPerson({ ...editingPerson, googleDocUrl: e.target.value })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      />
                    </div>

                    <div className="col-span-2">
                      <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>OneNote URL</label>
                      <input
                        type="url"
                        value={editingPerson.oneNoteUrl}
                        onChange={(e) => setEditingPerson({ ...editingPerson, oneNoteUrl: e.target.value })}
                        className={`w-full px-4 py-3 rounded-lg border-2 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      />
                    </div>

                  </div>

                  <div className="flex gap-3 mt-8">
                    <button
                      onClick={handleSavePerson}
                      className={`flex-1 px-6 py-3 ${colorScheme.accent} text-white rounded-lg hover:opacity-90 font-semibold transition-smooth shadow-lg focus:ring-2 focus:ring-blue-500 focus:outline-none`}
                    >
                      Save Changes
                    </button>
                    <button
                      onClick={() => setEditingPerson(null)}
                      className={`px-6 py-3 rounded-lg font-semibold transition-smooth focus:ring-2 focus:ring-slate-500 focus:outline-none ${isDark
                          ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'privacy' && onPrivacySettingsChange && (
          <div className="space-y-6">
            {/* Vibrant Color Toggle */}
            <div className={`${isDark ? 'bg-slate-800/60' : 'bg-white/80'} rounded-xl p-6 shadow-lg border glass-blur-md ${isDark ? 'border-slate-700/50' : 'border-slate-200/50'
              }`}>
              <VibrantColorToggle />
            </div>

            {/* Privacy Controls */}
            <PrivacyControls
              people={people}
              onSettingsChange={onPrivacySettingsChange}
              getPersonColor={getPersonColor}
            />
          </div>
        )}

        {activeSubTab === 'layout' && (
          <CustomizeLayout />
        )}

        {activeSubTab === 'export' && (
          <ExportBackup people={people} privacySettings={privacySettings} />
        )}

        {activeSubTab === 'gitlab' && (
          <GitLabSync onUpdate={onUpdate} />
        )}
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;