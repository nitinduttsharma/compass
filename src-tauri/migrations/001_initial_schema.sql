-- Compass v2.0 - SQLite Schema
-- Location: src-tauri/migrations/001_initial_schema.sql

-- ============================================
-- PEOPLE (Master List)
-- ============================================
CREATE TABLE people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('team','leadership','peers','stakeholders')),
  relationship_type TEXT,
  relationship_weight INTEGER DEFAULT 50,
  reports_to TEXT,
  google_doc_url TEXT,
  onenote_url TEXT,
  meeting_pattern TEXT,
  color_name TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_people_category ON people(category);
CREATE INDEX idx_people_name ON people(name);

-- ============================================
-- EVIDENCE (Performance Review Data)
-- ============================================
CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('technical','coaching','strategic','delivery','leadership','trust','platform-depth')),
  priority TEXT NOT NULL CHECK(priority IN ('high','medium','low')),
  impact TEXT,
  source TEXT NOT NULL,
  direction TEXT NOT NULL CHECK(direction IN ('about-me','about-them')),
  subject TEXT NOT NULL,
  observer TEXT NOT NULL,
  person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
  verified BOOLEAN DEFAULT FALSE,
  promotion_relevance INTEGER DEFAULT 50,
  source_url TEXT,
  confidence INTEGER DEFAULT 50,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CRITICAL: Indexes for fast queries
CREATE INDEX idx_evidence_date ON evidence(date DESC);
CREATE INDEX idx_evidence_person ON evidence(person_id);
CREATE INDEX idx_evidence_subject ON evidence(subject);
CREATE INDEX idx_evidence_category ON evidence(category);
CREATE INDEX idx_evidence_direction ON evidence(direction);
CREATE INDEX idx_evidence_priority ON evidence(priority);
CREATE INDEX idx_evidence_source ON evidence(source);

-- Composite indexes for common query patterns
CREATE INDEX idx_evidence_person_category ON evidence(person_id, category);
CREATE INDEX idx_evidence_person_date ON evidence(person_id, date DESC);
CREATE INDEX idx_evidence_direction_category ON evidence(direction, category);
CREATE INDEX idx_evidence_date_direction ON evidence(date DESC, direction);

-- ============================================
-- EVIDENCE TAGS (Many-to-Many)
-- ============================================
CREATE TABLE evidence_tags (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY (evidence_id, tag)
);

CREATE INDEX idx_tags_tag ON evidence_tags(tag);
CREATE INDEX idx_tags_evidence ON evidence_tags(evidence_id);

-- ============================================
-- EVIDENCE METADATA (Extended Info)
-- ============================================
CREATE TABLE evidence_metadata (
  evidence_id TEXT PRIMARY KEY REFERENCES evidence(id) ON DELETE CASCADE,
  meeting_date DATE,
  meeting_type TEXT,
  extraction_method TEXT,
  trust_points INTEGER DEFAULT 0,
  learning_source TEXT,
  gitlab_link TEXT,
  gitlab_mr_id TEXT,
  gitlab_issue_id TEXT,
  win_type TEXT,
  metadata_json TEXT
);

CREATE INDEX idx_metadata_gitlab_mr ON evidence_metadata(gitlab_mr_id);
CREATE INDEX idx_metadata_meeting_date ON evidence_metadata(meeting_date);

