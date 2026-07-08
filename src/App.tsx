import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { dataManager } from './services/dataManager';
import { settingsManager } from './services/settingsManager';
import { Person, Scores, PersonColor, ActionItem } from './types';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Sidebar from './components/Sidebar';
import './index.css';
import './polish.css';

const MyLeadershipDashboard = lazy(() => import('./components/super-modules/MyLeadershipDashboard'));
const ExecutionDelivery      = lazy(() => import('./components/super-modules/ExecutionDelivery'));
const AITools                = lazy(() => import('./components/super-modules/AITools'));
const SystemSettings         = lazy(() => import('./components/super-modules/SystemSettings'));

import { CommandPalette } from './components/ultimate/CommandPalette';
import { CommandZone } from './components/ultimate/CommandZone';
import { InspectorPanel } from './components/ultimate/InspectorPanel';

import { useSplitView } from './hooks/useSplitView';
import { SplitView } from './components/split-view/SplitView';

import { useWorkspace } from './hooks/useWorkspace';
import { WorkspaceSwitcher } from './components/workspace/WorkspaceSwitcher';

import { CanvasProvider, useCanvas } from './context/CanvasContext';
import { FloatingPanel } from './components/canvas/FloatingPanel';
import { CanvasGrid } from './components/canvas/CanvasGrid';
import { FloatingDock } from './components/canvas/FloatingDock';
import { CanvasSettings } from './components/canvas/CanvasSettings';
import { KeyboardShortcuts } from './components/canvas/KeyboardShortcuts';
import { formatTenure, formatMilestone, formatReview } from './utils/dateCalculations';
import { ErrorBoundary } from './components/ErrorBoundary';
import ToastContainer from './components/ToastContainer';


interface PrivacySettings {
  enabled: boolean;
  visiblePeople: string[];
  presentingTo?: string;
  hideEvidenceForHidden: boolean;
}

interface LayoutState {
  inspectorOpen: boolean;
  inspectorContent: any | null;
}

