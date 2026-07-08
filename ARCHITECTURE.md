# Leadership & Team Management Platform - Architecture

**Version:** 2.0  
**Platform:** Tauri Desktop Application  
**Target:** Windows + macOS  
**Security:** 100% Local, Zero Cloud Dependencies  
**Cost:** $0 (except optional Claude API ~$1/month)

---

## Executive Summary

A comprehensive leadership and team management platform designed for SRE managers to track personal growth, manage team performance, coordinate roadmaps, and prepare appraisals—all while maintaining maximum security and privacy.

---

## System Architecture

### Technology Stack

**Frontend:**
- React 18 (UI framework)
- Recharts (data visualization)
- Tailwind CSS (styling)
- Lucide Icons (iconography)

**Backend:**
- Rust (Tauri backend)
- SQLite (encrypted database)
- AES-256 encryption (data at rest)
- Native OS APIs (file system, notifications)

**Build System:**
- Tauri 1.5+ (cross-platform compilation)
- Vite (frontend bundling)
- Cargo (Rust package management)

---

## Core Components

### 1. Personal Leadership Dashboard

**Purpose:** Track manager's promotion journey

**Features:**
- Leadership health score (composite: Technical 30%, Leadership 25%, Strategic 30%, Delivery 15%)
- Relationship health matrix (8+ stakeholders)
- Trust signal tracking (tiered: +5/+3/+2/+1/-3/-5 points)
- Evidence portfolio (auto-categorized)
- Milestone tracking (30/60/90 days, 6 months, etc.)
- Multiple views (Daily/Weekly/Monthly/Quarterly/Review)

**Data Model:**
```sql
CREATE TABLE your_profile (
    id INTEGER PRIMARY KEY,
    name TEXT,
    role TEXT,
    start_date TEXT,
    overall_score INTEGER,
    technical_score INTEGER,
    leadership_score INTEGER,
    strategic_score INTEGER,
    delivery_score INTEGER,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE relationships (
    id INTEGER PRIMARY KEY,
    person_name TEXT,
    person_role TEXT,
    health_score INTEGER,
    engagement_frequency INTEGER,
    quality_score INTEGER,
    trust_signals_count INTEGER,
    last_interaction TEXT,
    trend TEXT, -- 'up', 'down', 'stable'
    google_doc_url TEXT,
    onenote_url TEXT,
    meeting_pattern TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE trust_signals (
    id INTEGER PRIMARY KEY,
    person_name TEXT,
    signal_description TEXT,
    tier TEXT, -- 'high', 'medium', 'positive', 'neutral'
    points INTEGER,
    date TEXT,
    created_at TIMESTAMP
);
```

---

### 2. Team Performance Management

**Purpose:** Track 4 direct reports toward promotions

**Features:**
- Individual performance dashboards (per team member)
- Promotion readiness tracking (Brendan→Staff, Hari→Senior, Corey→Senior)
- Appraisal evidence aggregation (auto-generated from 1:1s, GitLab activity)
- Coaching log (captured from OneNote updates)
- Development gap analysis
- Performance trajectory visualization

**Data Model:**
```sql
CREATE TABLE team_members (
    id INTEGER PRIMARY KEY,
    name TEXT,
    current_role TEXT,
    target_role TEXT,
    performance_score INTEGER,
    technical_score INTEGER,
    leadership_score INTEGER,
    communication_score INTEGER,
    strategic_score INTEGER,
    promotion_readiness INTEGER, -- 0-100
    appraisal_date TEXT,
    google_doc_url TEXT,
    onenote_url TEXT,
    meeting_frequency TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE appraisal_evidence (
    id INTEGER PRIMARY KEY,
    team_member_id INTEGER,
    evidence_type TEXT, -- 'technical', 'leadership', 'communication', 'strategic'
    description TEXT,
    date TEXT,
    impact_level TEXT, -- 'high', 'medium', 'low'
    source TEXT, -- '1:1', 'gitlab', 'peer_feedback', 'manager_observation'
    FOREIGN KEY (team_member_id) REFERENCES team_members(id)
);
```

---

### 3. Roadmap Management

**Purpose:** Track team deliverables and capacity

**Data Model:**
```sql
CREATE TABLE roadmap_items (
    id INTEGER PRIMARY KEY,
    project_name TEXT,
    dri_team_member_id INTEGER,
    status TEXT, -- 'not_started', 'in_progress', 'blocked', 'complete', 'deferred'
    completion_percentage INTEGER,
    target_date TEXT,
    priority TEXT, -- 'p0', 'p1', 'p2'
    quarter TEXT, -- 'Q4FY26', etc.
    blockers TEXT,
    dependencies TEXT,
    gitlab_epic_url TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (dri_team_member_id) REFERENCES team_members(id)
);
```

