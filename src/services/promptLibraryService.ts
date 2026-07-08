// src/services/promptLibraryService.ts - v2.0.7 SQLITE VERSION
// AI Prompt Library service using SQLite

import Database from '@tauri-apps/plugin-sql';
import { AIPrompt, AIModel, ToolIntegration, PromptCategory } from '../types';

let db: Database | null = null;

const setPromptLibraryDatabase = (database: Database) => {
  db = database;
};

const generateId = (): string => {
  return `prompt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Convert DB row to AIPrompt object
const rowToPrompt = (row: any): AIPrompt => ({
  id: row.id,
  title: row.title,
  description: row.description || '',
  category: row.category as PromptCategory,
  tags: row.tags ? JSON.parse(row.tags) : [],
  promptText: row.prompt_text,
  systemPrompt: row.system_prompt || undefined,
  variables: row.variables ? JSON.parse(row.variables) : [],
  usableIn: row.usable_in ? JSON.parse(row.usable_in) : [],
  isDefault: row.is_default === 1,
  meetingType: row.meeting_type || undefined,
  testedModels: row.tested_models ? JSON.parse(row.tested_models) : [],
  bestModel: row.best_model as AIModel | undefined,
  temperature: row.temperature || 0.3,
  topP: row.top_p || undefined,
  outputFormat: row.output_format || undefined,
  outputLength: row.output_length || undefined,
  exampleOutput: row.example_output || undefined,
  usageCount: row.usage_count || 0,
  lastUsed: row.last_used ? new Date(row.last_used) : undefined,
  effectiveness: row.effectiveness || 4,
  isFavorite: row.is_favorite === 1,
  whenToUse: row.when_to_use || undefined,
  exampleInput: row.example_input || undefined,
  isPrivate: row.is_private === 1,
  version: row.version || 1,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at)
});

export const promptLibraryService = {
  getAll: async (): Promise<AIPrompt[]> => {
    if (!db) throw new Error('Prompt library database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM ai_prompts ORDER BY is_favorite DESC, usage_count DESC, title');
    return rows.map(rowToPrompt);
  },

  getById: async (id: string): Promise<AIPrompt | undefined> => {
    if (!db) throw new Error('Prompt library database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM ai_prompts WHERE id = ?', [id]);
    return rows.length > 0 ? rowToPrompt(rows[0]) : undefined;
  },

  getByTool: async (tool: ToolIntegration): Promise<AIPrompt[]> => {
    if (!db) throw new Error('Prompt library database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM ai_prompts WHERE usable_in LIKE ?', [`%"${tool}"%`]);
    return rows.map(rowToPrompt);
  },

  getByCategory: async (category: PromptCategory): Promise<AIPrompt[]> => {
    if (!db) throw new Error('Prompt library database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM ai_prompts WHERE category = ?', [category]);
    return rows.map(rowToPrompt);
  },

  getFavorites: async (): Promise<AIPrompt[]> => {
    if (!db) throw new Error('Prompt library database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM ai_prompts WHERE is_favorite = 1 ORDER BY usage_count DESC');
    return rows.map(rowToPrompt);
  },

  create: async (prompt: Omit<AIPrompt, 'id' | 'createdAt' | 'updatedAt' | 'usageCount' | 'version'>): Promise<AIPrompt> => {
    if (!db) throw new Error('Prompt library database not initialized');
    
    const newPrompt: AIPrompt = {
      ...prompt,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      usageCount: 0,
      version: 1
    };

    await db.execute(
      `INSERT INTO ai_prompts (
        id, title, description, category, tags, prompt_text, system_prompt, variables,
        usable_in, is_default, meeting_type, tested_models, best_model, temperature,
        top_p, output_format, output_length, example_output, usage_count, last_used,
        effectiveness, is_favorite, when_to_use, example_input, is_private, version,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newPrompt.id,
        newPrompt.title,
        newPrompt.description,
        newPrompt.category,
        JSON.stringify(newPrompt.tags),
        newPrompt.promptText,
        newPrompt.systemPrompt || null,
        JSON.stringify(newPrompt.variables),
        JSON.stringify(newPrompt.usableIn),
        newPrompt.isDefault ? 1 : 0,
        newPrompt.meetingType || null,
        JSON.stringify(newPrompt.testedModels),
        newPrompt.bestModel || null,
        newPrompt.temperature,
        newPrompt.topP || null,
        newPrompt.outputFormat || null,
        newPrompt.outputLength || null,
        newPrompt.exampleOutput || null,
        newPrompt.usageCount,
        newPrompt.lastUsed ? newPrompt.lastUsed.toISOString() : null,
        newPrompt.effectiveness,
        newPrompt.isFavorite ? 1 : 0,
        newPrompt.whenToUse || null,
        newPrompt.exampleInput || null,
        newPrompt.isPrivate ? 1 : 0,
        newPrompt.version,
        newPrompt.createdAt.toISOString(),
        newPrompt.updatedAt.toISOString()
      ]
    );

    return newPrompt;
  },

  update: async (id: string, updates: Partial<AIPrompt>): Promise<AIPrompt | null> => {
    if (!db) throw new Error('Prompt library database not initialized');
    
    const existing = await promptLibraryService.getById(id);
    if (!existing) return null;

    const updated: AIPrompt = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
      version: existing.version + 1
    };

    await db.execute(
      `UPDATE ai_prompts SET
        title = ?, description = ?, category = ?, tags = ?, prompt_text = ?,
        system_prompt = ?, variables = ?, usable_in = ?, is_default = ?,
        meeting_type = ?, tested_models = ?, best_model = ?, temperature = ?,
        top_p = ?, output_format = ?, output_length = ?, example_output = ?,
        usage_count = ?, last_used = ?, effectiveness = ?, is_favorite = ?,
        when_to_use = ?, example_input = ?, is_private = ?, version = ?, updated_at = ?
      WHERE id = ?`,
      [
        updated.title,
        updated.description,
        updated.category,
        JSON.stringify(updated.tags),
        updated.promptText,
        updated.systemPrompt || null,
        JSON.stringify(updated.variables),
        JSON.stringify(updated.usableIn),
        updated.isDefault ? 1 : 0,
        updated.meetingType || null,
        JSON.stringify(updated.testedModels),
        updated.bestModel || null,
        updated.temperature,
        updated.topP || null,
        updated.outputFormat || null,
        updated.outputLength || null,
        updated.exampleOutput || null,
        updated.usageCount,
        updated.lastUsed ? updated.lastUsed.toISOString() : null,
        updated.effectiveness,
        updated.isFavorite ? 1 : 0,
        updated.whenToUse || null,
        updated.exampleInput || null,
        updated.isPrivate ? 1 : 0,
        updated.version,
        updated.updatedAt.toISOString(),
        id
      ]
    );

    return updated;
  },

  delete: async (id: string): Promise<boolean> => {
    if (!db) throw new Error('Prompt library database not initialized');
    await db.execute('DELETE FROM ai_prompts WHERE id = ?', [id]);
    return true;
  },

  incrementUsage: async (id: string): Promise<void> => {
    if (!db) throw new Error('Prompt library database not initialized');
    await db.execute(
      'UPDATE ai_prompts SET usage_count = usage_count + 1, last_used = ? WHERE id = ?',
      [new Date().toISOString(), id]
    );
  },

  toggleFavorite: async (id: string): Promise<void> => {
    if (!db) throw new Error('Prompt library database not initialized');
    await db.execute(
      'UPDATE ai_prompts SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id]
    );
  },

  updateEffectiveness: async (id: string, rating: 1 | 2 | 3 | 4 | 5): Promise<void> => {
    if (!db) throw new Error('Prompt library database not initialized');
    await db.execute(
      'UPDATE ai_prompts SET effectiveness = ? WHERE id = ?',
      [rating, id]
    );
  }
};

// Export for use by dataManager during initialization
export { setPromptLibraryDatabase };
