// src/hooks/useWorkspace.ts - ENHANCED with Canvas Integration
import { useState, useEffect, useCallback } from 'react';
import { workspaceManager, WorkspaceState } from '../services/workspace-manager';

export function useWorkspace() {
  const [workspaces, setWorkspaces] = useState<WorkspaceState[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceState | null>(null);

  // Load workspaces on mount
  useEffect(() => {
    setWorkspaces(workspaceManager.getAllWorkspaces());
    setActiveWorkspace(workspaceManager.getActiveWorkspace());
  }, []);

  // Switch workspace
  const switchWorkspace = useCallback((workspaceId: string): WorkspaceState | null => {
    const workspace = workspaceManager.switchWorkspace(workspaceId);
    if (workspace) {
      setActiveWorkspace(workspace);
      
      // Dispatch event for other components to listen
      window.dispatchEvent(new CustomEvent('workspace-switched', { 
        detail: workspace 
      }));
      
      return workspace;
    }
    return null;
  }, []);

  // Create new workspace
  const createWorkspace = useCallback((
    name: string,
    currentState: Omit<WorkspaceState, 'id' | 'name'>,
    description?: string
  ): WorkspaceState => {
    const newWorkspace = workspaceManager.createWorkspace(name, currentState, description);
    setWorkspaces(workspaceManager.getAllWorkspaces());
    return newWorkspace;
  }, []);

  // Update current workspace with new state
  const updateCurrentWorkspace = useCallback((
    state: Partial<WorkspaceState>
  ): boolean => {
    if (!activeWorkspace) return false;
    
    const success = workspaceManager.updateWorkspace(activeWorkspace.id, state);
    if (success) {
      setActiveWorkspace({ ...activeWorkspace, ...state });
      setWorkspaces(workspaceManager.getAllWorkspaces());
    }
    return success;
  }, [activeWorkspace]);

  // Delete workspace
  const deleteWorkspace = useCallback((workspaceId: string): boolean => {
    const success = workspaceManager.deleteWorkspace(workspaceId);
    if (success) {
      setWorkspaces(workspaceManager.getAllWorkspaces());
      if (activeWorkspace?.id === workspaceId) {
        setActiveWorkspace(workspaceManager.getActiveWorkspace());
      }
    }
    return success;
  }, [activeWorkspace]);

  // Export workspace
  const exportWorkspace = useCallback((workspaceId: string): string | null => {
    return workspaceManager.exportWorkspace(workspaceId);
  }, []);

  // Import workspace
  const importWorkspace = useCallback((jsonString: string): WorkspaceState | null => {
    const workspace = workspaceManager.importWorkspace(jsonString);
    if (workspace) {
      setWorkspaces(workspaceManager.getAllWorkspaces());
    }
    return workspace;
  }, []);

  // Export all workspaces
  const exportAll = useCallback((): string => {
    return workspaceManager.exportAll();
  }, []);

  // Reset to defaults
  const resetToDefaults = useCallback(() => {
    workspaceManager.resetToDefaults();
    setWorkspaces(workspaceManager.getAllWorkspaces());
    setActiveWorkspace(workspaceManager.getActiveWorkspace());
  }, []);

  return {
    workspaces,
    activeWorkspace,
    switchWorkspace,
    createWorkspace,
    updateCurrentWorkspace,
    deleteWorkspace,
    exportWorkspace,
    importWorkspace,
    exportAll,
    resetToDefaults
  };
}
