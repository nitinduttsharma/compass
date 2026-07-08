// src/hooks/usePromptLibrary.ts - v2.0.7 SQLITE ASYNC VERSION
// React hook for AI Prompt Library with async SQLite operations

import { useState, useEffect, useCallback } from 'react';
import { AIPrompt, ToolIntegration, PromptCategory, PromptVariable } from '../types';
import { promptLibraryService } from '../services/promptLibraryService';

export const usePromptLibrary = () => {
  const [prompts, setPrompts] = useState<AIPrompt[]>([]);
  const [loading, setLoading] = useState(true);

  // Load prompts on mount
  const loadPrompts = useCallback(async () => {
    try {
      setLoading(true);
      const loaded = await promptLibraryService.getAll();
      setPrompts(loaded);
    } catch (error) {
      console.error('Failed to load prompts:', error);
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrompts();
  }, [loadPrompts]);

  // Refresh prompts
  const refresh = useCallback(async () => {
    await loadPrompts();
  }, [loadPrompts]);

  // Get by ID
  const getById = useCallback(async (id: string) => {
    return await promptLibraryService.getById(id);
  }, []);

  // Get by tool
  const getByTool = useCallback(async (tool: ToolIntegration) => {
    return await promptLibraryService.getByTool(tool);
  }, []);

  // Get by category
  const getByCategory = useCallback(async (category: PromptCategory) => {
    return await promptLibraryService.getByCategory(category);
  }, []);

  // Get favorites
  const getFavorites = useCallback(async () => {
    return await promptLibraryService.getFavorites();
  }, []);

  // Create prompt
  const create = useCallback(async (prompt: Omit<AIPrompt, 'id' | 'createdAt' | 'updatedAt' | 'usageCount' | 'version'>) => {
    const newPrompt = await promptLibraryService.create(prompt);
    await refresh();
    return newPrompt;
  }, [refresh]);

  // Update prompt
  const update = useCallback(async (id: string, updates: Partial<AIPrompt>) => {
    const updated = await promptLibraryService.update(id, updates);
    await refresh();
    return updated;
  }, [refresh]);

  // Delete prompt
  const deletePrompt = useCallback(async (id: string) => {
    const success = await promptLibraryService.delete(id);
    if (success) await refresh();
    return success;
  }, [refresh]);

  // Increment usage
  const incrementUsage = useCallback(async (id: string) => {
    await promptLibraryService.incrementUsage(id);
    await refresh();
  }, [refresh]);

  // Toggle favorite
  const toggleFavorite = useCallback(async (id: string) => {
    await promptLibraryService.toggleFavorite(id);
    await refresh();
  }, [refresh]);

  // Update effectiveness
  const updateEffectiveness = useCallback(async (id: string, rating: 1 | 2 | 3 | 4 | 5) => {
    await promptLibraryService.updateEffectiveness(id, rating);
    await refresh();
  }, [refresh]);

  return {
    prompts,
    loading,
    refresh,
    getById,
    getByTool,
    getByCategory,
    getFavorites,
    create,
    update,
    delete: deletePrompt,
    incrementUsage,
    toggleFavorite,
    updateEffectiveness
  };
};

// Helper: Substitute variables in prompt text
export const substituteVariables = (
  promptText: string,
  variables: Record<string, string>
): string => {
  let result = promptText;
  
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    result = result.replace(regex, value);
  });
  
  return result;
};

// Helper: Extract variables from prompt text
export const extractVariables = (promptText: string): string[] => {
  const regex = /{{(\w+)}}/g;
  const matches = promptText.matchAll(regex);
  return Array.from(matches, m => m[1]);
};

// Helper: Validate required variables
export const validateVariables = (
  variables: PromptVariable[],
  values: Record<string, string>
): { valid: boolean; missing: string[] } => {
  const required = variables.filter(v => v.required);
  const missing = required
    .filter(v => !values[v.name] || values[v.name].trim() === '')
    .map(v => v.name);
  
  return {
    valid: missing.length === 0,
    missing
  };
};

// Helper: Get default values
export const getDefaultValues = (variables: PromptVariable[]): Record<string, string> => {
  const defaults: Record<string, string> = {};
  variables.forEach(v => {
    if (v.defaultValue) {
      defaults[v.name] = v.defaultValue;
    }
  });
  return defaults;
};
