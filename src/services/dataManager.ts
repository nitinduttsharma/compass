// src/services/dataManager.ts
// Compass v2.0.9 - SQLite with ABSOLUTE PATH for production

import Database from '@tauri-apps/plugin-sql';
import { appDataDir } from '@tauri-apps/api/path';
import type { Evidence, ActionItem, Project, Person, Scores, TeamMemberContext, CompassData, TeamMemberStats } from '../types';

class DataManager {
  private db: Database | null = null;
  private initialized: boolean = false;
  /** Timer handle for debounced score recalculation (Fix #6) */
  private scoreRecalcTimer: ReturnType<typeof setTimeout> | null = null;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      let dbPath: string;

      // Try to get Tauri app data dir, fallback to simple path
      try {
        const appDataPath = await appDataDir();
        // Ensure proper path separator between directory and filename
        dbPath = appDataPath.endsWith('/')
          ? `${appDataPath}compass.db`
          : `${appDataPath}/compass.db`;
        console.log('📂 Database path (Tauri):', dbPath);
      } catch (error) {
        // Fallback for browser/dev mode where Tauri API doesn't work
        dbPath = 'compass.db';
        console.log('📂 Database path (Fallback):', dbPath);
      }

      this.db = await Database.load(`sqlite:${dbPath}`);

      // Enable foreign key enforcement for referential integrity
      await this.db.execute('PRAGMA foreign_keys = ON');
      // Cap GROUP_CONCAT output to prevent memory bloat on large tag lists
      await this.db.execute('PRAGMA group_concat_max_len = 2000');

      // ✅ AI PROMPTS TABLE (v2.0.7)
      await this.db.execute('CREATE TABLE IF NOT EXISTS ai_prompts (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, category TEXT NOT NULL, tags TEXT, prompt_text TEXT NOT NULL, variables TEXT, usable_in TEXT NOT NULL, is_default INTEGER DEFAULT 0, meeting_type TEXT, tested_models TEXT, best_model TEXT, temperature REAL DEFAULT 0.3, usage_count INTEGER DEFAULT 0, effectiveness INTEGER DEFAULT 4, is_favorite INTEGER DEFAULT 0, last_used TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_prompts_category ON ai_prompts(category)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_prompts_favorite ON ai_prompts(is_favorite)');

      // ✅ ONENOTE DOCUMENTS TABLE (v2.0.7)
      await this.db.execute('CREATE TABLE IF NOT EXISTS onenote_documents (id TEXT PRIMARY KEY, person TEXT NOT NULL, meeting_date TEXT NOT NULL, meeting_number INTEGER NOT NULL, meeting_type TEXT NOT NULL, markdown_content TEXT NOT NULL, html_content TEXT NOT NULL, generated_at TEXT NOT NULL, prompt_used TEXT, ai_model TEXT, evidence_created INTEGER DEFAULT 0, scores_updated TEXT, actions_created INTEGER DEFAULT 0, is_current INTEGER DEFAULT 1, version INTEGER DEFAULT 1)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_onenote_person ON onenote_documents(person)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_onenote_current ON onenote_documents(is_current)');

      // ✅ RELATIONSHIP SCORES TABLE (v2.0.7 - Persistent per-person scores)
      // ✅ FIX #3: Use CREATE TABLE IF NOT EXISTS so cached scores survive restarts.
      // Previously DROP + CREATE wiped all scores on every cold start.
      await this.db.execute('CREATE TABLE IF NOT EXISTS relationship_scores (person_name TEXT PRIMARY KEY, health_score INTEGER NOT NULL, trust_signals INTEGER DEFAULT 0, last_interaction TEXT, evidence_count INTEGER DEFAULT 0, calculated_at TEXT NOT NULL, updated_at TEXT NOT NULL)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_relationship_person ON relationship_scores(person_name)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_relationship_updated ON relationship_scores(updated_at)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_relationship_calculated ON relationship_scores(calculated_at DESC)');

      // ✅ INITIALIZE SERVICES
      const { setPromptLibraryDatabase } = await import('./promptLibraryService');
      const { setOneNoteDatabase } = await import('./oneNoteDocumentService');
      setPromptLibraryDatabase(this.db);
      setOneNoteDatabase(this.db);

      // ✅ SEED DEFAULT PROMPTS - ONLY IF EMPTY (not force)
      const existingPrompts = await this.db.select<any[]>('SELECT COUNT(*) as count FROM ai_prompts WHERE is_default = 1');
      if (existingPrompts.length > 0 && existingPrompts[0].count === 0) {
        console.log('🌱 Seeding default prompts (first time)...');
        await this.initializeDefaultPrompts();
      }

      this.initialized = true;
      console.log('✅ Database initialized (foreign keys enabled)');
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  private ensureInitialized(): void {
    if (!this.db) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
  }

  async getAllPeople(): Promise<Person[]> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT * FROM people ORDER BY display_order, name`
    );

    // Map snake_case database columns to camelCase Person properties
    const people = rows.map(row => ({
      id: row.id,
      name: row.name,
      role: row.role,
      category: row.category,
      relationshipType: row.relationship_type,
      relationshipWeight: row.relationship_weight,
      reportsTo: row.reports_to,
      score: row.score || 50,
      trend: row.trend || 'stable',
      lastInteraction: row.last_interaction || '30+ days ago',
      trustSignals: row.trust_signals || 0,
      googleDocUrl: row.google_doc_url || '',
      oneNoteUrl: row.onenote_url || '',
      meetingPattern: row.meeting_pattern || '',
      colorName: row.color_name,
      displayOrder: row.display_order
    }));

    return people;
  }

  async getPersonById(id: string): Promise<Person | null> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT * FROM people WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) return null;

    const row = rows[0];
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      category: row.category,
      relationshipType: row.relationship_type,
      relationshipWeight: row.relationship_weight,
      reportsTo: row.reports_to,
      score: row.score || 50,
      trend: row.trend || 'stable',
      lastInteraction: row.last_interaction || '30+ days ago',
      trustSignals: row.trust_signals || 0,
      googleDocUrl: row.google_doc_url || '',
      oneNoteUrl: row.onenote_url || '',
      meetingPattern: row.meeting_pattern || '',
      colorName: row.color_name,
      displayOrder: row.display_order
    };
  }

  async addPerson(person: Omit<Person, 'id'>): Promise<string> {
    this.ensureInitialized();
    const id = `person-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    await this.db!.execute(
      `INSERT INTO people (id, name, role, category, relationship_type,
       relationship_weight, reports_to, google_doc_url, onenote_url,
       meeting_pattern, color_name, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, person.name, person.role, person.category,
        person.relationshipType || null, person.relationshipWeight || 50,
        person.reportsTo || null, person.googleDocUrl || null,
        person.oneNoteUrl || null, person.meetingPattern || null,
        person.colorName || null, person.displayOrder || 0
      ]
    );

    return id;
  }

  async updatePerson(id: string, updates: Partial<Person>): Promise<void> {
    this.ensureInitialized();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.role !== undefined) { fields.push('role = ?'); values.push(updates.role); }
    if (updates.category !== undefined) { fields.push('category = ?'); values.push(updates.category); }
    if (updates.relationshipType !== undefined) { fields.push('relationship_type = ?'); values.push(updates.relationshipType); }
    if (updates.relationshipWeight !== undefined) { fields.push('relationship_weight = ?'); values.push(updates.relationshipWeight); }
    if (updates.reportsTo !== undefined) { fields.push('reports_to = ?'); values.push(updates.reportsTo); }
    if (updates.googleDocUrl !== undefined) { fields.push('google_doc_url = ?'); values.push(updates.googleDocUrl); }
    if (updates.oneNoteUrl !== undefined) { fields.push('onenote_url = ?'); values.push(updates.oneNoteUrl); }
    if (updates.meetingPattern !== undefined) { fields.push('meeting_pattern = ?'); values.push(updates.meetingPattern); }
    if (updates.colorName !== undefined) { fields.push('color_name = ?'); values.push(updates.colorName); }
    if (updates.displayOrder !== undefined) { fields.push('display_order = ?'); values.push(updates.displayOrder); }

    if (fields.length === 0) return;

    values.push(id);
    await this.db!.execute(
      `UPDATE people SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  }

