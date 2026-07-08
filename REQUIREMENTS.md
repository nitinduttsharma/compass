# Leadership & Team Management Platform - Requirements Document

**Date Created:** November 4, 2025  
**For:** Nitin Dutt Sharma - SRE Manager, GitLab EA Ecosystems  
**Purpose:** Track personal promotion journey + manage team performance + roadmap delivery

---

## Executive Summary

Building a Tauri desktop application (Windows + macOS) that serves as a comprehensive leadership and team management platform. The app integrates with GitLab, Google Calendar, Google Docs, and Claude.ai to automate tracking, evidence gathering, and document generation while maintaining 100% local security.

**Key Innovation:** Replicates our successful OneNote update chat workflow in a desktop app, plus adds team performance tracking, roadmap management, and intelligent communication assistance.

---

## Core Requirements

### Primary Goals

1. **Track Personal Promotion Journey** → Senior Manager (target: 1.5-2 years)
2. **Manage Team Performance** → Develop 4 direct reports toward promotions
3. **Coordinate Team Roadmap** → Q4 FY26 deliverables (WAF, Rate Limiting, SSO, OpenBao)
4. **Maintain Relationships** → 8+ key stakeholders (Florbela, Craig, peers, team)
5. **Generate Evidence** → Performance reviews for self + 4 team members
6. **Save Time** → Automate 60+ minutes/week of manual tracking

---

## Feature Categories (10 Categories, 52+ Features)

### Category 1: Personal Leadership (Your Promotion)

**Features:**
- Leadership health dashboard (overall score, 4 pillars, traffic lights)
- Relationship management (8+ stakeholders with health scores)
- Trust signal tracking (tiered: +5/+3/+2/+1/-3/-5 points)
- Evidence portfolio builder (auto-categorized)
- Personal meeting intelligence (OneNote generator for YOUR syncs)
- Strategic development (goal/OKR tracking, skill progression)
- Communication tools (draft generator, agenda prep)

**Scoring Formula (Competitive Bar):**
- Overall = Technical (30%) + Leadership (25%) + Strategic (30%) + Delivery (15%)
- Relationship Health = Engagement Freq (15%) + Quality (35%) + Trust Signals (35%) + Last Interaction (15%)

### Category 2: Team Performance (4 Direct Reports)

**Features:**
- Individual performance dashboards (Brendan, Hari, Corey, Chuck)
- Appraisal management system (auto-generate review drafts)
- Coaching & development tracking (log auto-captured)
- Team member 1:1 management (agenda generation per person)
- Promotion pipeline dashboard (who's ready when)
- Team health monitoring (morale, risks, opportunities)

**Team Members:**
- **Brendan McKitrick** → Senior SRE → Staff Engineer (target: May 2026)
- **Harpratap Singh (Hari)** → Intermediate SRE → Senior SRE (target: Q2-Q3 2026)
- **Corey Cross** → Intermediate SRE → Senior SRE (target: May 2026)
- **Chuck Daminato** → Senior SRE → Onboarding → Future promotion (12-18 months)

### Category 3: Roadmap & Delivery (Team Execution)

**Features:**
- Team roadmap dashboard (Q4 FY26 visualization)
- Project management (per initiative: WAF, Rate Limiting, SSO, OpenBao)
- Capacity planning & allocation (person-weeks, buffer management)
- **PTO & availability dashboard** (team calendar, coverage gaps, holiday impact)
- Delivery risk management (at-risk projects, escalation triggers)
- Dependency tracking (blockers, cross-team coordination)

**Q4 FY26 Deliverables:**
- WAF Implementation (DRI: TBD)
- Rate Limiting (DRI: Corey) ✅ Completed Oct 23
- SSO Phase 1 (DRI: Corey, starting Q4)
- OpenBao (DRI: Brendan, deferred to Q1)
- CloudFlare GA Roadmap (DRI: Hari, exploration)

### Category 4: Meetings & Syncs (Communication Hub)

**Features:**
- Meeting tracker & calendar (15+ recurring syncs)
- **OneNote update generator** (universal, for all people/meetings)
- **Smart agenda generator** (AI-powered, context-aware, editable)
- Meeting prep assistant (briefings, talking points)
- Post-meeting processing (auto-extraction)
- Group sync features (Manager's Sync, Prod-Eng, Team Sync)
- **Promotion document generator** (upload template, auto-fill with evidence)
- **Communication assistant** (respond/rephrase/reword with your tone)

**People/Meetings Tracked (15+):**

**Direct Reports:**
1. Brendan McKitrick (Weekly 1:1)
2. Harpratap Singh (Hari) (Weekly 1:1)
3. Corey Cross (Weekly 1:1)
4. Chuck Daminato (Weekly 1:1)

**Leadership:**
5. Florbela Viegas (Weekly 1:1)
6. Craig Miskell (As needed)

**Stakeholders:**
7. Chris Balane (Regular sync)

**Peer Managers:**
8. Oriol Lluch (Regular sync)
9. Stephen Denham (Regular sync)
10. Amy Shiel (Regular sync)

**Group Syncs:**
11. Manager's Sync (Florbela + peer EMs)
12. Prod-Eng Sync (cross-functional)
13. Team Sync (your 4 reports)
14. AMER/APAC Sync (broader team)

**Plus:** Unlimited custom additions (ad-hoc meetings, new stakeholders)

### Category 5: Cross-Functional (Peers & Stakeholders)

**Features:**
- Peer manager collaboration tracking
- Stakeholder management (Chris, Craig special focus)
- Cross-team coordination (shared initiatives)

### Category 6: Integrations (Auto-Sync)

**Features:**
- GitLab activity integration (yours + team)
- Google Calendar integration (meetings, PTO)
- Google Docs integration (auto-fetch notes)
- AI processing (Claude.ai Chat primary, Local AI fallback)

**Security:**
- All tokens encrypted in OS credential manager
- All API calls direct from your laptop (no proxies)
- Read-only permissions (no write access to external systems)
- 100% local data storage (never leaves laptop)

### Category 7: Intelligence & Analytics (Smart Insights)

**Features:**
- Smart reminders & notifications
- Pattern detection & alerts
- Predictive analytics
- Weekly/monthly summaries
- Comparative benchmarking

### Category 8: Views & Navigation (User Interface)

**Features:**
- Five time-based views (Daily/Weekly/Monthly/Quarterly/Review)
- Role-based views (Manager/Team/Roadmap/Meeting)
- Customizable display (show/hide sections)

### Category 9: Export & Documentation (Outputs)

**Features:**
- Performance review exports (yours)
- Team appraisal documents (4 members)
- Roadmap reports
- Backup & recovery (auto-daily backups)

### Category 10: Settings & Configuration (Setup)

**Features:**
- People & meeting configuration
- Integration management
- Preferences (theme, notifications)
- Budget controls (API usage monitoring)

---

## OneNote Update Generator - Core Workflow

**Purpose:** Replicate our successful chat workflow in desktop app

**Current Chat Workflow:**