const AVAILABLE_COLORS: PersonColor[] = [
  { name: 'Electric Red', hex: '#ef4444', bg: 'bg-red-500/40', border: 'border-red-500/60', text: 'text-red-900', icon: '●', iconColor: 'text-red-600', bgDark: 'bg-red-500/25', borderDark: 'border-red-400/50', textDark: 'text-red-100', iconColorDark: 'text-red-400' },
  { name: 'Hot Pink', hex: '#ec4899', bg: 'bg-pink-500/40', border: 'border-pink-500/60', text: 'text-pink-900', icon: '●', iconColor: 'text-pink-600', bgDark: 'bg-pink-500/25', borderDark: 'border-pink-400/50', textDark: 'text-pink-100', iconColorDark: 'text-pink-400' },
  { name: 'Electric Purple', hex: '#a855f7', bg: 'bg-purple-500/40', border: 'border-purple-500/60', text: 'text-purple-900', icon: '●', iconColor: 'text-purple-600', bgDark: 'bg-purple-500/25', borderDark: 'border-purple-400/50', textDark: 'text-purple-100', iconColorDark: 'text-purple-400' },
  { name: 'Neon Magenta', hex: '#d946ef', bg: 'bg-fuchsia-500/40', border: 'border-fuchsia-500/60', text: 'text-fuchsia-900', icon: '●', iconColor: 'text-fuchsia-600', bgDark: 'bg-fuchsia-500/25', borderDark: 'border-fuchsia-400/50', textDark: 'text-fuchsia-100', iconColorDark: 'text-fuchsia-400' },
  { name: 'Royal Blue', hex: '#3b82f6', bg: 'bg-blue-500/40', border: 'border-blue-500/60', text: 'text-blue-900', icon: '●', iconColor: 'text-blue-600', bgDark: 'bg-blue-500/25', borderDark: 'border-blue-400/50', textDark: 'text-blue-100', iconColorDark: 'text-blue-400' },
  { name: 'Deep Indigo', hex: '#6366f1', bg: 'bg-indigo-500/40', border: 'border-indigo-500/60', text: 'text-indigo-900', icon: '●', iconColor: 'text-indigo-600', bgDark: 'bg-indigo-500/25', borderDark: 'border-indigo-400/50', textDark: 'text-indigo-100', iconColorDark: 'text-indigo-400' },
  { name: 'Bright Cyan', hex: '#06b6d4', bg: 'bg-cyan-500/40', border: 'border-cyan-500/60', text: 'text-cyan-900', icon: '●', iconColor: 'text-cyan-600', bgDark: 'bg-cyan-500/25', borderDark: 'border-cyan-400/50', textDark: 'text-cyan-100', iconColorDark: 'text-cyan-400' },
  { name: 'Electric Teal', hex: '#14b8a6', bg: 'bg-teal-500/40', border: 'border-teal-500/60', text: 'text-teal-900', icon: '●', iconColor: 'text-teal-600', bgDark: 'bg-teal-500/25', borderDark: 'border-teal-400/50', textDark: 'text-teal-100', iconColorDark: 'text-teal-400' },
  { name: 'Neon Green', hex: '#22c55e', bg: 'bg-green-500/40', border: 'border-green-500/60', text: 'text-green-900', icon: '●', iconColor: 'text-green-600', bgDark: 'bg-green-500/25', borderDark: 'border-green-400/50', textDark: 'text-green-100', iconColorDark: 'text-green-400' },
  { name: 'Emerald Bright', hex: '#10b981', bg: 'bg-emerald-500/45', border: 'border-emerald-500/65', text: 'text-emerald-900', icon: '●', iconColor: 'text-emerald-600', bgDark: 'bg-emerald-500/25', borderDark: 'border-emerald-400/50', textDark: 'text-emerald-100', iconColorDark: 'text-emerald-400' },
  { name: 'Electric Lime', hex: '#84cc16', bg: 'bg-lime-500/45', border: 'border-lime-500/65', text: 'text-lime-900', icon: '●', iconColor: 'text-lime-600', bgDark: 'bg-lime-500/25', borderDark: 'border-lime-400/50', textDark: 'text-lime-100', iconColorDark: 'text-lime-400' },
  { name: 'Bright Yellow', hex: '#eab308', bg: 'bg-yellow-500/40', border: 'border-yellow-500/60', text: 'text-yellow-900', icon: '●', iconColor: 'text-yellow-700', bgDark: 'bg-yellow-500/25', borderDark: 'border-yellow-400/50', textDark: 'text-yellow-100', iconColorDark: 'text-yellow-400' },
  { name: 'Rich Gold', hex: '#f59e0b', bg: 'bg-amber-500/40', border: 'border-amber-500/60', text: 'text-amber-900', icon: '●', iconColor: 'text-amber-600', bgDark: 'bg-amber-500/25', borderDark: 'border-amber-400/50', textDark: 'text-amber-100', iconColorDark: 'text-amber-400' },
  { name: 'Bright Orange', hex: '#f97316', bg: 'bg-orange-500/40', border: 'border-orange-500/60', text: 'text-orange-900', icon: '●', iconColor: 'text-orange-600', bgDark: 'bg-orange-500/25', borderDark: 'border-orange-400/50', textDark: 'text-orange-100', iconColorDark: 'text-orange-400' },
  { name: 'Deep Rose', hex: '#f43f5e', bg: 'bg-rose-500/40', border: 'border-rose-500/60', text: 'text-rose-900', icon: '●', iconColor: 'text-rose-600', bgDark: 'bg-rose-500/25', borderDark: 'border-rose-400/50', textDark: 'text-rose-100', iconColorDark: 'text-rose-400' },
  { name: 'Crimson', hex: '#be123c', bg: 'bg-rose-700/40', border: 'border-rose-700/60', text: 'text-rose-900', icon: '●', iconColor: 'text-rose-800', bgDark: 'bg-rose-600/25', borderDark: 'border-rose-500/50', textDark: 'text-rose-100', iconColorDark: 'text-rose-400' },
  { name: 'Sky Electric', hex: '#0ea5e9', bg: 'bg-sky-500/40', border: 'border-sky-500/60', text: 'text-sky-900', icon: '●', iconColor: 'text-sky-600', bgDark: 'bg-sky-500/25', borderDark: 'border-sky-400/50', textDark: 'text-sky-100', iconColorDark: 'text-sky-400' },
  { name: 'Violet Deep', hex: '#7c3aed', bg: 'bg-violet-600/40', border: 'border-violet-600/60', text: 'text-violet-900', icon: '●', iconColor: 'text-violet-700', bgDark: 'bg-violet-500/25', borderDark: 'border-violet-400/50', textDark: 'text-violet-100', iconColorDark: 'text-violet-400' },
  { name: 'Bronze', hex: '#92400e', bg: 'bg-orange-900/35', border: 'border-orange-900/55', text: 'text-orange-950', icon: '●', iconColor: 'text-orange-900', bgDark: 'bg-orange-700/25', borderDark: 'border-orange-600/50', textDark: 'text-orange-200', iconColorDark: 'text-orange-400' },
  { name: 'Slate', hex: '#475569', bg: 'bg-slate-600/35', border: 'border-slate-600/55', text: 'text-slate-900', icon: '●', iconColor: 'text-slate-700', bgDark: 'bg-slate-500/25', borderDark: 'border-slate-400/50', textDark: 'text-slate-200', iconColorDark: 'text-slate-400' },
  { name: 'Forest', hex: '#15803d', bg: 'bg-green-700/40', border: 'border-green-700/60', text: 'text-green-900', icon: '●', iconColor: 'text-green-800', bgDark: 'bg-green-600/25', borderDark: 'border-green-500/50', textDark: 'text-green-200', iconColorDark: 'text-green-400' },
  { name: 'Lavender', hex: '#8b5cf6', bg: 'bg-purple-500/35', border: 'border-purple-500/55', text: 'text-purple-900', icon: '●', iconColor: 'text-purple-600', bgDark: 'bg-purple-400/25', borderDark: 'border-purple-300/50', textDark: 'text-purple-200', iconColorDark: 'text-purple-300' },
  { name: 'Rust', hex: '#b45309', bg: 'bg-amber-800/35', border: 'border-amber-800/55', text: 'text-amber-900', icon: '●', iconColor: 'text-amber-800', bgDark: 'bg-amber-700/25', borderDark: 'border-amber-600/50', textDark: 'text-amber-200', iconColorDark: 'text-amber-400' },
  { name: 'Stone', hex: '#57534e', bg: 'bg-stone-600/35', border: 'border-stone-600/55', text: 'text-slate-900', icon: '●', iconColor: 'text-stone-700', bgDark: 'bg-stone-500/25', borderDark: 'border-stone-400/50', textDark: 'text-stone-200', iconColorDark: 'text-stone-400' }
];