  async deletePerson(id: string): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`DELETE FROM people WHERE id = ?`, [id]);
  }

  async getAllEvidence(): Promise<Evidence[]> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT e.*, GROUP_CONCAT(t.tag, ',') as tags_str,
       m.trust_points, m.gitlab_mr_id, m.gitlab_link, m.meeting_date,
       m.meeting_type, m.extraction_method, m.learning_source, m.win_type
       FROM evidence e
       LEFT JOIN evidence_tags t ON e.id = t.evidence_id
       LEFT JOIN evidence_metadata m ON e.id = m.evidence_id
       GROUP BY e.id
       ORDER BY e.date DESC
       LIMIT 1000`
    );

    return this.parseEvidenceRows(rows);
  }

  async getEvidenceByPerson(personName?: string, startDate?: string, endDate?: string): Promise<Evidence[]> {
    this.ensureInitialized();

    let query = `SELECT e.*, GROUP_CONCAT(t.tag, ',') as tags_str,
       m.trust_points, m.gitlab_mr_id, m.gitlab_link, m.meeting_date,
       m.meeting_type, m.extraction_method, m.learning_source, m.win_type
       FROM evidence e
       LEFT JOIN evidence_tags t ON e.id = t.evidence_id
       LEFT JOIN evidence_metadata m ON e.id = m.evidence_id
       WHERE 1=1`;

    const params: any[] = [];

    if (personName) {
      query += ` AND (e.person_id = ? OR e.subject = ? OR e.observer = ?)`;
      params.push(personName, personName, personName);
    }

    if (startDate) {
      query += ` AND e.date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND e.date <= ?`;
      params.push(endDate);
    }

    query += ` GROUP BY e.id ORDER BY e.date DESC`;

    const rows = await this.db!.select<any[]>(query, params);
    return this.parseEvidenceRows(rows);
  }

  async getEvidenceByDirection(direction: 'about-me' | 'about-them'): Promise<Evidence[]> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT e.*, GROUP_CONCAT(t.tag, ',') as tags_str,
       m.trust_points, m.gitlab_mr_id, m.gitlab_link, m.meeting_date,
       m.meeting_type, m.extraction_method, m.learning_source, m.win_type
       FROM evidence e
       LEFT JOIN evidence_tags t ON e.id = t.evidence_id
       LEFT JOIN evidence_metadata m ON e.id = m.evidence_id
       WHERE e.direction = ?
       GROUP BY e.id
       ORDER BY e.date DESC
       LIMIT 1000`,
      [direction]
    );

    return this.parseEvidenceRows(rows);
  }

  addEvidence(item: Omit<Evidence, 'id'>): void {
    this.addEvidenceAsync(item)
      .catch(err => console.error('Failed to add evidence:', err));
  }

  // ✅ NUCLEAR FIX: Remove nested transactions entirely
  async addEvidenceAsync(item: Omit<Evidence, 'id'>): Promise<string> {
    this.ensureInitialized();
    const id = `ev-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      // ✅ NO TRANSACTION - Let SQLite handle it
      // Step 1: Insert main evidence record
      await this.db!.execute(
        `INSERT INTO evidence (id, title, description, date, category, priority,
         impact, source, direction, subject, observer, person_id, verified,
         promotion_relevance, source_url, confidence)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          item.title,
          item.description,
          item.date,
          item.category,
          item.priority,
          item.impact || null,
          item.source,
          item.direction,
          item.subject,
          item.observer,
          item.person || null,
          item.verified ? 1 : 0,
          item.promotionRelevance || 50,
          item.sourceUrl || null,
          item.confidence || 50
        ]
      );

      // Step 2: Insert tags (if exist) - separate statements
      if (item.tags && item.tags.length > 0) {
        for (const tag of item.tags) {
          try {
            await this.db!.execute(
              `INSERT INTO evidence_tags (evidence_id, tag) VALUES (?, ?)`,
              [id, tag]
            );
          } catch (tagError) {
            console.warn(`⚠️ Tag save failed for "${tag}":`, tagError);
          }
        }
      }

      // Step 3: Insert metadata (if exists) - separate statement
      if (item.metadata) {
        try {
          await this.db!.execute(
            `INSERT INTO evidence_metadata (evidence_id, trust_points, gitlab_mr_id,
             gitlab_link, meeting_date, meeting_type, extraction_method,
             learning_source, win_type, metadata_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              item.metadata.trustPoints || 0,
              item.metadata.gitlabMRId || null,
              item.metadata.gitlabLink || null,
              item.metadata.meetingDate || null,
              item.metadata.meetingType || null,
              item.metadata.extractionMethod || null,
              item.metadata.learningSource || null,
              item.metadata.winType || null,
              JSON.stringify(item.metadata)
            ]
          );
        } catch (metaError) {
          console.warn('⚠️ Metadata save failed:', metaError);
        }
      }

      // Debounced score recalculation — prevents N full evidence scans
      // during bulk imports. Only runs 2s after the last addEvidenceAsync call.
      if (item.direction === 'about-me') {
        this.scheduleScoreRecalculation();
      }

      window.dispatchEvent(new CustomEvent('evidence-saved', { detail: { id, item } }));

      return id;
    } catch (error) {
      console.error('❌ CRITICAL: Failed to save evidence:', error);
      console.error('Evidence item:', item);
      throw error;
    }
  }

  updateEvidence(id: string, updates: Partial<Evidence>): void {
    this.updateEvidenceAsync(id, updates)
      .catch(err => console.error('Failed to update evidence:', err));
  }

  async updateEvidenceAsync(id: string, updates: Partial<Evidence>): Promise<void> {
    this.ensureInitialized();

    await this.db!.execute('BEGIN TRANSACTION');

    try {
      const fields: string[] = [];
      const values: any[] = [];

      if (updates.title !== undefined) { fields.push('title = ?'); values.push(updates.title); }
      if (updates.description !== undefined) { fields.push('description = ?'); values.push(updates.description); }
      if (updates.date !== undefined) { fields.push('date = ?'); values.push(updates.date); }
      if (updates.category !== undefined) { fields.push('category = ?'); values.push(updates.category); }
      if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
      if (updates.impact !== undefined) { fields.push('impact = ?'); values.push(updates.impact); }
      if (updates.verified !== undefined) { fields.push('verified = ?'); values.push(updates.verified ? 1 : 0); }
      if (updates.promotionRelevance !== undefined) { fields.push('promotion_relevance = ?'); values.push(updates.promotionRelevance); }

      if (fields.length > 0) {
        values.push(id);
        await this.db!.execute(
          `UPDATE evidence SET ${fields.join(', ')} WHERE id = ?`,
          values
        );
      }

      if (updates.tags !== undefined) {
        await this.db!.execute(`DELETE FROM evidence_tags WHERE evidence_id = ?`, [id]);
        for (const tag of updates.tags) {
          await this.db!.execute(
            `INSERT INTO evidence_tags (evidence_id, tag) VALUES (?, ?)`,
            [id, tag]
          );
        }
      }

      await this.db!.execute('COMMIT');
      await this.recalculateScores();
    } catch (error) {
      await this.db!.execute('ROLLBACK');
      throw error;
    }
  }

  deleteEvidence(id: string): void {
    this.deleteEvidenceAsync(id)
      .catch(err => console.error('Failed to delete evidence:', err));
  }

  async deleteEvidenceAsync(id: string): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`DELETE FROM evidence WHERE id = ?`, [id]);
    await this.recalculateScores();
  }

  private parseEvidenceRows(rows: any[]): Evidence[] {
    return rows.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      date: row.date,
      category: row.category,
      priority: row.priority,
      impact: row.impact,
      source: row.source,
      direction: row.direction,
      subject: row.subject,
      observer: row.observer,
      person: row.person_id,
      verified: Boolean(row.verified),
      promotionRelevance: row.promotion_relevance,
      sourceUrl: row.source_url,
      confidence: row.confidence,
      tags: row.tags_str ? row.tags_str.split(',').filter(Boolean) : [],
      metadata: {
        trustPoints: row.trust_points,
        gitlabMRId: row.gitlab_mr_id,
        gitlabLink: row.gitlab_link,
        meetingDate: row.meeting_date,
        meetingType: row.meeting_type,
        extractionMethod: row.extraction_method,
        learningSource: row.learning_source,
        winType: row.win_type
      }
    }));
  }

  async getAllActions(): Promise<ActionItem[]> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT * FROM actions ORDER BY
       CASE priority
         WHEN 'critical' THEN 1
         WHEN 'important' THEN 2
         WHEN 'opportunity' THEN 3
       END,
       due_date`
    );

    return rows.map(r => ({
      id: r.id,
      priority: r.priority,
      item: r.item,
      category: r.category,
      impact: r.impact,
      person: r.person_id,
      dueDate: r.due_date,
      completed: Boolean(r.completed),
      createdDate: r.created_at,
      source: r.source
    }));
  }

  addAction(action: Omit<ActionItem, 'id' | 'createdDate'>): void {
    this.addActionAsync(action)
      .catch(err => console.error('Failed to add action:', err));
  }

  async addActionAsync(action: Omit<ActionItem, 'id' | 'createdDate'>): Promise<string> {
    this.ensureInitialized();
    const id = `act-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const completedValue = action.completed === true ? 1 : 0;

    await this.db!.execute(
      `INSERT INTO actions (id, priority, item, category, impact, person_id,
       due_date, source, completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        action.priority,
        action.item,
        action.category || null,
        action.impact || null,
        action.person || null,
        action.dueDate || null,
        action.source || 'manual',
        completedValue
      ]
    );

    return id;
  }

  updateAction(id: string, updates: Partial<ActionItem>): void {
    this.updateActionAsync(id, updates)
      .catch(err => console.error('Failed to update action:', err));
  }

  async updateActionAsync(id: string, updates: Partial<ActionItem>): Promise<void> {
    this.ensureInitialized();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
    if (updates.item !== undefined) { fields.push('item = ?'); values.push(updates.item); }
    if (updates.completed !== undefined) {
      fields.push('completed = ?');
      values.push(updates.completed ? 1 : 0);
    }
    if (updates.category !== undefined) { fields.push('category = ?'); values.push(updates.category); }
    if (updates.impact !== undefined) { fields.push('impact = ?'); values.push(updates.impact); }
    if (updates.person !== undefined) { fields.push('person_id = ?'); values.push(updates.person); }

    if (fields.length === 0) return;

    values.push(id);
    await this.db!.execute(
      `UPDATE actions SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  }

  toggleActionComplete(id: string): void {
    this.toggleActionCompleteAsync(id)
      .catch(err => console.error('Failed to toggle action:', err));
  }

  async toggleActionCompleteAsync(id: string): Promise<void> {
    this.ensureInitialized();
    const actions = await this.db!.select<any[]>(
      `SELECT * FROM actions WHERE id = ?`,
      [id]
    );

    if (actions.length === 0) return;

    const action = actions[0];
    const newCompleted = action.completed ? 0 : 1;

    await this.db!.execute(
      `UPDATE actions SET completed = ? WHERE id = ?`,
      [newCompleted, id]
    );
  }

  deleteAction(id: string): void {
    this.deleteActionAsync(id)
      .catch(err => console.error('Failed to delete action:', err));
  }

  async deleteActionAsync(id: string): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`DELETE FROM actions WHERE id = ?`, [id]);
  }

  completeAction(id: string): void {
    this.toggleActionComplete(id);
  }

  async getAllProjects(): Promise<Project[]> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT * FROM projects ORDER BY quarter DESC, priority`
    );

    return rows.map(r => ({
      id: r.id,
      name: r.name,
      dri: r.dri,
      status: r.status,
      completion: r.completion,
      quarter: r.quarter,
      priority: r.priority,
      targetDate: r.target_date,
      blockers: r.blockers,
      description: r.description,
      lastUpdated: r.updated_at
    }));
  }

  addProject(project: Omit<Project, 'id' | 'lastUpdated'>): void {
    this.addProjectAsync(project)
      .catch(err => console.error('Failed to add project:', err));
  }

  async addProjectAsync(project: Omit<Project, 'id' | 'lastUpdated'>): Promise<string> {
    this.ensureInitialized();
    const id = `proj-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    await this.db!.execute(
      `INSERT INTO projects (id, name, dri, status, completion, quarter,
       priority, target_date, blockers, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, project.name, project.dri, project.status, project.completion || 0,
        project.quarter, project.priority, project.targetDate || null,
        project.blockers || null, project.description || null
      ]
    );

    return id;
  }

  updateProject(id: string, updates: Partial<Project>): void {
    this.updateProjectAsync(id, updates)
      .catch(err => console.error('Failed to update project:', err));
  }

  async updateProjectAsync(id: string, updates: Partial<Project>): Promise<void> {
    this.ensureInitialized();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.dri !== undefined) { fields.push('dri = ?'); values.push(updates.dri); }
    if (updates.status !== undefined) { fields.push('status = ?'); values.push(updates.status); }
    if (updates.completion !== undefined) { fields.push('completion = ?'); values.push(updates.completion); }
    if (updates.quarter !== undefined) { fields.push('quarter = ?'); values.push(updates.quarter); }
    if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
    if (updates.targetDate !== undefined) { fields.push('target_date = ?'); values.push(updates.targetDate); }
    if (updates.blockers !== undefined) { fields.push('blockers = ?'); values.push(updates.blockers); }
    if (updates.description !== undefined) { fields.push('description = ?'); values.push(updates.description); }

    if (fields.length === 0) return;

    values.push(id);
    await this.db!.execute(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  }

  deleteProject(id: string): void {
    this.deleteProjectAsync(id)
      .catch(err => console.error('Failed to delete project:', err));
  }

  async deleteProjectAsync(id: string): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`DELETE FROM projects WHERE id = ?`, [id]);
  }

  async getScores(): Promise<Scores> {
    this.ensureInitialized();
    const results = await this.db!.select<any[]>(
      `SELECT * FROM scores WHERE id = 1`
    );

    if (results.length === 0) {
      return {
        overall: 50,
        technical: 50,
        leadership: 50,
        strategic: 50,
        delivery: 50,
        lastUpdated: new Date().toISOString()
      };
    }

    return {
      overall: results[0].overall,
      technical: results[0].technical,
      leadership: results[0].leadership,
      strategic: results[0].strategic,
      delivery: results[0].delivery,
      lastUpdated: results[0].updated_at || new Date().toISOString()
    };
  }

  updateScores(scores: Scores): void {
    this.updateScoresAsync(scores).catch(err => console.error('Failed to update scores:', err));
  }

  async updateScoresAsync(scores: Scores): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(
      `UPDATE scores SET overall = ?, technical = ?, leadership = ?,
       strategic = ?, delivery = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`,
      [scores.overall, scores.technical, scores.leadership, scores.strategic, scores.delivery]
    );
  }

  private readonly PRIORITY_POINTS: Record<string, number> = { high: 12, medium: 5, low: 2 };

  private decayFactor(date: string): number {
    const ageDays = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
    if (ageDays <= 30)  return 1.00;
    if (ageDays <= 60)  return 0.75;
    if (ageDays <= 90)  return 0.50;
    if (ageDays <= 180) return 0.25;
    return 0.10;
  }

  private computeWeightedScore(items: Evidence[]): number {
    if (items.length === 0) return 40;
    const now = Date.now();
    const rawPoints = items.reduce((sum, item) => {
      const base = this.PRIORITY_POINTS[item.priority] ?? 2;
      const relevanceScale = (item.promotionRelevance ?? 50) / 100;
      return sum + base * relevanceScale * this.decayFactor(item.date);
    }, 0);
    const recentCount = items.filter(i =>
      Math.floor((now - new Date(i.date).getTime()) / (1000 * 60 * 60 * 24)) <= 30
    ).length;
    const recencyRatio = recentCount / items.length;
    const base = 40 + Math.log10(rawPoints + 1) * 26;
    const recencyAdj = (recencyRatio - 0.05) * 15;
    return Math.round(Math.min(Math.max(base + recencyAdj, 40), 95));
  }

  async getEvidenceStats(): Promise<{ total: number; technical: number; coaching: number; strategic: number; delivery: number; leadership: number }> {
    this.ensureInitialized();
    const rows = await this.db!.select<any[]>(
      `SELECT category, COUNT(*) as count FROM evidence GROUP BY category`
    );
    const stats = { total: 0, technical: 0, coaching: 0, strategic: 0, delivery: 0, leadership: 0 };
    rows.forEach(r => {
      stats.total += r.count;
      if (r.category in stats) (stats as any)[r.category] = r.count;
    });
    return stats;
  }

  /**
   * Schedule a debounced score recalculation.
   * Multiple rapid calls (e.g. bulk import) collapse into a single execution
   * 2 seconds after the last call, preventing N redundant full evidence scans.
   */
  private scheduleScoreRecalculation(): void {
    if (this.scoreRecalcTimer !== null) {
      clearTimeout(this.scoreRecalcTimer);
    }
    this.scoreRecalcTimer = setTimeout(async () => {
      this.scoreRecalcTimer = null;
      try {
        await this.recalculateScores();
      } catch (err) {
        console.error('❌ Debounced score recalculation failed:', err);
      }
    }, 2000);
  }

  async recalculateScores(): Promise<void> {
    this.ensureInitialized();

    const myEvidence = await this.getEvidenceByDirection('about-me');

    const technical  = myEvidence.filter(e => e.category === 'technical');
    const coaching   = myEvidence.filter(e => e.category === 'coaching');
    const strategic  = myEvidence.filter(e => e.category === 'strategic');
    const delivery   = myEvidence.filter(e => e.category === 'delivery');
    const leadership = myEvidence.filter(e => e.category === 'leadership');

    const techScore       = this.computeWeightedScore(technical);
    const leadershipScore = this.computeWeightedScore([...coaching, ...leadership]);
    const stratScore      = this.computeWeightedScore(strategic);
    const delivScore      = this.computeWeightedScore(delivery);

    // Weighted overall: leadership + strategic are heavier for Senior Manager track
    const overall = Math.round(
      techScore       * 0.20 +
      leadershipScore * 0.30 +
      stratScore      * 0.30 +
      delivScore      * 0.20
    );

    await this.db!.execute(
      `UPDATE scores SET overall = ?, technical = ?, leadership = ?,
       strategic = ?, delivery = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`,
      [overall, techScore, leadershipScore, stratScore, delivScore]
    );

    window.dispatchEvent(new CustomEvent('scores-updated', {
      detail: { overall, techScore, leadershipScore, stratScore, delivScore }
    }));
  }

  getTeamContext(personName: string): TeamMemberContext | undefined {
    const cached = localStorage.getItem('compass-data-v1');
    if (!cached) return undefined;
    const data = JSON.parse(cached);
    return data.teamContext?.find((tc: TeamMemberContext) => tc.personName === personName);
  }

  updateTeamContext(personName: string, context: Partial<TeamMemberContext>): void {
    const cached = localStorage.getItem('compass-data-v1');
    if (!cached) return;

    const data = JSON.parse(cached);
    if (!data.teamContext) data.teamContext = [];

    const existingIndex = data.teamContext.findIndex((tc: TeamMemberContext) => tc.personName === personName);

    if (existingIndex >= 0) {
      data.teamContext[existingIndex] = {
        ...data.teamContext[existingIndex],
        ...context,
        personName,
        lastUpdated: new Date().toISOString()
      };
    } else {
      data.teamContext.push({
        personName,
        currentRole: context.currentRole || '',
        targetRole: context.targetRole || 'TBD',
        targetDate: context.targetDate || 'TBD',
        keyFocus: context.keyFocus || [],
        recentWins: context.recentWins || [],
        developmentNeeds: context.developmentNeeds || [],
        lastUpdated: new Date().toISOString()
      });
    }

    localStorage.setItem('compass-data-v1', JSON.stringify(data));
  }

  deleteTeamContext(personName: string): void {
    const cached = localStorage.getItem('compass-data-v1');
    if (!cached) return;

    const data = JSON.parse(cached);
    if (!data.teamContext) return;

    data.teamContext = data.teamContext.filter((tc: TeamMemberContext) => tc.personName !== personName);
    localStorage.setItem('compass-data-v1', JSON.stringify(data));
  }

  loadAll(): CompassData | null {
    const cached = localStorage.getItem('compass-data-v1');
    if (cached) {
      return JSON.parse(cached);
    }

    return {
      evidence: [],
      actions: [],
      projects: [],
      scores: {
        overall: 50, technical: 50, leadership: 50, strategic: 50, delivery: 50,
        lastUpdated: new Date().toISOString()
      },
      teamPerformance: [],
      people: [],
      teamContext: [],
      version: '2.0.0',
      lastBackup: new Date().toISOString()
    };
  }

  saveAll(data?: CompassData): void {
    if (data) {
      localStorage.setItem('compass-data-v1', JSON.stringify(data));
    }
  }

  async syncCacheFromDatabase(): Promise<void> {
    try {
      const data: CompassData = {
        evidence: await this.getAllEvidence(),
        actions: await this.getAllActions(),
        projects: await this.getAllProjects(),
        scores: await this.getScores(),
        teamPerformance: [],
        people: await this.getAllPeople(),
        teamContext: [],
        version: '2.0.0',
        lastBackup: new Date().toISOString()
      };

      localStorage.setItem('compass-data-v1', JSON.stringify(data));
    } catch (error) {
      console.error('❌ Failed to sync cache:', error);
    }
  }

  async saveRelationshipScore(personName: string, healthScore: number, trustSignals: number, evidenceCount: number): Promise<void> {
    this.ensureInitialized();
    const now = new Date().toISOString();

    await this.db!.execute(
      `INSERT OR REPLACE INTO relationship_scores
       (person_name, health_score, trust_signals, last_interaction, evidence_count, calculated_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [personName, healthScore, trustSignals, now, evidenceCount, now, now]
    );

    localStorage.setItem(`compass-relationship-score-${personName}`, String(healthScore));
  }

  async getRelationshipScore(personName: string): Promise<number | null> {
    this.ensureInitialized();
    const result = await this.db!.select<any[]>(
      'SELECT health_score FROM relationship_scores WHERE person_name = ?',
      [personName]
    );
    return result.length > 0 ? result[0].health_score : null;
  }

  calculateRelationshipScore(personName: string, evidence?: Evidence[]): number {
    // 🎯 FIRST: Check if we have a persisted score
    // This prevents scores from changing when other people's notes are generated
    const persistedScore = this.getRelationshipScoreSync(personName);
    if (persistedScore !== null) {
      return persistedScore;
    }

    // If no persisted score, calculate on-the-fly
    if (!evidence) {
      const cached = this.loadAll();
      evidence = cached?.evidence || [];
    }

    const personEvidence = evidence.filter(e =>
      e.subject === personName ||
      e.person === personName ||
      (e.observer === personName && e.direction === 'about-me')
    );

    let score = 50;

    const trustSignals = personEvidence.filter(e =>
      e.tags?.includes('trust-signal') && e.metadata?.trustPoints
    );
    const trustPoints = trustSignals.reduce((sum, e) => sum + (e.metadata?.trustPoints || 0), 0);
    score += Math.min(trustPoints, 15);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentInteractions = personEvidence.filter(e => new Date(e.date) >= sevenDaysAgo);
    if (recentInteractions.length > 0) score += 5;

    score += personEvidence.filter(e => e.priority === 'high').length * 3;
    score += personEvidence.filter(e => e.priority === 'medium').length * 1.5;

    return Math.min(Math.max(Math.round(score), 40), 100);
  }

  getRelationshipScoreSync(personName: string): number | null {
    if (!this.db) return null;
    try {
      const cached = localStorage.getItem(`compass-relationship-score-${personName}`);
      return cached ? parseInt(cached) : null;
    } catch {
      return null;
    }
  }

  calculateLeadershipScores(evidence: Evidence[]): Scores {
    const myEvidence = evidence.filter(e =>
      e.direction === 'about-me' ||
      e.subject === 'Nitin Dutt Sharma' ||
      e.subject === 'Self'
    );

    const technical  = myEvidence.filter(e => e.category === 'technical');
    const coaching   = myEvidence.filter(e => e.category === 'coaching');
    const strategic  = myEvidence.filter(e => e.category === 'strategic');
    const delivery   = myEvidence.filter(e => e.category === 'delivery');
    const leadership = myEvidence.filter(e => e.category === 'leadership');

    const techScore       = this.computeWeightedScore(technical);
    const leadershipScore = this.computeWeightedScore([...coaching, ...leadership]);
    const stratScore      = this.computeWeightedScore(strategic);
    const delivScore      = this.computeWeightedScore(delivery);

    return {
      overall: Math.round(
        techScore       * 0.20 +
        leadershipScore * 0.30 +
        stratScore      * 0.30 +
        delivScore      * 0.20
      ),
      technical: techScore,
      leadership: leadershipScore,
      strategic: stratScore,
      delivery: delivScore,
      lastUpdated: new Date().toISOString()
    };
  }

  calculateEvidenceStats(evidence: Evidence[]) {
    return {
      total: evidence.length,
      technical: evidence.filter(e => e.category === 'technical').length,
      coaching: evidence.filter(e => e.category === 'coaching').length,
      strategic: evidence.filter(e => e.category === 'strategic').length,
      delivery: evidence.filter(e => e.category === 'delivery').length,
      leadership: evidence.filter(e => e.category === 'leadership').length
    };
  }

  getRecentInteraction(personName: string, evidence: Evidence[]): string {
    const personEvidence = evidence.filter(e =>
      e.subject === personName ||
      e.person === personName ||
      e.observer === personName
    );

    if (personEvidence.length === 0) return '30+ days ago';

    const dates = personEvidence.map(e => new Date(e.date));
    const mostRecent = new Date(Math.max(...dates.map(d => d.getTime())));

    const now = new Date();
    const diffDays = Math.floor((now.getTime() - mostRecent.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return '30+ days ago';
  }

  getTrustSignals(personName: string, evidence: Evidence[]): number {
    const result = this.getTrustSignalsBidirectional(personName, evidence);
    return result.total;
  }

  getTrustSignalsBidirectional(personName: string, evidence: Evidence[]): {
    total: number;
    theyTrustMe: number;
    iTrustThem: number;
    theyTrustMeItems: Evidence[];
    iTrustThemItems: Evidence[];
  } {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const isTrustSignal = (e: Evidence) => (
      e.tags?.includes('trust-signal') ||
      (
        (e.priority === 'high' || e.priority === 'medium') &&
        (e.category === 'coaching' || e.category === 'strategic' || e.category === 'leadership') &&
        e.verified === true
      )
    ) && new Date(e.date) >= ninetyDaysAgo;

    // Trust signals they gave me (they observed trust in me)
    const theyTrustMeItems = evidence.filter(e =>
      (e.subject === 'Nitin Sharma' || e.subject === 'Nitin Dutt Sharma') &&
      e.observer === personName &&
      e.direction === 'about-me' &&
      isTrustSignal(e)
    );

    // Trust signals I gave them (I observed trust in them)
    const iTrustThemItems = evidence.filter(e =>
      e.subject === personName &&
      (e.observer === 'Nitin Sharma' || e.observer === 'Nitin Dutt Sharma') &&
      e.direction === 'about-them' &&
      isTrustSignal(e)
    );

    return {
      total: theyTrustMeItems.length + iTrustThemItems.length,
      theyTrustMe: theyTrustMeItems.length,
      iTrustThem: iTrustThemItems.length,
      theyTrustMeItems: theyTrustMeItems.slice(0, 5),
      iTrustThemItems: iTrustThemItems.slice(0, 5)
    };
  }

  calculateTrend(personName: string, evidence: Evidence[]): 'up' | 'down' | 'stable' {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const recentEvidence = evidence.filter(e =>
      (e.subject === personName || e.person === personName) &&
      new Date(e.date) >= thirtyDaysAgo
    );

    const previousEvidence = evidence.filter(e =>
      (e.subject === personName || e.person === personName) &&
      new Date(e.date) >= sixtyDaysAgo &&
      new Date(e.date) < thirtyDaysAgo
    );

    if (recentEvidence.length > previousEvidence.length + 2) return 'up';
    if (recentEvidence.length < previousEvidence.length - 2) return 'down';
    return 'stable';
  }

  calculateTeamMemberStats(personName: string, evidence: Evidence[]): TeamMemberStats {
    const aboutThemEvidence = evidence.filter(e =>
      e.direction === 'about-them' &&
      (e.subject === personName || e.person === personName)
    );

    const calculateScore = (items: Evidence[]): number => {
      let score = 50;
      const highPriority = items.filter(i => i.priority === 'high').length;
      const mediumPriority = items.filter(i => i.priority === 'medium').length;

      score += highPriority * 5;
      score += mediumPriority * 2;

      return Math.min(Math.max(score, 40), 100);
    };

    const technicalItems = aboutThemEvidence.filter(e => e.category === 'technical');
    const coachingItems = aboutThemEvidence.filter(e => e.category === 'coaching' || e.category === 'leadership');
    const strategicItems = aboutThemEvidence.filter(e => e.category === 'strategic');
    const deliveryItems = aboutThemEvidence.filter(e => e.category === 'delivery');

    return {
      evidenceItems: aboutThemEvidence.length,
      technicalItems: technicalItems.length,
      coachingMoments: coachingItems.length,
      strategicItems: strategicItems.length,
      deliveryItems: deliveryItems.length,
      technical: calculateScore(technicalItems),
      leadership: calculateScore(coachingItems),
      communication: calculateScore([...coachingItems, ...strategicItems]),
      strategic: calculateScore(strategicItems),
      promotionReadiness: 50
    };
  }

  getMeetingContext(personName: string, data: CompassData) {
    const openActions = data.actions
      .filter(a => !a.completed && a.person === personName)
      .map(a => a.item)
      .slice(0, 5);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentSignals = data.evidence
      .filter(e =>
        (e.subject === personName || e.person === personName || e.observer === personName) &&
        new Date(e.date) >= thirtyDaysAgo
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
      .map(e => `${e.title} (${new Date(e.date).toLocaleDateString()})`);

    return {
      openActions,
      recentSignals
    };
  }

  async bulkImportEvidence(items: Omit<Evidence, 'id'>[]): Promise<number> {
    for (const item of items) {
      await this.addEvidenceAsync(item);
    }
    window.dispatchEvent(new CustomEvent('evidence-saved', { detail: { bulk: true, count: items.length } }));
    return items.length;
  }

  async exportBackup(): Promise<string> {
    this.ensureInitialized();

    const data = {
      people: await this.getAllPeople(),
      evidence: await this.getAllEvidence(),
      actions: await this.getAllActions(),
      projects: await this.getAllProjects(),
      scores: await this.getScores(),
      exportedAt: new Date().toISOString(),
      version: '2.0.5'
    };

    return JSON.stringify(data, null, 2);
  }

  importBackup(jsonString: string): void {
    try {
      const data = JSON.parse(jsonString);
      localStorage.setItem('compass-data-v1', JSON.stringify(data));
    } catch (error) {
      throw new Error('Invalid backup file');
    }
  }

  processWinItems(wins: Array<{ title: string; description: string; date: string; person: string; direction: 'about-me' | 'about-them' }>): Omit<Evidence, 'id'>[] {
    return wins.map(win => ({
      title: win.title,
      description: win.description,
      category: 'delivery' as const,
      priority: 'high' as const,
      date: win.date,
      impact: 'Achievement/deliverable completed',
      source: 'onenote-generator' as const,
      direction: win.direction,
      subject: win.direction === 'about-me' ? 'Nitin Dutt Sharma' : win.person,
      observer: win.direction === 'about-me' ? win.person : 'Nitin Dutt Sharma',
      person: win.person,
      tags: ['onenote', 'win', 'achievement'],
      verified: true,
      promotionRelevance: 85
    }));
  }

  processTrustSignals(signals: Array<{ signal: string; tier: string; points: number; date: string; person: string }>): Omit<Evidence, 'id'>[] {
    return signals.map(signal => ({
      title: signal.signal,
      description: `Trust signal: ${signal.signal}`,
      category: 'leadership' as const,
      priority: signal.tier === 'high' ? 'high' as const : 'medium' as const,
      date: signal.date,
      impact: `Trust building (+${signal.points} points)`,
      source: 'onenote-generator' as const,
      direction: 'about-me' as const,  // ✅ FIXED: Trust signals are about ME
      subject: 'Nitin Sharma',          // ✅ FIXED: I am the subject
      observer: signal.person,          // ✅ FIXED: They observed me
      person: signal.person,
      tags: ['onenote', 'trust-signal', `+${signal.points}pts`],
      verified: true,
      promotionRelevance: signal.tier === 'high' ? 75 : 60,
      metadata: {
        trustPoints: signal.points
      }
    }));
  }

  processOperationalKnowledge(knowledge: Array<{ title: string; description: string; date: string; link?: string; keywords: string[]; person: string }>): Omit<Evidence, 'id'>[] {
    return knowledge.map(item => ({
      title: item.title,
      description: item.description,
      category: 'technical' as const,
      priority: 'medium' as const,
      date: item.date,
      impact: 'Platform knowledge gained',
      source: 'onenote-generator' as const,
      direction: 'about-me' as const,
      subject: 'Nitin Dutt Sharma',
      observer: item.person,
      person: item.person,
      tags: ['onenote', 'operational-knowledge', ...item.keywords.slice(0, 3)],
      verified: true,
      promotionRelevance: 70,
      sourceUrl: item.link,
      metadata: {
        learningSource: item.person,
        gitlabLink: item.link
      }
    }));
  }

  async initializeDefaultPrompts(): Promise<void> {
    if (!this.db) return;
    console.log('🌱 Seeding 8 production-quality prompts to SQLite...');
    const now = new Date().toISOString();

    const prompts = [
      {
        id: 'onenote-direct-report-v2',
        title: '1:1 Direct Report Notes',
        category: 'Meeting & Communication',
        prompt_text: `You are an expert at transforming raw 1:1 meeting notes into professional, structured OneNote pages optimized for leadership development and performance reviews.

**Meeting With:** {{PERSON_NAME}} ({{PERSON_ROLE}})
**Meeting Date:** {{MEETING_DATE}}
**Meeting Number:** #{{MEETING_NUMBER}}

**RAW MEETING NOTES:**
{{RAW_NOTES}}

---

**YOUR TASK:** Create a comprehensive OneNote page with professional markdown AND structured JSON for evidence extraction.

**DEPTH REQUIREMENTS - CRITICAL:**
- EXACTLY 8-10 evidence items for theirPerformance (no more, no less)
- EXACTLY 5 evidence items for myLeadership
- Each description MUST be 2-3 sentences with specific details
- Include direct quotes from notes where available
- Show multi-meeting patterns with specific dates
- Connect behaviors to business impact

**EVIDENCE CATEGORIZATION - VERY IMPORTANT:**

COACHING I GAVE THEM → Goes in theirPerformance (evidence of THEIR growth):
- Example: "Coached on communication tone" → Subject: Brendan, Category: coaching
- Example: "Guided on visibility strategies" → Subject: Corey, Category: coaching
- Title format: "Coached on [Topic]" NOT "Coaching → to Nitin"

MY LEADERSHIP ACTIONS → Goes in myLeadership (evidence of MY strategic leadership):
- Example: "They asked for my technical advice" → Trust signal
- Example: "Created visibility opportunity by introducing them to leadership"
- Example: "Made strategic decision to delegate ClickHouse roadmap to Hari"
- Title format: "Action I took" NOT "→ to Nitin"

**OUTPUT FORMAT:**

## ONENOTE MARKDOWN:

### {{PERSON_NAME}} - TOUCHPOINTS
Last Updated: {{MEETING_DATE}}
Role Context: {{PERSON_ROLE}}

### PATTERN RECOGNITION FROM MEETINGS
[List 6-8 behavioral patterns with specific dates and examples from notes. Each pattern should show recurrence across multiple meetings where possible.]

### Value I Provide:
[List 4-5 specific ways I support their growth, with examples from the notes]

### EVIDENCE: Their Growth & Performance
[Extract 8-10 specific evidence items showing their capabilities AND coaching moments I gave them. Include:
- Technical achievements and problem-solving
- Coaching I delivered to them (put HERE, not in myLeadership!)
- Delivery wins and project completions
- Strategic contributions
- Leadership growth

IMPORTANT: When I coached them on something, this is evidence of THEIR development - put it in THIS section with:
- Title: "Coached on [Topic]" (no "→ to Nitin" - that's confusing!)
- Subject: Their name
- Category: coaching
- Direction will be auto-set to about-them

Each item must have:
- Specific date
- Observable behavior
- Business impact
- Context from notes]

### EVIDENCE: My Leadership Effectiveness
[Extract 5 evidence items showing MY leadership effectiveness - EXCLUDE routine coaching moments (those go in theirPerformance).
Include ONLY significant leadership actions:
- Strategic influence or cross-team collaboration
- Trust signals they demonstrated toward me
- Leadership decisions I made affecting them
- Visibility opportunities I created for them
Each item must show what I did and the outcome]

---

## STRUCTURED JSON:

\`\`\`json
{
  "theirPerformance": {
    "evidence": [
      // EXACTLY 8-10 ITEMS - Include technical, coaching, delivery, strategic, leadership
      // EXAMPLE - Coaching you gave them:
      // {
      //   "title": "Coached on Communication Tone",
      //   "description": "Shared Claude rewriting technique when Brendan asked for help...",
      //   "category": "coaching",
      //   "priority": "high",
      //   "date": "2025-10-27"
      // }
      {
        "title": "Specific, measurable achievement (5-10 words) - NO ARROWS OR DIRECTION in title",
        "description": "Detailed 2-3 sentence description with specific examples from notes. Include direct quotes if available. Show the 'what' and the 'why'.",
        "category": "technical|coaching|delivery|strategic|leadership",
        "priority": "high|medium|low",
        "date": "YYYY-MM-DD",
        "impact": "Specific business/team impact with measurable outcome if possible"
      }
    ],
    "scores": {
      "technical": 70-90,
      "leadership": 70-90,
      "delivery": 70-90,
      "strategic": 70-90
    }
  },
  "myLeadership": {
    "evidence": [
      // EXACTLY 5 ITEMS - Strategic leadership only (NOT routine coaching!)
      {
        "title": "Strategic leadership action (5-8 words, no arrows)",
        "description": "What I did, why it matters, observable outcome. 2-3 sentences with specifics.",
        "category": "leadership|strategic",
        "priority": "high|medium",
        "date": "YYYY-MM-DD",
        "impact": "Strategic or team-wide benefit",
        "promotionRelevance": 70-90
      }
    ]
  },
  "actions": [
    {
      "title": "Specific action from meeting",
      "owner": "{{PERSON_NAME}}|Nitin Sharma",
      "dueDate": "YYYY-MM-DD",
      "priority": "high|medium|low"
    }
  ]
}
\`\`\`

**QUALITY STANDARDS:**
✅ Each evidence item = 2-3 sentences minimum
✅ Include specific dates from notes
✅ Use direct quotes where impactful
✅ Show patterns across multiple meetings
✅ Connect to business/team impact
✅ Scores reflect actual performance from notes
✅ EXACTLY 8-10 items (do not exceed 10 to maintain readability)
✅ Promotion-relevant items score 8-10

**CRITICAL:** Extract exactly 8-10 evidence items from notes. Prioritize quality over quantity - each item should be promotion-relevant.`,
        usable_in: '["onenote-generator"]',
        best_model: 'Claude',
        temperature: 0.3,
        tags: '[]',
        variables: '[{"name":"PERSON_NAME","type":"text","required":true},{"name":"PERSON_ROLE","type":"text","required":true},{"name":"MEETING_DATE","type":"text","required":true},{"name":"MEETING_NUMBER","type":"text","required":true},{"name":"RAW_NOTES","type":"textarea","required":true}]',
        effectiveness: 5,
        is_favorite: 1
      },
      {
        id: 'onenote-manager-v2',
        title: '1:1 Manager Notes',
        category: 'Meeting & Communication',
        prompt_text: `Transform manager 1:1 notes into promotion-focused OneNote optimized for career progression.

**Meeting With:** {{MANAGER_NAME}} (Director)
**Meeting Date:** {{MEETING_DATE}}
**Meeting Number:** #{{MEETING_NUMBER}}

**RAW MEETING NOTES:**
{{RAW_NOTES}}

---

**YOUR TASK:** Create comprehensive OneNote focusing on MY leadership evidence for Senior Manager promotion.

**DEPTH REQUIREMENTS - CRITICAL:**
- EXACTLY 8-10 evidence items for myLeadership (no more, no less)
- Each description = 2-3 sentences with specific examples
- Include direct quotes from manager feedback
- Show strategic thinking, technical credibility, team development
- Connect to Senior Manager promotion criteria

**OUTPUT FORMAT:**

## ONENOTE MARKDOWN:

### {{MANAGER_NAME}} - TOUCHPOINTS
Last Updated: {{MEETING_DATE}}

### DISCUSSION TOPICS
[Key topics with dates and context]

### EVIDENCE: My Leadership Effectiveness
[Extract 8-10 items demonstrating senior manager capability with specific examples]

### REFLECTION FOR MY GROWTH:
[Strategic insights and expectations]

---

## STRUCTURED JSON:

\`\`\`json
{
  "myLeadership": {
    "evidence": [
      // EXACTLY 8-10 ITEMS (not 5, not 15 - aim for 9)
      {
        "title": "Specific leadership action (5-10 words)",
        "description": "Detailed 2-3 sentence description with specific examples from notes. Show what I did, why it matters, and the outcome.",
        "category": "leadership|strategic|technical|coaching|delivery",
        "priority": "high|medium|low",
        "date": "YYYY-MM-DD",
        "impact": "Specific business/team impact",
        "promotionRelevance": 9
      }
    ]
  },
  "managerFeedback": {
    "recognition": ["Direct quotes of positive feedback"],
    "guidance": ["Strategic coaching with context"]
  },
  "actions": [
    {
      "title": "Action from meeting",
      "owner": "Nitin Sharma",
      "dueDate": "YYYY-MM-DD",
      "priority": "high|medium"
    }
  ]
}
\`\`\`

**QUALITY STANDARDS:**
✅ 2-3 sentences per evidence description
✅ Direct quotes from manager feedback
✅ Specific dates and context
✅ Connect to promotion criteria
✅ Show senior manager-level thinking
✅ EXACTLY 8-10 items (do not exceed to maintain readability)

**CRITICAL:** Extract exactly 8-10 evidence items showing technical credibility, strategic thinking, team development, and cross-functional influence. Quality over quantity.`,
        usable_in: '["onenote-generator"]',
        best_model: 'Claude',
        temperature: 0.3,
        tags: '[]',
        variables: '[{"name":"MANAGER_NAME","type":"text","required":true},{"name":"MEETING_DATE","type":"text","required":true},{"name":"MEETING_NUMBER","type":"text","required":true},{"name":"RAW_NOTES","type":"textarea","required":true}]',
        effectiveness: 5,
        is_favorite: 1
      },
      {
        id: 'onenote-peer-v2',
        title: 'Peer Collaboration Notes',
        category: 'Meeting & Communication',
        prompt_text: `Transform peer collaboration notes into OneNote demonstrating cross-functional influence.

**Meeting With:** {{PEER_NAME}} ({{PEER_ROLE}})
**Meeting Date:** {{MEETING_DATE}}
**Meeting Number:** #{{MEETING_NUMBER}}

**RAW MEETING NOTES:**
{{RAW_NOTES}}

---

**YOUR TASK:** Create 2-page OneNote capturing collaborative partnership quality and trust signals.

**OUTPUT FORMAT:**

## ONENOTE MARKDOWN:

### {{PEER_NAME}} - TOUCHPOINTS
Last Updated: {{MEETING_DATE}}

### PATTERN RECOGNITION FROM MEETINGS
[3-5 collaboration patterns from notes]

### Value I Provide:
[How I support their success]

### Value They Provide:
[How they support my success]

### EVIDENCE: Operational knowledge transfer
[3-5 expertise exchanges from notes]

### EVIDENCE: Collaborative capacity planning
[3-5 strategic coordination items from notes]

### TRUST SIGNALS:
[Relationship quality indicators from notes]

---

## STRUCTURED JSON:

\`\`\`json
{
  "collaboration": {
    "evidence": [
      {
        "title": "Collaborative achievement",
        "description": "Peer collaboration from notes",
        "category": "strategic|technical|leadership",
        "priority": "high|medium",
        "date": "YYYY-MM-DD",
        "impact": "Cross-team impact",
        "trustSignal": true
      }
    ]
  },
  "myLeadership": {
    "evidence": [
      {
        "title": "Peer leadership",
        "description": "Influence without authority from notes",
        "category": "leadership|strategic",
        "priority": "high",
        "date": "YYYY-MM-DD",
        "impact": "Organizational benefit",
        "promotionRelevance": 8
      }
    ]
  }
}
\`\`\`

**CRITICAL:** Extract trust signals and collaborative evidence from the notes above. Focus on influence without authority.`,
        usable_in: '["onenote-generator"]',
        best_model: 'Claude',
        temperature: 0.3,
        tags: '[]',
        variables: '[{"name":"PEER_NAME","type":"text","required":true},{"name":"PEER_ROLE","type":"text","required":true},{"name":"MEETING_DATE","type":"text","required":true},{"name":"MEETING_NUMBER","type":"text","required":true},{"name":"RAW_NOTES","type":"textarea","required":true}]',
        effectiveness: 4,
        is_favorite: 0
      },
      {
        id: 'smart-agenda-default',
        title: 'Smart Agenda Generator',
        category: 'Meeting & Communication',
        prompt_text: `Generate smart agenda for upcoming 1:1 with {{PERSON_NAME}}.

**RECENT EVIDENCE FROM PAST INTERACTIONS:**
{{RECENT_EVIDENCE}}

**OPEN ACTION ITEMS:**
{{OPEN_ACTIONS}}

---

**CREATE AGENDA WITH:**
1. **Warm-up topics** (relationship building)
2. **Their updates** (what they need to share)
3. **My coaching topics** (based on patterns above)
4. **Actions review** (follow-up on open items above)
5. **Growth conversation** (career development)

**Format:** Concise bullet points with strategic conversation starters.`,
        usable_in: '["smart-agenda"]',
        best_model: 'GitLab Duo',
        temperature: 0.5,
        tags: '[]',
        variables: '[{"name":"PERSON_NAME","type":"text","required":true},{"name":"RECENT_EVIDENCE","type":"textarea","required":false},{"name":"OPEN_ACTIONS","type":"textarea","required":false}]',
        effectiveness: 4,
        is_favorite: 0
      },
      {
        id: 'communication-rewriter',
        title: 'Communication Rewriter',
        category: 'Meeting & Communication',
        prompt_text: `Rewrite message to be positive, collaborative, clear, actionable, mature, professional.

**Audience:** {{AUDIENCE}}
**Original:** {{MESSAGE}}
**Context:** {{CONTEXT}}

Provide improved version with explanation of changes.`,
        usable_in: '["communication-assistant"]',
        best_model: 'Claude',
        temperature: 0.7,
        tags: '[]',
        variables: '[{"name":"MESSAGE","type":"textarea","required":true},{"name":"AUDIENCE","type":"text","required":true},{"name":"CONTEXT","type":"textarea","required":false}]',
        effectiveness: 5,
        is_favorite: 0
      },
      {
        id: 'code-review-feedback',
        title: 'Code Review Assistant',
        category: 'Code Review',
        prompt_text: `Review GitLab MR: {{MR_URL}}

**Changes:** {{CODE_DIFF}}

**Feedback on:**
1. Code Quality (readability, maintainability)
2. Security (vulnerabilities)
3. Performance (efficiency)
4. Testing (coverage)
5. Documentation (clarity)

Format: Positive first, specific suggestions, prioritize (🔴 Blocker | 🟡 Important | 🟢 Nice-to-have)`,
        usable_in: '["standalone"]',
        best_model: 'Claude',
        temperature: 0.5,
        tags: '[]',
        variables: '[{"name":"MR_URL","type":"text","required":true},{"name":"CODE_DIFF","type":"textarea","required":true}]',
        effectiveness: 5,
        is_favorite: 0
      },
      {
        id: 'rca-generator',
        title: 'RCA Generator',
        category: 'Incident Response',
        prompt_text: `Generate RCA for incident:

**Incident:** {{INCIDENT_TITLE}}
**Impact:** {{IMPACT}}
**Timeline:** {{TIMELINE}}

Structure:
1. Executive Summary (2-3 sentences)
2. Timeline of Events
3. Root Cause Analysis (Immediate, Contributing, Root)
4. Impact Assessment
5. Action Items (table format)
6. Prevention

Professional, actionable, blame-free.`,
        usable_in: '["standalone"]',
        best_model: 'Claude',
        temperature: 0.3,
        tags: '[]',
        variables: '[{"name":"INCIDENT_TITLE","type":"text","required":true},{"name":"IMPACT","type":"textarea","required":true},{"name":"TIMELINE","type":"textarea","required":true}]',
        effectiveness: 5,
        is_favorite: 0
      },
      {
        id: 'performance-evidence',
        title: 'Evidence Extractor',
        category: 'Performance Review',
        prompt_text: `Extract and structure performance evidence for {{PERSON_NAME}}.

**EVIDENCE SOURCE TEXT:**
{{SOURCE_TEXT}}

---

**YOUR TASK:** Extract and categorize evidence from the text above.

**OUTPUT FORMAT:**

### Technical Contributions
[List technical evidence with dates and impact]

### Leadership Actions
[List leadership evidence with dates and impact]

### Delivery Achievements
[List delivery evidence with dates and impact]

### Strategic Thinking
[List strategic evidence with dates and impact]

**Format:** Structured list with dates, categories, priority levels, and business impact.`,
        usable_in: '["standalone"]',
        best_model: 'Claude',
        temperature: 0,
        tags: '[]',
        variables: '[{"name":"SOURCE_TEXT","type":"textarea","required":true},{"name":"PERSON_NAME","type":"text","required":true}]',
        effectiveness: 5,
        is_favorite: 0
      }
    ];

    for (const p of prompts) {
      await this.db.execute(
        `INSERT INTO ai_prompts (
          id, title, category, prompt_text, usable_in, best_model, temperature,
          tags, variables, tested_models, effectiveness, is_favorite, is_default,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "[]", ?, ?, 1, ?, ?)`,
        [
          p.id, p.title, p.category, p.prompt_text, p.usable_in, p.best_model,
          p.temperature, p.tags, p.variables, p.effectiveness, p.is_favorite, now, now
        ]
      );
    }

    console.log('✅ Seeded 8 production-quality prompts with full text and variables');
  }
  // ============================================
  // LAYOUT PREFERENCES METHODS (v2.5.0)
  // ============================================

  async getLayoutPreferences(): Promise<any> {
    this.ensureInitialized();
    const result = await this.db!.select<any[]>('SELECT * FROM layout_preferences WHERE id = 1');

    if (result.length === 0) {
      return {
        moduleOrder: ['dashboard', 'execution', 'ai', 'system'],
        subTabOrder: {
          dashboard: ['command', 'talent', 'profile'],
          execution: ['daily', 'week', 'operational', 'roadmap'],
          ai: ['evidence', 'appraisal', 'promotion', 'agenda', 'onenote', 'onenote-viewer', 'communication', 'prompt-library', 'platform-knowledge'],
          system: ['people', 'privacy', 'layout', 'export', 'gitlab']
        },
        visibility: { modules: {}, tabs: {} }
      };
    }

    const row = result[0];
    return {
      moduleOrder: JSON.parse(row.module_order),
      subTabOrder: JSON.parse(row.sub_tab_order),
      visibility: {
        modules: JSON.parse(row.visibility_modules),
        tabs: JSON.parse(row.visibility_tabs)
      }
    };
  }

  async saveLayoutPreferences(prefs: any): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`
      UPDATE layout_preferences SET
        module_order = ?,
        sub_tab_order = ?,
        visibility_modules = ?,
        visibility_tabs = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `, [
      JSON.stringify(prefs.moduleOrder),
      JSON.stringify(prefs.subTabOrder),
      JSON.stringify(prefs.visibility?.modules || {}),
      JSON.stringify(prefs.visibility?.tabs || {})
    ]);
  }

  // ============================================
  // PRIVACY SETTINGS METHODS (v2.5.0)
  // ============================================

  async getPrivacySettings(): Promise<any> {
    this.ensureInitialized();
    const result = await this.db!.select<any[]>('SELECT * FROM privacy_settings WHERE id = 1');

    if (result.length === 0) {
      return {
        enabled: false,
        visiblePeople: [],
        presentingTo: null,
        hideEvidenceForHidden: true
      };
    }

    const row = result[0];
    return {
      enabled: row.enabled === 1,
      visiblePeople: JSON.parse(row.visible_people),
      presentingTo: row.presenting_to,
      hideEvidenceForHidden: row.hide_evidence_for_hidden === 1
    };
  }

  async savePrivacySettings(settings: any): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`
      UPDATE privacy_settings SET
        enabled = ?,
        visible_people = ?,
        presenting_to = ?,
        hide_evidence_for_hidden = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `, [
      settings.enabled ? 1 : 0,
      JSON.stringify(settings.visiblePeople || []),
      settings.presentingTo || null,
      settings.hideEvidenceForHidden ? 1 : 0
    ]);
  }

  // ============================================
  // OPERATIONAL PROGRESS METHODS (v2.5.0)
  // ============================================

  async getOperationalProgress(): Promise<any> {
    this.ensureInitialized();
    const result = await this.db!.select<any[]>('SELECT * FROM operational_progress WHERE id = 1');

    if (result.length === 0) {
      return {
        incidents: 0,
        docs: 0,
        sessions: 0,
        weeks: 1,
        lastResetDate: '',
        weekStartDate: new Date().toISOString()
      };
    }

    const row = result[0];
    return {
      incidents: row.incidents_count,
      docs: row.docs_count,
      sessions: row.sessions_count,
      weeks: row.weeks_count,
      lastResetDate: row.last_reset_date || '',
      weekStartDate: row.week_start_date || new Date().toISOString()
    };
  }

  async updateOperationalProgress(progress: any): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`
      UPDATE operational_progress SET
        incidents_count = ?,
        docs_count = ?,
        sessions_count = ?,
        weeks_count = ?,
        last_reset_date = ?,
        week_start_date = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `, [
      progress.incidents,
      progress.docs,
      progress.sessions,
      progress.weeks,
      progress.lastResetDate || '',
      progress.weekStartDate || new Date().toISOString()
    ]);
  }

  // ============================================
  // APP SETTINGS METHODS (v2.5.0)
  // ============================================

  async getSetting(key: string): Promise<string | null> {
    this.ensureInitialized();
    const result = await this.db!.select<any[]>('SELECT value FROM app_settings WHERE key = ?', [key]);
    return result.length > 0 ? result[0].value : null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    this.ensureInitialized();
    await this.db!.execute(`
      INSERT OR REPLACE INTO app_settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `, [key, value]);
  }
}

export const dataManager = new DataManager();