---

### 4. OneNote Update Generator

**Purpose:** Replicate Claude chat workflow in desktop app

**Process Flow:**
```
1. User selects person from dropdown
2. Dashboard auto-fetches Google Doc (via stored link)
3. User pastes current OneNote page
4. Dashboard sends to Claude.ai Chat:
   - Google Doc content
   - Current OneNote structure
   - Instruction: "Generate complete updated OneNote preserving structure"
5. Claude generates complete update
6. Dashboard displays updated OneNote
7. User clicks "Copy All"
8. User pastes into OneNote app (Ctrl+V)
9. Dashboard auto-extracts intelligence:
   - Trust signals
   - Evidence items
   - Relationship updates
   - Action items
10. Dashboard updates all metrics automatically
```

---

## Security Architecture

### Data Protection Layers

**Layer 1: Encryption at Rest**
```rust
use aes_gcm::{Aes256Gcm, Key, Nonce};

// All sensitive data encrypted in SQLite
// Encryption key derived from OS keychain
// Never stored in plaintext
```

**Layer 2: Secure API Token Storage**
```rust
// GitLab token, Google OAuth tokens
// Stored in OS credential manager:
// - macOS: Keychain
// - Windows: Credential Manager
// Never in plaintext files
```

**Layer 3: Network Security**
```rust
// All API calls over HTTPS
// Certificate pinning for critical APIs
// No data transmitted except to:
//   - GitLab.com (your activity)
//   - Google APIs (calendar, docs)
//   - Claude.ai (AI processing)
// All calls encrypted, logged, auditable
```

---

## Integration Architecture

### Google Docs Integration

**Fetching Strategy:**
```javascript
// For "anyone with link" docs (no auth)
const publicDocUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;

// For private docs (OAuth required)
const privateDocUrl = `https://www.googleapis.com/drive/v3/files/${docId}/export?mimeType=text/plain`;
```

---

## Deployment Architecture

### Build Process
```bash
# Development build (for testing)
$ cargo tauri dev

# Production builds
$ cargo tauri build --target x86_64-pc-windows-msvc  # Windows
$ cargo tauri build --target x86_64-apple-darwin     # macOS Intel
$ cargo tauri build --target aarch64-apple-darwin    # macOS Silicon
```

**Output:**
- Windows: `leadership-tracker_0.1.0_x64.msi` (~5 MB)
- macOS: `leadership-tracker_0.1.0_x64.dmg` (~6 MB)

---

## Performance Optimization

### Caching Strategy

**Level 1: In-Memory Cache (Rust)**
```rust
// Frequently accessed data cached in RAM
// - Current scores
// - Recent trust signals
// - Active relationships
// TTL: Until app restart
```

**Level 2: SQLite Query Optimization**
```sql
-- Indexes on frequently queried columns
CREATE INDEX idx_relationships_person ON relationships(person_name);
CREATE INDEX idx_meetings_date ON meetings(last_meeting_date);
CREATE INDEX idx_evidence_type ON appraisal_evidence(evidence_type);
```

---

## Privacy & Compliance

### Data Handling

**What Data is Stored:**
- Your notes, scores, relationships (local only)
- Team member performance data (local only)
- Meeting notes and updates (local only)
- GitLab activity cache (local only)
- Google Calendar events cache (local only)

**What Data Leaves Your Laptop:**
- GitLab API calls (to gitlab.com only)
- Google API calls (to google.com only)
- Claude API calls (to claude.ai only)
- All over HTTPS (encrypted)
- No telemetry, no tracking, no analytics

---

## Conclusion

This architecture provides a secure, scalable, and comprehensive platform for managing both personal leadership growth and team performance.

**Key Benefits:**
- ✅ 100% local security (GitLab jurisdiction compliant)
- ✅ Comprehensive tracking (you + team + roadmap)
- ✅ Time efficient (45+ min/week saved)
- ✅ Evidence-backed (data-driven reviews)
- ✅ Scalable (grows with your career)
- ✅ Zero vendor lock-in (own your data)
- ✅ Cost-effective ($0 infrastructure)

---

**End of Architecture Documentation**  
**Version:** 2.0  
**Last Updated:** Nov 5, 2025
