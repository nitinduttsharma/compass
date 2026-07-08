// src/context/CanvasContext.tsx - WITH WORKSPACE INTEGRATION
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

// Panel configuration
export interface PanelConfig {
  id: string;
  title: string;
  component: React.ComponentType<any>;
  defaultPosition: { x: number; y: number };
  defaultSize: { width: number; height: number };
  minSize?: { width: number; height: number };
  maxSize?: { width: number; height: number };
  resizable?: boolean;
  minimizable?: boolean;
}

// Panel state (position, size, visibility)
export interface PanelState {
  id: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  isMinimized: boolean;
  zIndex: number;
  isVisible: boolean;
}

// Canvas Mode context
interface CanvasContextType {
  // Mode
  isCanvasMode: boolean;
  toggleCanvasMode: () => void;
  setCanvasMode: (enabled: boolean) => void;

  // Panels
  panels: Map<string, PanelState>;
  registerPanel: (config: PanelConfig) => void;
  unregisterPanel: (id: string) => void;
  
  // Panel operations
  updatePanelPosition: (id: string, position: { x: number; y: number }) => void;
  updatePanelSize: (id: string, size: { width: number; height: number }) => void;
  minimizePanel: (id: string) => void;
  restorePanel: (id: string) => void;
  bringToFront: (id: string) => void;
  
  // Snap settings
  snapEnabled: boolean;
  snapThreshold: number;
  gridSize: number;
  
  // NEW: Workspace integration
  savePanelLayout: (workspaceName: string) => void;
  loadPanelLayout: (workspaceName: string) => void;
  resetPanelLayout: () => void;
  getCurrentPanelState: () => Record<string, PanelState>;
  setPanelStates: (states: Record<string, PanelState>) => void;
}

const CanvasContext = createContext<CanvasContextType | null>(null);

export const useCanvas = () => {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error('useCanvas must be used within CanvasProvider');
  }
  return context;
};