-- ============================================
-- ACTIONS (Task Management)
-- ============================================
CREATE TABLE actions (
  id TEXT PRIMARY KEY,
  priority TEXT NOT NULL CHECK(priority IN ('critical','important','opportunity')),
  item TEXT NOT NULL,
  category TEXT,
  impact TEXT,
  person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
  due_date DATE,
  completed BOOLEAN DEFAULT FALSE,
  source TEXT,
  linked_evidence_id TEXT REFERENCES evidence(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_actions_person ON actions(person_id);
CREATE INDEX idx_actions_completed ON actions(completed);
CREATE INDEX idx_actions_due_date ON actions(due_date);
CREATE INDEX idx_actions_priority ON actions(priority);

-- ============================================
-- PROJECTS (Roadmap)
-- ============================================
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  dri TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('on-track','at-risk','complete','in-progress','blocked','not-started','on-hold','parked')),
  completion INTEGER DEFAULT 0,
  quarter TEXT NOT NULL,
  priority TEXT NOT NULL CHECK(priority IN ('p0','p1','p2')),
  target_date DATE,
  blockers TEXT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_quarter ON projects(quarter);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_dri ON projects(dri);
CREATE INDEX idx_projects_priority ON projects(priority);

-- ============================================
-- TEAM CONTEXT (Career Development)
-- ============================================
CREATE TABLE team_context (
  person_id TEXT PRIMARY KEY REFERENCES people(id) ON DELETE CASCADE,
  current_role TEXT NOT NULL,
  target_role TEXT NOT NULL,
  target_date TEXT,
  key_focus TEXT, -- JSON array
  recent_wins TEXT, -- JSON array
  development_needs TEXT, -- JSON array
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- SCORES (Leadership Scorecard)
-- ============================================
CREATE TABLE scores (
  id INTEGER PRIMARY KEY CHECK(id = 1), -- Only one row
  overall INTEGER NOT NULL DEFAULT 50,
  technical INTEGER NOT NULL DEFAULT 50,
  leadership INTEGER NOT NULL DEFAULT 50,
  strategic INTEGER NOT NULL DEFAULT 50,
  delivery INTEGER NOT NULL DEFAULT 50,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initialize with default scores
INSERT INTO scores (id, overall, technical, leadership, strategic, delivery)
VALUES (1, 50, 50, 50, 50, 50);

-- ============================================
-- RELATIONSHIP SCORES (Calculated Cache)
-- ============================================
CREATE TABLE relationship_scores (
  person_id TEXT PRIMARY KEY REFERENCES people(id) ON DELETE CASCADE,
  health_score INTEGER NOT NULL DEFAULT 50,
  last_interaction DATE,
  trust_signals_count INTEGER DEFAULT 0,
  trend TEXT CHECK(trend IN ('up','down','stable')) DEFAULT 'stable',
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ONENOTE TEMPLATES (Stored for Reuse)
-- ============================================
CREATE TABLE onenote_templates (
  id TEXT PRIMARY KEY,
  template_type TEXT NOT NULL CHECK(template_type IN ('director','peer','team')),
  emphasis TEXT CHECK(emphasis IN ('technical','manager')),
  template_content TEXT NOT NULL,
  version TEXT DEFAULT '1.0',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- GITLAB SYNC HISTORY (Duplicate Detection)
-- ============================================
CREATE TABLE gitlab_sync_history (
  mr_id TEXT PRIMARY KEY,
  title TEXT,
  merged_at TIMESTAMP,
  evidence_id TEXT REFERENCES evidence(id) ON DELETE SET NULL,
  synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gitlab_sync_date ON gitlab_sync_history(synced_at);

-- ============================================
-- AUDIT LOG (Change Tracking)
-- ============================================
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK(operation IN ('INSERT','UPDATE','DELETE')),
  old_value TEXT,
  new_value TEXT,
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_table ON audit_log(table_name);
CREATE INDEX idx_audit_date ON audit_log(changed_at DESC);

-- ============================================
-- TRIGGERS (Auto-update timestamps)
-- ============================================

-- People updated_at trigger
CREATE TRIGGER update_people_timestamp 
AFTER UPDATE ON people
BEGIN
  UPDATE people SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Evidence updated_at trigger
CREATE TRIGGER update_evidence_timestamp 
AFTER UPDATE ON evidence
BEGIN
  UPDATE evidence SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Actions updated_at trigger
CREATE TRIGGER update_actions_timestamp 
AFTER UPDATE ON actions
BEGIN
  UPDATE actions SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Projects updated_at trigger
CREATE TRIGGER update_projects_timestamp 
AFTER UPDATE ON projects
BEGIN
  UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Action completion timestamp trigger
CREATE TRIGGER update_action_completed 
AFTER UPDATE ON actions
WHEN NEW.completed = TRUE AND OLD.completed = FALSE
BEGIN
  UPDATE actions SET completed_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
