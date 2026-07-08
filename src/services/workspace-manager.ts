// src/services/workspace-manager.ts - CRASH FIX
import { PanelState } from '../context/CanvasContext';

export interface WorkspaceState {
  id: string;
  name: string;
  description?: string;
  activeModule: string;
  sidebarCollapsed: boolean;
  inspectorOpen: boolean;
  splitEnabled: boolean;
  splitDirection: 'horizontal' | 'vertical' | 'none';
  splitPosition: number;
  syncScroll: boolean;
  canvasMode: boolean;
  panelStates?: Record<string, PanelState>;
}

export interface WorkspaceConfig {
  workspaces: WorkspaceState[];
  activeWorkspaceId: string;
  lastSaved: string;
}

const STORAGE_KEY = 'compass-workspaces';

// Default workspaces
const DEFAULT_WORKSPACES: WorkspaceState[] = [
  {
    id: 'team-review',
    name: 'Team Review',
    description: 'Dashboard with split view and inspector',
    activeModule: 'dashboard',
    sidebarCollapsed: false,
    inspectorOpen: true,
    splitEnabled: true,
    splitDirection: 'horizontal',
    splitPosition: 50,
    syncScroll: false,
    canvasMode: false
  },
  {
    id: 'evidence-collection',
    name: 'Evidence Collection',
    description: 'AI Tools focused workspace',
    activeModule: 'ai',
    sidebarCollapsed: false,
    inspectorOpen: false,
    splitEnabled: false,
    splitDirection: 'none',
    splitPosition: 50,
    syncScroll: false,
    canvasMode: false
  },
  {
    id: 'performance-review',
    name: 'Performance Review',
    description: 'Dashboard with vertical split for evidence',
    activeModule: 'dashboard',
    sidebarCollapsed: false,
    inspectorOpen: false,
    splitEnabled: true,
    splitDirection: 'vertical',
    splitPosition: 40,
    syncScroll: false,
    canvasMode: false
  },
  {
    id: 'one-on-one-prep',
    name: '1:1 Prep',
    description: 'AI Tools with inspector for meeting prep',
    activeModule: 'ai',
    sidebarCollapsed: false,
    inspectorOpen: true,
    splitEnabled: false,
    splitDirection: 'none',
    splitPosition: 50,
    syncScroll: false,
    canvasMode: false
  },
  {
    id: 'focus-mode',
    name: 'Focus Mode',
    description: 'Dashboard only, minimal distractions',
    activeModule: 'dashboard',
    sidebarCollapsed: true,
    inspectorOpen: false,
    splitEnabled: false,
    splitDirection: 'none',
    splitPosition: 50,
    syncScroll: false,
    canvasMode: false
  },
  {
    id: 'canvas-workspace',
    name: 'Canvas Workspace',
    description: 'Floating panels mode with custom layout',
    activeModule: 'dashboard',
    sidebarCollapsed: true,
    inspectorOpen: false,
    splitEnabled: false,
    splitDirection: 'none',
    splitPosition: 50,
    syncScroll: false,
    canvasMode: true,
    panelStates: {
      'dashboard-panel': {
        id: 'dashboard-panel',
        position: { x: 50, y: 100 },
        size: { width: 800, height: 600 },
        isMinimized: false,
        zIndex: 1000,
        isVisible: true
      },
      'execution-panel': {
        id: 'execution-panel',
        position: { x: 900, y: 100 },
        size: { width: 600, height: 500 },
        isMinimized: false,
        zIndex: 1001,
        isVisible: true
      },
      'ai-panel': {
        id: 'ai-panel',
        position: { x: 50, y: 750 },
        size: { width: 700, height: 400 },
        isMinimized: false,
        zIndex: 1002,
        isVisible: true
      }
    }
  }
];

class WorkspaceManager {
  private config: WorkspaceConfig;