// Provider component
export const CanvasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isCanvasMode, setIsCanvasMode] = useState(false);
  const [panels, setPanels] = useState<Map<string, PanelState>>(new Map());
  const [panelConfigs, setPanelConfigs] = useState<Map<string, PanelConfig>>(new Map());
  const [nextZIndex, setNextZIndex] = useState(1000);

  // Settings
  const [snapEnabled] = useState(true);
  const [snapThreshold] = useState(20);
  const [gridSize] = useState(20);

  // Load saved state from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('compass-canvas-mode');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setIsCanvasMode(data.isCanvasMode || false);
        
        if (data.panels) {
          const panelMap = new Map<string, PanelState>();
          Object.entries(data.panels).forEach(([id, state]) => {
            panelMap.set(id, state as PanelState);
          });
          setPanels(panelMap);
        }
      } catch (error) {
        console.error('Failed to load canvas state:', error);
      }
    }
  }, []);

  // Save state to localStorage
  const saveState = useCallback(() => {
    const panelsObject: Record<string, PanelState> = {};
    panels.forEach((state, id) => {
      panelsObject[id] = state;
    });

    localStorage.setItem('compass-canvas-mode', JSON.stringify({
      isCanvasMode,
      panels: panelsObject
    }));
  }, [isCanvasMode, panels]);

  useEffect(() => {
    saveState();
  }, [saveState]);

  // Toggle canvas mode
  const toggleCanvasMode = useCallback(() => {
    setIsCanvasMode(prev => !prev);
  }, []);

  const setCanvasMode = useCallback((enabled: boolean) => {
    setIsCanvasMode(enabled);
  }, []);

  // Register a panel
  const registerPanel = useCallback((config: PanelConfig) => {
    setPanelConfigs(prev => new Map(prev).set(config.id, config));

    setPanels(prev => {
      const newPanels = new Map(prev);
      if (!newPanels.has(config.id)) {
        newPanels.set(config.id, {
          id: config.id,
          position: config.defaultPosition,
          size: config.defaultSize,
          isMinimized: false,
          zIndex: nextZIndex,
          isVisible: true
        });
        setNextZIndex(z => z + 1);
      }
      return newPanels;
    });
  }, [nextZIndex]);

  // Unregister a panel
  const unregisterPanel = useCallback((id: string) => {
    setPanelConfigs(prev => {
      const newConfigs = new Map(prev);
      newConfigs.delete(id);
      return newConfigs;
    });

    setPanels(prev => {
      const newPanels = new Map(prev);
      newPanels.delete(id);
      return newPanels;
    });
  }, []);

  // Update panel position
  const updatePanelPosition = useCallback((id: string, position: { x: number; y: number }) => {
    setPanels(prev => {
      const newPanels = new Map(prev);
      const panel = newPanels.get(id);
      if (panel) {
        newPanels.set(id, { ...panel, position });
      }
      return newPanels;
    });
  }, []);

  // Update panel size
  const updatePanelSize = useCallback((id: string, size: { width: number; height: number }) => {
    setPanels(prev => {
      const newPanels = new Map(prev);
      const panel = newPanels.get(id);
      if (panel) {
        newPanels.set(id, { ...panel, size });
      }
      return newPanels;
    });
  }, []);

  // Minimize panel
  const minimizePanel = useCallback((id: string) => {
    setPanels(prev => {
      const newPanels = new Map(prev);
      const panel = newPanels.get(id);
      if (panel) {
        newPanels.set(id, { ...panel, isMinimized: true });
      }
      return newPanels;
    });
  }, []);

  // Restore panel
  const restorePanel = useCallback((id: string) => {
    setPanels(prev => {
      const newPanels = new Map(prev);
      const panel = newPanels.get(id);
      if (panel) {
        newPanels.set(id, { 
          ...panel, 
          isMinimized: false,
          zIndex: nextZIndex 
        });
        setNextZIndex(z => z + 1);
      }
      return newPanels;
    });
  }, [nextZIndex]);

  // Bring panel to front
  const bringToFront = useCallback((id: string) => {
    setPanels(prev => {
      const newPanels = new Map(prev);
      const panel = newPanels.get(id);
      if (panel && panel.zIndex !== nextZIndex - 1) {
        newPanels.set(id, { ...panel, zIndex: nextZIndex });
        setNextZIndex(z => z + 1);
      }
      return newPanels;
    });
  }, [nextZIndex]);

  // NEW: Get current panel state for saving to workspace
  const getCurrentPanelState = useCallback((): Record<string, PanelState> => {
    const panelsObject: Record<string, PanelState> = {};
    panels.forEach((state, id) => {
      panelsObject[id] = state;
    });
    return panelsObject;
  }, [panels]);

  // NEW: Set panel states (when loading workspace)
  const setPanelStates = useCallback((states: Record<string, PanelState>) => {
    const panelMap = new Map<string, PanelState>();
    Object.entries(states).forEach(([id, state]) => {
      panelMap.set(id, state);
    });
    setPanels(panelMap);
  }, []);

  // Save panel layout to workspace
  const savePanelLayout = useCallback((workspaceName: string) => {
    const panelsObject = getCurrentPanelState();

    const layouts = JSON.parse(localStorage.getItem('compass-canvas-layouts') || '{}');
    layouts[workspaceName] = panelsObject;
    localStorage.setItem('compass-canvas-layouts', JSON.stringify(layouts));
    
    console.log(`💾 Saved panel layout for workspace: ${workspaceName}`);
  }, [getCurrentPanelState]);

  // Load panel layout from workspace
  const loadPanelLayout = useCallback((workspaceName: string) => {
    const layouts = JSON.parse(localStorage.getItem('compass-canvas-layouts') || '{}');
    const layout = layouts[workspaceName];
    
    if (layout) {
      setPanelStates(layout);
      console.log(`📂 Loaded panel layout for workspace: ${workspaceName}`);
    }
  }, [setPanelStates]);

  // Reset all panels to default positions
  const resetPanelLayout = useCallback(() => {
    setPanels(prev => {
      const newPanels = new Map<string, PanelState>();
      panelConfigs.forEach((config, id) => {
        const existing = prev.get(id);
        newPanels.set(id, {
          id,
          position: config.defaultPosition,
          size: config.defaultSize,
          isMinimized: false,
          zIndex: existing?.zIndex || nextZIndex,
          isVisible: true
        });
      });
      return newPanels;
    });
    console.log('🔄 Reset all panels to default positions');
  }, [panelConfigs, nextZIndex]);

  const value: CanvasContextType = {
    isCanvasMode,
    toggleCanvasMode,
    setCanvasMode,
    panels,
    registerPanel,
    unregisterPanel,
    updatePanelPosition,
    updatePanelSize,
    minimizePanel,
    restorePanel,
    bringToFront,
    snapEnabled,
    snapThreshold,
    gridSize,
    savePanelLayout,
    loadPanelLayout,
    resetPanelLayout,
    getCurrentPanelState,
    setPanelStates
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};

export default CanvasProvider;
