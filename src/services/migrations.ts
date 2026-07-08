// src/services/migrations.ts
// One-time database migrations - runs automatically

import Database from '@tauri-apps/plugin-sql';

interface MigrationStatus {
  migration_name: string;
  applied_at: string;
}

export class DatabaseMigrations {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async initialize(): Promise<void> {
    // Create migrations table if it doesn't exist
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS migrations (
        migration_name TEXT PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  async hasRun(migrationName: string): Promise<boolean> {
    const results = await this.db.select<MigrationStatus[]>(
      'SELECT * FROM migrations WHERE migration_name = ?',
      [migrationName]
    );
    return results.length > 0;
  }

  async markAsRun(migrationName: string): Promise<void> {
    await this.db.execute(
      'INSERT INTO migrations (migration_name) VALUES (?)',
      [migrationName]
    );
  }

  /**
   * Migration 001: Remove FK constraints from evidence table
   * This migration runs ONCE and persists forever
   */
  async migration001_removeFKConstraints(): Promise<void> {
    const migrationName = '001_remove_fk_constraints';

    if (await this.hasRun(migrationName)) {
      console.log('✅ Migration 001 already applied (skipping)');
      return;
    }

    console.log('🔄 Running Migration 001: Remove FK constraints...');

    try {
      // Step 1: Create backup
      await this.db.execute('DROP TABLE IF EXISTS evidence_backup');
      await this.db.execute('CREATE TABLE evidence_backup AS SELECT * FROM evidence');
      console.log('✅ Evidence backed up');

      // Step 2: Drop old table with FK constraints
      await this.db.execute('DROP TABLE IF EXISTS evidence');
      console.log('✅ Old evidence table dropped');

      // Step 3: Recreate WITHOUT FK constraints
      await this.db.execute(`
        CREATE TABLE evidence (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          date TEXT NOT NULL,
          category TEXT NOT NULL,
          priority TEXT NOT NULL,
          impact TEXT,
          source TEXT NOT NULL,
          direction TEXT NOT NULL,
          subject TEXT NOT NULL,
          observer TEXT NOT NULL,
          person_id TEXT,
          verified INTEGER DEFAULT 0,
          promotion_relevance INTEGER DEFAULT 50,
          source_url TEXT,
          confidence INTEGER DEFAULT 50
        )
      `);
      console.log('✅ New evidence table created (no FK constraints)');

      // Step 4: Restore data
      await this.db.execute(`
        INSERT INTO evidence
        SELECT * FROM evidence_backup
      `);
      console.log('✅ Evidence data restored');

      // Step 5: Clean up backup
      await this.db.execute('DROP TABLE evidence_backup');
      console.log('✅ Backup cleaned up');

      // Step 6: Mark migration as complete
      await this.markAsRun(migrationName);
      console.log('✅ Migration 001 COMPLETE - will never run again');

    } catch (error) {
      console.error('❌ Migration 001 failed:', error);
      // Try to restore from backup
      try {
        await this.db.execute('DROP TABLE IF EXISTS evidence');
        await this.db.execute('CREATE TABLE evidence AS SELECT * FROM evidence_backup');
        console.log('⚠️ Rolled back to backup');
      } catch (rollbackError) {
        console.error('❌ Rollback failed:', rollbackError);
      }
      throw error;
    }
  }

  /**
   * Run all pending migrations
   */
  async runAll(): Promise<void> {
    await this.initialize();

    // Run migrations in order
    await this.migration001_removeFKConstraints();
    await this.migration002_addOperationalAndSettings();
    await this.migration003_migrateLocalStorageData();
    await this.migration004_aiPromptsAndOnenoteDocs();

    console.log('✅ All migrations complete');
  }

  /**
   * Migration 002: Add operational mastery and settings tables
   */
  async migration002_addOperationalAndSettings(): Promise<void> {
    const migrationName = '002_operational_and_settings';

    if (await this.hasRun(migrationName)) {
      console.log('✅ Migration 002 already applied (skipping)');
      return;
    }

    console.log('🔄 Running Migration 002: Add operational & settings tables...');

    try {
      // 1. LAYOUT PREFERENCES
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS layout_preferences (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          module_order TEXT NOT NULL,
          sub_tab_order TEXT NOT NULL,
          visibility_modules TEXT NOT NULL,
          visibility_tabs TEXT NOT NULL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await this.db.execute(`
        INSERT OR IGNORE INTO layout_preferences (id, module_order, sub_tab_order, visibility_modules, visibility_tabs)
        VALUES (
          1,
          '["dashboard", "execution", "ai", "system"]',
          '{"dashboard": ["command", "talent", "profile"], "execution": ["daily", "week", "operational", "roadmap"], "ai": ["evidence", "appraisal", "promotion", "agenda", "onenote", "onenote-viewer", "communication", "prompt-library", "platform-knowledge"], "system": ["people", "privacy", "layout", "export", "gitlab"]}',
          '{"dashboard": true, "execution": true, "ai": true, "system": true}',
          '{}'
        )
      `);

      // 2. PRIVACY SETTINGS
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS privacy_settings (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          enabled INTEGER DEFAULT 0,
          visible_people TEXT NOT NULL,
          presenting_to TEXT,
          hide_evidence_for_hidden INTEGER DEFAULT 1,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await this.db.execute(`
        INSERT OR IGNORE INTO privacy_settings (id, enabled, visible_people)
        VALUES (1, 0, '[]')
      `);

      // 3. OPERATIONAL PROGRESS
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS operational_progress (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          incidents_count INTEGER DEFAULT 0,
          docs_count INTEGER DEFAULT 0,
          sessions_count INTEGER DEFAULT 0,
          weeks_count INTEGER DEFAULT 1,
          last_reset_date TEXT,
          week_start_date TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await this.db.execute(`
        INSERT OR IGNORE INTO operational_progress (id, incidents_count, docs_count, sessions_count, weeks_count)
        VALUES (1, 0, 0, 0, 1)
      `);

      // 4. APP SETTINGS
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await this.markAsRun(migrationName);
      console.log('✅ Migration 002 COMPLETE');

    } catch (error) {
      console.error('❌ Migration 002 failed:', error);
      throw error;
    }
  }

  /**
   * Migration 003: Migrate localStorage data to SQLite
   */
  async migration003_migrateLocalStorageData(): Promise<void> {
    const migrationName = '003_migrate_localstorage';

    if (await this.hasRun(migrationName)) {
      console.log('✅ Migration 003 already applied (skipping)');
      return;
    }

    console.log('🔄 Running Migration 003: Migrate localStorage → SQLite...');

    try {
      // 1. LAYOUT PREFERENCES
      const layoutPrefs = localStorage.getItem('compass-layout-preferences');
      if (layoutPrefs) {
        const prefs = JSON.parse(layoutPrefs);
        await this.db.execute(`
          UPDATE layout_preferences SET
            module_order = ?,
            sub_tab_order = ?,
            visibility_modules = ?,
            visibility_tabs = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `, [
          JSON.stringify(prefs.moduleOrder || ["dashboard", "execution", "ai", "system"]),
          JSON.stringify(prefs.subTabOrder || {}),
          JSON.stringify(prefs.visibility?.modules || {}),
          JSON.stringify(prefs.visibility?.tabs || {})
        ]);
        console.log('✅ Layout preferences migrated');
      }

      // 2. PRIVACY SETTINGS
      const privacySettings = localStorage.getItem('compass-privacy-settings');
      if (privacySettings) {
        const privacy = JSON.parse(privacySettings);
        await this.db.execute(`
          UPDATE privacy_settings SET
            enabled = ?,
            visible_people = ?,
            presenting_to = ?,
            hide_evidence_for_hidden = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `, [
          privacy.enabled ? 1 : 0,
          JSON.stringify(privacy.visiblePeople || []),
          privacy.presentingTo || null,
          privacy.hideEvidenceForHidden ? 1 : 0
        ]);
        console.log('✅ Privacy settings migrated');
      }

      // 3. OPERATIONAL MASTERY
      const opsData = localStorage.getItem('ops-compass-v1');
      if (opsData) {
        const ops = JSON.parse(opsData);
        if (ops.prog) {
          await this.db.execute(`
            UPDATE operational_progress SET
              incidents_count = ?,
              docs_count = ?,
              sessions_count = ?,
              weeks_count = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = 1
          `, [
            ops.prog.inc || 0,
            ops.prog.docs || 0,
            ops.prog.sess || 0,
            ops.prog.wks || 1
          ]);
        }
        console.log('✅ Operational data migrated');
      }

      // 4. CLEANUP
      console.log('🧹 Cleaning localStorage...');
      const toRemove = [
        'compass-layout-preferences',
        'compass-privacy-settings',
        'compass-people', // Stale cache
        'ops-compass-v1',
        'ops-mastery-v3',
        'ops-v',
        'compass-data-v1'
      ];

      toRemove.forEach(key => {
        if (localStorage.getItem(key)) {
          console.log(`  🗑️ ${key}`);
          localStorage.removeItem(key);
        }
      });

      await this.markAsRun(migrationName);
      console.log('✅ Migration 003 COMPLETE - All data now in SQLite!');

    } catch (error) {
      console.error('❌ Migration 003 failed:', error);
      throw error;
    }
  }

  /**
   * Migration 004: Ensure ai_prompts and onenote_documents tables exist as a migration
   * Previously these were created inline in dataManager.initialize() on every boot.
   * Moving them here means they run once and are tracked.
   */
  async migration004_aiPromptsAndOnenoteDocs(): Promise<void> {
    const migrationName = '004_ai_prompts_and_onenote_docs';

    if (await this.hasRun(migrationName)) {
      console.log('✅ Migration 004 already applied (skipping)');
      return;
    }

    console.log('🔄 Running Migration 004: Ensure ai_prompts + onenote_documents tables...');

    try {
      // AI Prompts table
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS ai_prompts (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT,
          category TEXT NOT NULL,
          tags TEXT,
          prompt_text TEXT NOT NULL,
          variables TEXT,
          usable_in TEXT NOT NULL,
          is_default INTEGER DEFAULT 0,
          meeting_type TEXT,
          tested_models TEXT,
          best_model TEXT,
          temperature REAL DEFAULT 0.3,
          usage_count INTEGER DEFAULT 0,
          effectiveness INTEGER DEFAULT 4,
          is_favorite INTEGER DEFAULT 0,
          last_used TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_prompts_category ON ai_prompts(category)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_prompts_favorite ON ai_prompts(is_favorite)');

      // OneNote Documents table
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS onenote_documents (
          id TEXT PRIMARY KEY,
          person TEXT NOT NULL,
          meeting_date TEXT NOT NULL,
          meeting_number INTEGER NOT NULL,
          meeting_type TEXT NOT NULL,
          markdown_content TEXT NOT NULL,
          html_content TEXT NOT NULL,
          generated_at TEXT NOT NULL,
          prompt_used TEXT,
          ai_model TEXT,
          evidence_created INTEGER DEFAULT 0,
          scores_updated TEXT,
          actions_created INTEGER DEFAULT 0,
          is_current INTEGER DEFAULT 1,
          version INTEGER DEFAULT 1
        )
      `);
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_onenote_person ON onenote_documents(person)');
      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_onenote_current ON onenote_documents(is_current)');

      await this.markAsRun(migrationName);
      console.log('✅ Migration 004 COMPLETE');

    } catch (error) {
      console.error('❌ Migration 004 failed:', error);
      throw error;
    }
  }
}