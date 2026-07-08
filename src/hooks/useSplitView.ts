// ----------------------------------------------------------------------------
// FILE 1: src/hooks/useSplitView.ts
// Split view state management with persistence
// ----------------------------------------------------------------------------

import { useState, useCallback, useEffect } from 'react';

export type SplitDirection = 'horizontal' | 'vertical' | 'none';

interface SplitViewState {
  enabled: boolean;
  direction: SplitDirection;
  position: number; // Percentage (0-100)
  syncScroll: boolean;
  leftContent: string | null;
  rightContent: string | null;
}

export function useSplitView() {
  const [state, setState] = useState<SplitViewState>(() => {
    // Load from localStorage
    try {
      const saved = localStorage.getItem('compass-split-view');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (err) {
      console.error('Failed to load split view state:', err);
    }
    
    return {
      enabled: false,
      direction: 'horizontal',
      position: 50,
      syncScroll: false,
      leftContent: null,
      rightContent: null,
    };
  });

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem('compass-split-view', JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save split view state:', err);
    }
  }, [state]);

  // Keyboard shortcut: Cmd+\ or Ctrl+\ to toggle split
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        toggleSplit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.enabled]);

  const toggleSplit = useCallback(() => {
    setState(prev => ({
      ...prev,
      enabled: !prev.enabled,
    }));
  }, []);

  const setSplitDirection = useCallback((direction: SplitDirection) => {
    setState(prev => ({
      ...prev,
      direction,
      enabled: direction !== 'none',
    }));
  }, []);

  const setSplitPosition = useCallback((position: number) => {
    setState(prev => ({
      ...prev,
      position: Math.max(20, Math.min(80, position)), // Clamp between 20-80%
    }));
  }, []);

  const toggleSyncScroll = useCallback(() => {
    setState(prev => ({
      ...prev,
      syncScroll: !prev.syncScroll,
    }));
  }, []);

  const setContent = useCallback((side: 'left' | 'right', content: string | null) => {
    setState(prev => ({
      ...prev,
      [`${side}Content`]: content,
    }));
  }, []);

  const closeSplit = useCallback(() => {
    setState(prev => ({
      ...prev,
      enabled: false,
    }));
  }, []);

  return {
    ...state,
    toggleSplit,
    setSplitDirection,
    setSplitPosition,
    toggleSyncScroll,
    setContent,
    closeSplit,
  };
}