const DEFAULT_PERSON_COLORS: { [key: string]: string } = {
  'Florbela Viegas': 'Electric Purple',
  'Brendan McKitrick': 'Bronze',
  'Corey Cross': 'Emerald Bright',
  'Harpratap Singh': 'Electric Lime',
  'Chuck Daminato': 'Rich Gold',
  'Craig Miskell': 'Electric Red',
  'Stephen Denham': 'Royal Blue',
  'Amy Shiel': 'Rich Gold',
  'Oriol Lluch': 'Hot Pink',
  'Chris Balane': 'Bright Orange',
  'Rachael Nienaber': 'Electric Teal'
};

const DEFAULT_COLOR: PersonColor = {
  name: 'Slate', hex: '#475569', bg: 'bg-slate-600/35', border: 'border-slate-600/55',
  text: 'text-slate-900', icon: '●', iconColor: 'text-slate-700',
  bgDark: 'bg-slate-500/25', borderDark: 'border-slate-400/50',
  textDark: 'text-slate-200', iconColorDark: 'text-slate-400'
};

function AppContent() {
  const { isDark, colorScheme } = useTheme();
  const {
    isCanvasMode,
    setCanvasMode,
    loadPanelLayout,
    getCurrentPanelState,
    setPanelStates
  } = useCanvas();

  const [activeSuperModule, setActiveSuperModule] = useState<'dashboard' | 'execution' | 'ai' | 'system'>('dashboard');
  const [people, setPeople] = useState<Person[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [evidenceData, setEvidenceData] = useState({
    total: 0, technical: 0, coaching: 0, strategic: 0, delivery: 0
  });
  const [scores, setScores] = useState<Scores>({
    overall: 50, technical: 50, leadership: 50, strategic: 50, delivery: 50,
    lastUpdated: new Date().toISOString()
  });
  const [peopleVersion, setPeopleVersion] = useState(0);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    enabled: false,
    visiblePeople: [],
    hideEvidenceForHidden: true
  });
  const [isLoading, setIsLoading] = useState(true);
  const [actions, setActions] = useState<ActionItem[]>([]);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [layoutState, setLayoutState] = useState<LayoutState>({
    inspectorOpen: false,
    inspectorContent: null,
  });
  const [showWorkspaceSwitcher, setShowWorkspaceSwitcher] = useState(false);

  const splitView = useSplitView();
  const workspace = useWorkspace();

  useEffect(() => {
    const handleWorkspaceSwitch = (e: CustomEvent) => {
      const newWorkspace = e.detail;

      if (newWorkspace.canvasMode !== undefined) {
        setCanvasMode(newWorkspace.canvasMode);
      }

      if (newWorkspace.canvasMode && newWorkspace.panelStates) {
        setPanelStates(newWorkspace.panelStates);
      } else if (newWorkspace.canvasMode) {
        loadPanelLayout(newWorkspace.id);
      }
    };

    window.addEventListener('workspace-switched', handleWorkspaceSwitch as EventListener);
    return () => window.removeEventListener('workspace-switched', handleWorkspaceSwitch as EventListener);
  }, [setCanvasMode, setPanelStates, loadPanelLayout]);

  const saveCurrentCanvasLayout = useCallback(() => {
    if (isCanvasMode && workspace.activeWorkspace) {
      const currentPanelState = getCurrentPanelState();

      workspace.updateCurrentWorkspace({
        canvasMode: true,
        panelStates: currentPanelState
      });
    }
  }, [isCanvasMode, workspace, getCurrentPanelState]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      saveCurrentCanvasLayout();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveCurrentCanvasLayout]);

  useEffect(() => {
    const handleNavigateEvent = (event: Event) => {
      const customEvent = event as CustomEvent;
      const path = customEvent.detail;

      if (path.startsWith('/ai-tools')) {
        setActiveSuperModule('ai');
      } else if (path.startsWith('/execution')) {
        setActiveSuperModule('execution');
      } else if (path.startsWith('/command-center')) {
        setActiveSuperModule('dashboard');
      } else if (path.startsWith('/system')) {
        setActiveSuperModule('system');
      }

      const dispatchSubRoute = () => {
        window.dispatchEvent(new CustomEvent('sub-route', { detail: path }));
      };

      setTimeout(dispatchSubRoute, 150);
      setTimeout(dispatchSubRoute, 300);
    };

    window.addEventListener('navigate', handleNavigateEvent);

    return () => {
      window.removeEventListener('navigate', handleNavigateEvent);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'S' || e.code === 'KeyS')) {
        e.preventDefault();
        e.stopPropagation();
        splitView.toggleSplit();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'W' || e.code === 'KeyW')) {
        e.preventDefault();
        e.stopPropagation();

        saveCurrentCanvasLayout();
        setShowWorkspaceSwitcher(prev => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [splitView, saveCurrentCanvasLayout]);

  const commandActions = [
    { id: 'nav-dashboard', label: 'Go to Dashboard', shortcut: '⌘1', category: 'navigation', action: () => setActiveSuperModule('dashboard') },
    { id: 'nav-execution', label: 'Go to Execution & Delivery', shortcut: '⌘2', category: 'navigation', action: () => setActiveSuperModule('execution') },
    { id: 'nav-ai', label: 'Go to AI Tools', shortcut: '⌘3', category: 'navigation', action: () => setActiveSuperModule('ai') },
    { id: 'nav-system', label: 'Go to System & Settings', shortcut: '⌘4', category: 'navigation', action: () => setActiveSuperModule('system') },
    { id: 'toggle-split', label: 'Toggle Split View', shortcut: '⌘⇧S', category: 'view', action: () => splitView.toggleSplit() },
    { id: 'workspace-switcher', label: 'Open Workspace Switcher', shortcut: '⌘⇧W', category: 'workspace', action: () => { saveCurrentCanvasLayout(); setShowWorkspaceSwitcher(true); } },
    { id: 'workspace-canvas', label: 'Workspace: Canvas Mode', shortcut: '⌘6', category: 'workspace', action: () => { const state = workspace.switchWorkspace('canvas-workspace'); if (state) applyWorkspaceState(state); } }
  ];

  const applyWorkspaceState = (state: any) => {
    setActiveSuperModule(state.activeModule);
    if (state.splitEnabled) {
      splitView.setSplitDirection(state.splitDirection);
      splitView.setSplitPosition(state.splitPosition);
    } else {
      splitView.closeSplit();
    }
    setLayoutState(prev => ({ ...prev, inspectorOpen: state.inspectorOpen }));
  };

  useEffect(() => {
    const initializeApp = async () => {
      try {
        setIsLoading(true);

        await dataManager.initialize();
        await settingsManager.initialize();

        // ✅ PERMANENT FIX: Run database migrations (only once per migration)
        try {

          const { DatabaseMigrations } = await import('./services/migrations');
          const db = (dataManager as any).db;

          if (db) {
            const migrations = new DatabaseMigrations(db);
            await migrations.runAll();

          }
        } catch (migrationError) {
          console.error('❌ Migration failed:', migrationError);
          // Continue anyway - app might still work
        }

        // Schema owned by: 001_initial_schema.sql + services/migrations.ts + dataManager.initialize()

        await new Promise(resolve => setTimeout(resolve, 100));

        let loadedPeople = await dataManager.getAllPeople();

        if (loadedPeople.length === 0) {
          const defaultPeople = getDefaultPeople();
          for (const person of defaultPeople) {
            await dataManager.addPerson(person);
            await new Promise(resolve => setTimeout(resolve, 10));
          }
          loadedPeople = await dataManager.getAllPeople();
        }

        setPeople(loadedPeople);
        const [initialActions] = await Promise.all([
          dataManager.getAllActions(),
          loadDashboardStats()
        ]);
        setActions(initialActions);

        const savedPrivacy = await settingsManager.getPrivacySettings();
        setPrivacySettings(savedPrivacy);

        const lastModule = await settingsManager.getLastViewedModule();
        if (lastModule) {
          setActiveSuperModule(lastModule as any);
        }

        setIsLoading(false);
      } catch (error) {
        console.error('❌ App initialization failed:', error);
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  useEffect(() => {
    const recalculatePeopleScores = async () => {
      if (people.length === 0) return;

      try {
        const updatedPeople = await Promise.all(
          people.map(async (person) => {
            const score = await dataManager.calculateRelationshipScore(person.name);
            return { ...person, score };
          })
        );

        const scoresChanged = updatedPeople.some((updated, idx) =>
          updated.score !== people[idx]?.score
        );

        if (scoresChanged) {
          setPeople(updatedPeople);
          for (const person of updatedPeople) {
            await dataManager.updatePerson(person.id, {
              score: person.score,
              lastInteraction: person.lastInteraction,
              trustSignals: person.trustSignals,
              trend: person.trend
            });
          }

        }
      } catch (error) {
        console.error('❌ Failed to recalculate scores:', error);
      }
    };

    recalculatePeopleScores();
  }, [peopleVersion]);

  const loadDashboardStats = async () => {
    try {
      const [stats, loadedScores] = await Promise.all([
        dataManager.getEvidenceStats(),
        dataManager.getScores()
      ]);
      setEvidenceData(stats);
      setScores(loadedScores);
    } catch (error) {
      console.error('❌ Failed to load dashboard stats:', error);
    }
  };

  const refreshAllData = useCallback(async () => {
    setPeopleVersion(prev => prev + 1);
    const [acts] = await Promise.all([
      dataManager.getAllActions(),
      loadDashboardStats()
    ]);
    setActions(acts);
  }, []);

  const savePeople = async (updatedPeople: Person[]) => {
    try {
      setPeople(updatedPeople);
      for (const person of updatedPeople) {
        await dataManager.updatePerson(person.id, person);
      }
      setPeopleVersion(prev => prev + 1);
      await refreshAllData();
    } catch (error) {
      console.error('❌ Failed to save people:', error);
    }
  };

  const visiblePeople = useMemo(() => {
    if (!privacySettings.enabled) return people;
    if (privacySettings.presentingTo) return people.filter(p => p.name === privacySettings.presentingTo);
    if (privacySettings.visiblePeople.length === 0) return people;
    return people.filter(p => privacySettings.visiblePeople.includes(p.name));
  }, [people, privacySettings]);

  const handlePrivacySettingsChange = async (newSettings: PrivacySettings) => {
    setPrivacySettings(newSettings);
    await settingsManager.savePrivacySettings(newSettings);
  };

  const getDefaultPeople = (): Omit<Person, 'id'>[] => [
    { name: 'Brendan McKitrick', role: 'Senior SRE', category: 'team', relationshipType: 'direct-report', relationshipWeight: 100, reportsTo: 'Nitin Dutt Sharma', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Weekly 1:1 Tuesdays', colorName: 'Bronze', displayOrder: 1 },
    { name: 'Corey Cross', role: 'Intermediate SRE', category: 'team', relationshipType: 'direct-report', relationshipWeight: 100, reportsTo: 'Nitin Dutt Sharma', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Weekly 1:1 Wednesdays', colorName: 'Emerald Bright', displayOrder: 2 },
    { name: 'Harpratap Singh', role: 'Intermediate SRE', category: 'team', relationshipType: 'direct-report', relationshipWeight: 100, reportsTo: 'Nitin Dutt Sharma', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Weekly 1:1 Thursdays', colorName: 'Electric Lime', displayOrder: 3 },
    { name: 'Chuck Daminato', role: 'Senior SRE', category: 'team', relationshipType: 'direct-report', relationshipWeight: 100, reportsTo: 'Nitin Dutt Sharma', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Weekly 1:1 Fridays', colorName: 'Rich Gold', displayOrder: 4 },
    { name: 'Florbela Viegas', role: 'Director - Dedicated Infrastructure', category: 'leadership', relationshipType: 'direct-manager', relationshipWeight: 100, reportsTo: 'VP Engineering', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Weekly 1:1 Mondays', colorName: 'Electric Purple', displayOrder: 5 },
    { name: 'Craig Miskell', role: 'Principal Engineer', category: 'peers', relationshipType: 'indirect-peer', relationshipWeight: 60, reportsTo: 'Florbela Viegas', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Ad-hoc technical discussions', colorName: 'Electric Red', displayOrder: 6 },
    { name: 'Stephen Denham', role: 'EM - EA Team', category: 'peers', relationshipType: 'direct-peer', relationshipWeight: 85, reportsTo: 'Florbela Viegas', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Manager Sync Tuesdays', colorName: 'Royal Blue', displayOrder: 7 },
    { name: 'Amy Shiel', role: 'EM - Switchboard', category: 'peers', relationshipType: 'direct-peer', relationshipWeight: 85, reportsTo: 'Florbela Viegas', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Manager Sync Tuesdays', colorName: 'Rich Gold', displayOrder: 8 },
    { name: 'Oriol Lluch', role: 'EM - EA Team', category: 'peers', relationshipType: 'direct-peer', relationshipWeight: 85, reportsTo: 'Florbela Viegas', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Manager Sync Tuesdays', colorName: 'Hot Pink', displayOrder: 9 },
    { name: 'Chris Balane', role: 'Product Manager', category: 'stakeholders', relationshipType: 'stakeholder', relationshipWeight: 50, reportsTo: 'Product Leadership', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Prod-Eng Sync Wednesdays', colorName: 'Bright Orange', displayOrder: 10 },
    { name: 'Rachael Nienaber', role: 'Engineering Manager', category: 'peers', relationshipType: 'indirect-peer', relationshipWeight: 40, reportsTo: 'Other Leadership', score: 50, trend: 'stable', lastInteraction: '30+ days ago', trustSignals: 0, googleDocUrl: '', oneNoteUrl: '', meetingPattern: 'Monthly mentorship sessions', colorName: 'Electric Teal', displayOrder: 11 }
  ];

  const getDailyActions = useCallback(() => {
    return actions.filter((a: ActionItem) => !a.completed);
  }, [actions]);
  const deletePerson = (id: string) => setDeleteConfirm(id);

  const confirmDeletePerson = async () => {
    if (!deleteConfirm) return;
    try {
      await dataManager.deletePerson(deleteConfirm);
      setPeople(people.filter(p => p.id !== deleteConfirm));
      setDeleteConfirm(null);
      await refreshAllData();
    } catch (error) {
      console.error('❌ Failed to delete person:', error);
    }
  };

  const getPersonColor = (person: Person | undefined): PersonColor => {
    if (!person) return DEFAULT_COLOR;
    const colorName = person.colorName || DEFAULT_PERSON_COLORS[person.name] || 'Slate';
    const baseColor = AVAILABLE_COLORS.find(c => c.name === colorName) || DEFAULT_COLOR;
    if (isDark && baseColor.bgDark) {
      return { ...baseColor, bg: baseColor.bgDark, border: baseColor.borderDark || baseColor.border, text: baseColor.textDark || baseColor.text, iconColor: baseColor.iconColorDark || baseColor.iconColor };
    }
    return baseColor;
  };

  const getUsedColors = (): string[] => people.map(p => p.colorName || DEFAULT_PERSON_COLORS[p.name]).filter(Boolean);
  const suggestNextColor = (): string => AVAILABLE_COLORS.find(c => !getUsedColors().includes(c.name))?.name || 'Slate';

  const getRelationshipTypeOptions = (category: string) => {
    switch (category) {
      case 'leadership': return [{ value: 'direct-manager', label: 'Direct Manager (Weight: 100)' }, { value: 'skip-level', label: 'Skip Level / VP (Weight: 75)' }, { value: 'other-director', label: 'Other Director (Weight: 40)' }];
      case 'team': return [{ value: 'direct-report', label: 'Direct Report (Weight: 100)' }];
      case 'peers': return [{ value: 'direct-peer', label: 'Direct Peer - Same Manager (Weight: 85)' }, { value: 'indirect-peer', label: 'Indirect Peer - Different Org (Weight: 60)' }];
      case 'stakeholders': return [{ value: 'stakeholder', label: 'Stakeholder (Weight: 50)' }];
      default: return [];
    }
  };

  const quickStats = { critical: 0, evidence: evidenceData.total, score: scores.overall };

  useEffect(() => {
    settingsManager.saveLastViewedModule(activeSuperModule);
  }, [activeSuperModule]);

  const renderActiveModule = () => {
    if (activeSuperModule === 'dashboard') {
      return (
        <ErrorBoundary label="Dashboard">
          <MyLeadershipDashboard
            people={visiblePeople}
            scores={scores}
            evidenceData={evidenceData}
            onScoreUpdate={setScores}
            getDailyActions={getDailyActions}
            getPersonColor={getPersonColor}
            peopleVersion={peopleVersion}
            onUpdate={refreshAllData}
            privacySettings={privacySettings}
          />
        </ErrorBoundary>
      );
    }

    if (activeSuperModule === 'execution') {
      return (
        <ErrorBoundary label="Execution & Delivery">
          <ExecutionDelivery
            people={visiblePeople}
            onUpdate={refreshAllData}
            peopleVersion={peopleVersion}
            getDailyActions={getDailyActions}
          />
        </ErrorBoundary>
      );
    }

    if (activeSuperModule === 'ai') {
      return (
        <ErrorBoundary label="AI Tools">
          <AITools
            people={visiblePeople}
            peopleVersion={peopleVersion}
            onUpdate={refreshAllData}
            getPersonColor={getPersonColor}
          />
        </ErrorBoundary>
      );
    }

    if (activeSuperModule === 'system') {
      return (
        <ErrorBoundary label="System & Settings">
          <SystemSettings
            people={people}
            onSavePeople={savePeople}
            onDeletePerson={deletePerson}
            getPersonColor={getPersonColor}
            availableColors={AVAILABLE_COLORS}
            getUsedColors={getUsedColors}
            suggestNextColor={suggestNextColor}
            getRelationshipTypeOptions={getRelationshipTypeOptions}
            peopleVersion={peopleVersion}
            onUpdate={refreshAllData}
            privacySettings={privacySettings}
            onPrivacySettingsChange={handlePrivacySettingsChange}
          />
        </ErrorBoundary>
      );
    }

    return null;
  };

  if (isLoading) {
    return (
      <div className={`flex h-screen items-center justify-center ${isDark ? 'bg-[#0f1117]' : 'bg-[#f8f9fc]'}`}>
        <div className="text-center select-none">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg"
            style={{ background: colorScheme.gradientHex }}
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8" aria-hidden>
              <circle cx="12" cy="12" r="9" stroke="white" strokeWidth="1.5" />
              <line x1="12" y1="12" x2="12" y2="3.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="12" y1="12" x2="18" y2="15.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
              <circle cx="12" cy="12" r="1.8" fill="white" />
            </svg>
          </div>
          <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Compass
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Leadership OS</p>
          <div
            className={`mt-1 inline-flex items-center gap-2 mt-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
            style={{ color: colorScheme.accentHex }}
          >
            <span className="ring-spinner" />
          </div>
        </div>
        <div className="loading-bar-track">
          <div
            className="loading-bar-fill"
            style={{ backgroundColor: colorScheme.accentHex }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <CanvasGrid />

      <div className={`flex h-screen ${isDark ? 'bg-[#0f1117]' : 'bg-[#f8f9fc]'}`}>

        {!isCanvasMode && (
          <Sidebar
            activeModule={activeSuperModule}
            onModuleChange={(moduleId) => setActiveSuperModule(moduleId as any)}
            quickStats={quickStats}
          />
        )}

        <div className="flex-1 flex flex-col">

          <CommandZone
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            privacySettings={privacySettings}
            onSettingsClick={() => setActiveSuperModule('system')}
          />

          {/* ── Identity banner — solid accent colour, always vivid ── */}
          {!isCanvasMode && (
            <div
              className="h-11 flex items-center justify-between px-5 flex-shrink-0"
              style={{ background: colorScheme.gradientHex }}
            >
              {/* Identity — white text on accent bg */}
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-bold text-white tracking-tight">
                  Nitin Dutt Sharma
                </span>
                <span className="text-xs text-white/50">·</span>
                <span className="text-xs text-white/75 font-medium">
                  SRE Manager — EA Ecosystems
                </span>
              </div>

              {/* Stat pills — white/translucent on accent bg */}
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/25">
                  {formatTenure()} days in role
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/25">
                  Review in {formatReview()}d
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/25 text-white border border-white/30">
                  <CheckCircle2 className="w-3 h-3" />
                  90-day
                </span>
              </div>
            </div>
          )}

          <div className="flex-1 flex min-h-0">
            <div className="flex-1 h-full min-h-0">
              {!isCanvasMode ? (
                splitView.enabled ? (
                  <SplitView
                    direction={splitView.direction === 'none' ? 'horizontal' : splitView.direction as 'horizontal' | 'vertical'}
                    position={splitView.position}
                    onPositionChange={splitView.setSplitPosition}
                    syncScroll={splitView.syncScroll}
                    onToggleSyncScroll={splitView.toggleSyncScroll}
                    onClose={splitView.closeSplit}

                    leftContent={
                      <div className="h-full overflow-auto">
                        <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                          {renderActiveModule()}
                        </Suspense>
                      </div>
                    }
                    rightContent={
                      <div className="h-full overflow-auto">
                        <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                          {renderActiveModule()}
                        </Suspense>
                      </div>
                    }
                  />
                ) : (
                  <div className="overflow-auto h-full">
                    <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                      {renderActiveModule()}
                    </Suspense>
                  </div>
                )
              ) : (
                <>
                  <FloatingPanel id="dashboard-panel" title="Command Center" defaultPosition={{ x: 50, y: 100 }} defaultSize={{ width: 800, height: 600 }} minimizable resizable>
                    <ErrorBoundary label="Dashboard">
                      <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                        <MyLeadershipDashboard people={visiblePeople} scores={scores} evidenceData={evidenceData} onScoreUpdate={setScores} getDailyActions={getDailyActions} getPersonColor={getPersonColor} peopleVersion={peopleVersion} onUpdate={refreshAllData} privacySettings={privacySettings} />
                      </Suspense>
                    </ErrorBoundary>
                  </FloatingPanel>

                  <FloatingPanel id="execution-panel" title="Execution & Delivery" defaultPosition={{ x: 900, y: 100 }} defaultSize={{ width: 600, height: 500 }} minimizable resizable>
                    <ErrorBoundary label="Execution & Delivery">
                      <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                        <ExecutionDelivery people={visiblePeople} onUpdate={refreshAllData} peopleVersion={peopleVersion} getDailyActions={getDailyActions} />
                      </Suspense>
                    </ErrorBoundary>
                  </FloatingPanel>

                  <FloatingPanel id="ai-panel" title="AI Tools" defaultPosition={{ x: 50, y: 750 }} defaultSize={{ width: 700, height: 400 }} minimizable resizable>
                    <ErrorBoundary label="AI Tools">
                      <Suspense fallback={<div className="flex h-full items-center justify-center"><span className="ring-spinner" /></div>}>
                        <AITools people={visiblePeople} peopleVersion={peopleVersion} onUpdate={refreshAllData} getPersonColor={getPersonColor} />
                      </Suspense>
                    </ErrorBoundary>
                  </FloatingPanel>

                  <FloatingDock autoHide={true} />
                  <CanvasSettings />
                  <KeyboardShortcuts isDark={isDark} />
                </>
              )}
            </div>

            {layoutState.inspectorOpen && (
              <InspectorPanel
                content={layoutState.inspectorContent}
                onClose={() => setLayoutState({ ...layoutState, inspectorOpen: false })}
              />
            )}
          </div>
        </div>
      </div>

      {commandPaletteOpen && (
        <CommandPalette
          actions={commandActions}
          onClose={() => setCommandPaletteOpen(false)}
          onExecute={(action) => {
            action.action();
            setCommandPaletteOpen(false);
          }}
          people={visiblePeople}
        />
      )}

      {showWorkspaceSwitcher && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-8"
          onClick={() => {
            saveCurrentCanvasLayout();
            setShowWorkspaceSwitcher(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl">
            <WorkspaceSwitcher
              onWorkspaceSwitch={(state: any) => {
                applyWorkspaceState(state);
                setShowWorkspaceSwitcher(false);
              }}
              currentState={{
                activeModule: activeSuperModule,
                sidebarCollapsed: false,
                inspectorOpen: layoutState.inspectorOpen,
                splitEnabled: splitView.enabled,
                splitDirection: splitView.direction,
                splitPosition: splitView.position,
                syncScroll: splitView.syncScroll,
              }}
            />
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-6 z-50" style={{ backdropFilter: 'blur(8px)' }}>
          <div className={`rounded-2xl p-6 max-w-sm w-full shadow-xl border ${isDark ? 'bg-[#1a1f2e] border-[#2e3548]' : 'bg-white border-[#e2e8f0]'}`}>
            <h3 className={`text-base font-semibold mb-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Remove person</h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'} mb-5`}>
              Remove <strong>{people.find(p => p.id === deleteConfirm)?.name}</strong> from Compass? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={confirmDeletePerson} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-colors">Remove</button>
              <button onClick={() => setDeleteConfirm(null)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${isDark ? 'bg-[#242938] text-slate-300 hover:bg-[#2e3548]' : 'bg-[#f1f4f9] text-slate-700 hover:bg-[#e2e8f0]'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <CanvasProvider>
        <AppContent />
      </CanvasProvider>
    </ThemeProvider>
  );
}

export default App;