  constructor() {
    // Initialize with defaults first, then try to load
    this.config = {
      workspaces: DEFAULT_WORKSPACES,
      activeWorkspaceId: 'team-review',
      lastSaved: new Date().toISOString()
    };
    
    // Try to load saved config
    try {
      const loaded = this.loadConfig();
      if (loaded) {
        this.config = loaded;
      }
    } catch (error) {
      console.error('Failed to load workspace config, using defaults:', error);
    }
  }

  private loadConfig(): WorkspaceConfig | null {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        
        // Validate structure
        if (parsed.workspaces && Array.isArray(parsed.workspaces)) {
          return parsed;
        }
      }
    } catch (error) {
      console.error('Failed to parse workspace config:', error);
    }
    
    return null;
  }

  private saveConfig() {
    try {
      this.config.lastSaved = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save workspace config:', error);
    }
  }

  getAllWorkspaces(): WorkspaceState[] {
    return this.config.workspaces || DEFAULT_WORKSPACES;
  }

  getActiveWorkspace(): WorkspaceState | null {
    if (!this.config.workspaces) return null;
    return this.config.workspaces.find(w => w.id === this.config.activeWorkspaceId) || null;
  }

  switchWorkspace(workspaceId: string): WorkspaceState | null {
    if (!this.config.workspaces) return null;
    
    const workspace = this.config.workspaces.find(w => w.id === workspaceId);
    if (workspace) {
      this.config.activeWorkspaceId = workspaceId;
      this.saveConfig();
      return workspace;
    }
    return null;
  }

  createWorkspace(
    name: string,
    currentState: Omit<WorkspaceState, 'id' | 'name'>,
    description?: string
  ): WorkspaceState {
    const newWorkspace: WorkspaceState = {
      id: `custom-${Date.now()}`,
      name,
      description,
      ...currentState
    };

    if (!this.config.workspaces) {
      this.config.workspaces = DEFAULT_WORKSPACES;
    }

    this.config.workspaces.push(newWorkspace);
    this.saveConfig();
    return newWorkspace;
  }

  updateWorkspace(
    workspaceId: string,
    state: Partial<WorkspaceState>
  ): boolean {
    if (!this.config.workspaces) return false;
    
    const index = this.config.workspaces.findIndex(w => w.id === workspaceId);
    if (index !== -1) {
      this.config.workspaces[index] = {
        ...this.config.workspaces[index],
        ...state
      };
      this.saveConfig();
      return true;
    }
    return false;
  }

  deleteWorkspace(workspaceId: string): boolean {
    // Don't delete default workspaces
    if (DEFAULT_WORKSPACES.some(w => w.id === workspaceId)) {
      return false;
    }

    if (!this.config.workspaces) return false;

    const index = this.config.workspaces.findIndex(w => w.id === workspaceId);
    if (index !== -1) {
      this.config.workspaces.splice(index, 1);
      
      if (this.config.activeWorkspaceId === workspaceId) {
        this.config.activeWorkspaceId = 'team-review';
      }
      
      this.saveConfig();
      return true;
    }
    return false;
  }

  exportWorkspace(workspaceId: string): string | null {
    if (!this.config.workspaces) return null;
    
    const workspace = this.config.workspaces.find(w => w.id === workspaceId);
    if (workspace) {
      return JSON.stringify(workspace, null, 2);
    }
    return null;
  }

  importWorkspace(jsonString: string): WorkspaceState | null {
    try {
      const workspace = JSON.parse(jsonString) as WorkspaceState;
      workspace.id = `imported-${Date.now()}`;
      
      if (!this.config.workspaces) {
        this.config.workspaces = DEFAULT_WORKSPACES;
      }
      
      this.config.workspaces.push(workspace);
      this.saveConfig();
      return workspace;
    } catch (error) {
      console.error('Failed to import workspace:', error);
      return null;
    }
  }

  exportAll(): string {
    return JSON.stringify(this.config, null, 2);
  }

  resetToDefaults(): void {
    this.config = {
      workspaces: DEFAULT_WORKSPACES,
      activeWorkspaceId: 'team-review',
      lastSaved: new Date().toISOString()
    };
    this.saveConfig();
  }
}

export const workspaceManager = new WorkspaceManager();
