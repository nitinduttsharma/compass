// src/services/gitlabService.ts
// v3.0 FINAL - Complete, tested, production-ready

import { Evidence, ActionItem } from '../types';
import { dataManager } from './dataManager';

export interface GitLabMR {
  id: number;
  iid: number;
  title: string;
  description: string;
  web_url: string;
  state: string;
  created_at: string;
  merged_at?: string;
  author: { name: string; username: string };
  project_id: number;
  changes_count?: number;
  user_notes_count?: number;
  labels?: string[];
}

export interface GitLabIssue {
  id: number;
  iid: number;
  title: string;
  description: string;
  web_url: string;
  state: string;
  created_at: string;
  closed_at?: string;
  author: { name: string; username: string };
  assignee?: { name: string; username: string };
  labels?: string[];
}

export interface DuoAnalysis {
  category: Evidence['category'];
  priority: Evidence['priority'];
  impact: string;
  title: string;
  description: string;
  promotionRelevance: number;
  tags: string[];
  trustSignals?: Array<{ signal: string; points: number }>;
  seniorManagerSignals?: string[];
  strategicValue?: string;
}

export interface EvidencePreview extends Omit<Evidence, 'id'> {
  sourceItem: string;
  duoAnalysis: string;
  editable: boolean;
}

export interface SavedPrompt {
  id: string;
  name: string;
  prompt: string;
  category: 'promotion' | 'technical' | 'team' | 'strategic' | 'custom';
  createdAt: string;
  lastUsed?: string;
}

export interface SmartAgendaData {
  person: string;
  recentMRs: Array<{ title: string; url: string; category: string }>;
  codeReviews: Array<{ mr: string; feedback: string }>;
  collaboration: string[];
  suggestedTopics: string[];
  talkingPoints: string[];
}

export interface GitLabEvent {
  id: number;
  action_name: string;
  target_type: string | null;
  target_id: number | null;
  target_title: string | null;
  created_at: string;
  author: { name: string; username: string };
  project_id: number | null;
  note?: {
    body: string;
    noteable_type: string;   // 'MergeRequest' | 'Issue' | 'Commit'
    noteable_iid: number;
    url?: string;
  };
  push_data?: {
    commit_count: number;
    action: string;
    ref_type: string;
    ref: string;
  };
}

export interface SyncOptions {
  mode: 'basic' | 'duo';
  days: number;
  extractCoaching: boolean;
  maxMRs: number;
  maxIssues: number;
  preview: boolean;
  // Activity scope toggles
  includeAllMRStates: boolean;   // open/closed in addition to merged
  includeReviewedMRs: boolean;   // MRs where user is reviewer
  includeIssues: boolean;        // authored + assigned issues
  includeEvents: boolean;        // push events + comments on issues/MRs
}

export interface SyncResult {
  success: boolean;
  mrsFound: number;
  issuesFound: number;
  evidenceCreated: number;
  evidencePreviewed: number;
  duoAnalyzed: number;
  coachingMoments: number;
  duplicatesSkipped: number;
  reviewedMRsFound: number;
  issuesProcessed: number;
  eventsProcessed: number;
  previews?: EvidencePreview[];
  error?: string;
}

class GitLabService {
  private apiUrl = 'https://gitlab.com/api/v4';
  private duoUrl = 'https://cloud.gitlab.com/api/v4/ai/duo_chat/agent';
  private token: string | null = null;
  private username: string = 'nitinduttsharma';

  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('gitlab-token', token);
  }

  loadToken(): boolean {
    const saved = localStorage.getItem('gitlab-token');
    if (saved) {
      this.token = saved;
      return true;
    }
    return false;
  }

  clearToken(): void {
    this.token = null;
    localStorage.removeItem('gitlab-token');
  }

  async verifyDuoAccess(): Promise<{ connected: boolean; duoAvailable: boolean; scopes?: string }> {
    if (!this.token) return { connected: false, duoAvailable: false };

    try {
      const response = await fetch(`${this.apiUrl}/user`, {
        headers: { 'PRIVATE-TOKEN': this.token }
      });

      if (!response.ok) return { connected: false, duoAvailable: false };

      const scopes = response.headers.get('x-oauth-scopes') || 'unknown';

      try {
        const duoTest = await fetch(this.duoUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`,
            'X-Gitlab-Authentication-Type': 'oidc'
          },
          body: JSON.stringify({ content: 'test', role: 'user' })
        });

        const duoAvailable = duoTest.status === 200 || duoTest.status === 400;
        return { connected: true, duoAvailable, scopes };
      } catch {
        return { connected: true, duoAvailable: false, scopes };
      }
    } catch {
      return { connected: false, duoAvailable: false };
    }
  }

  async fetchMergeRequests(days: number = 30): Promise<GitLabMR[]> {
    if (!this.token) throw new Error('Token not configured');

    const since = new Date();
    since.setDate(since.getDate() - days);

    // state=all gets merged + open + closed; order_by=created_at works for all states
    const url = `${this.apiUrl}/merge_requests?author_username=${this.username}&created_after=${since.toISOString()}&scope=all&state=all&per_page=100&order_by=created_at&sort=desc`;

    const response = await fetch(url, { headers: { 'PRIVATE-TOKEN': this.token } });
    if (!response.ok) throw new Error(`GitLab API error: ${response.status}`);
    return response.json();
  }

  /** MRs where user is reviewer/approver — coaching evidence */
  async fetchReviewedMRs(days: number = 30): Promise<GitLabMR[]> {
    if (!this.token) throw new Error('Token not configured');

    const since = new Date();
    since.setDate(since.getDate() - days);

    const url = `${this.apiUrl}/merge_requests?reviewer_username=${this.username}&created_after=${since.toISOString()}&scope=all&state=all&per_page=100&order_by=created_at&sort=desc`;

    try {
      const response = await fetch(url, { headers: { 'PRIVATE-TOKEN': this.token } });
      if (!response.ok) return [];
      return response.json();
    } catch {
      return [];
    }
  }

  async fetchIssues(days: number = 30): Promise<GitLabIssue[]> {
    if (!this.token) throw new Error('Token not configured');

    const since = new Date();
    since.setDate(since.getDate() - days);

    // Authored issues
    const authorUrl = `${this.apiUrl}/issues?author_username=${this.username}&created_after=${since.toISOString()}&scope=all&per_page=100&state=all`;
    // Assigned issues (separate call)
    const assigneeUrl = `${this.apiUrl}/issues?assignee_username=${this.username}&created_after=${since.toISOString()}&scope=all&per_page=100&state=all`;

    const [authorRes, assigneeRes] = await Promise.all([
      fetch(authorUrl, { headers: { 'PRIVATE-TOKEN': this.token } }),
      fetch(assigneeUrl, { headers: { 'PRIVATE-TOKEN': this.token } }).catch(() => null)
    ]);

    if (!authorRes.ok) throw new Error(`GitLab API error: ${authorRes.status}`);

    const authored: GitLabIssue[] = await authorRes.json();
    const assigned: GitLabIssue[] = (assigneeRes?.ok ? await assigneeRes.json() : []);

    // Deduplicate by iid+project
    const seen = new Set(authored.map(i => `${i.id}`));
    const combined = [...authored, ...assigned.filter(i => !seen.has(`${i.id}`))];
    return combined;
  }

  /** User activity events: push, comments on MRs/Issues, approvals, closes */
  async fetchUserEvents(days: number = 30): Promise<GitLabEvent[]> {
    if (!this.token) return [];

    const since = new Date();
    since.setDate(since.getDate() - days);

    try {
      const url = `${this.apiUrl}/users/${this.username}/events?after=${since.toISOString().split('T')[0]}&per_page=100`;
      const response = await fetch(url, { headers: { 'PRIVATE-TOKEN': this.token } });
      if (!response.ok) return [];
      return response.json();
    } catch {
      return [];
    }
  }

  async fetchMRComments(projectId: number, mrIid: number): Promise<any[]> {
    if (!this.token) return [];

    try {
      const url = `${this.apiUrl}/projects/${projectId}/merge_requests/${mrIid}/notes`;
      const response = await fetch(url, {
        headers: { 'PRIVATE-TOKEN': this.token }
      });
      return response.ok ? response.json() : [];
    } catch {
      return [];
    }
  }

  async fetchMRByUrl(urlOrNumber: string): Promise<GitLabMR | null> {
    if (!this.token) return null;

    try {
      if (urlOrNumber.startsWith('!')) {
        const iid = parseInt(urlOrNumber.replace('!', ''));
        const mrs = await this.fetchMergeRequests(365);
        return mrs.find(m => m.iid === iid) || null;
      }

      if (urlOrNumber.includes('gitlab.com')) {
        const urlParts = urlOrNumber.split('/-/merge_requests/');
        if (urlParts.length === 2) {
          const projectPath = urlParts[0].replace('https://gitlab.com/', '');
          const mrIid = parseInt(urlParts[1]);

          const url = `${this.apiUrl}/projects/${encodeURIComponent(projectPath)}/merge_requests/${mrIid}`;
          const response = await fetch(url, {
            headers: { 'PRIVATE-TOKEN': this.token }
          });
          return response.ok ? response.json() : null;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  async fetchIssueByUrl(urlOrNumber: string): Promise<GitLabIssue | null> {
    if (!this.token) return null;

    try {
      if (urlOrNumber.startsWith('#')) {
        const iid = parseInt(urlOrNumber.replace('#', ''));
        const issues = await this.fetchIssues(365);
        return issues.find(i => i.iid === iid) || null;
      }

      if (urlOrNumber.includes('gitlab.com')) {
        const urlParts = urlOrNumber.split('/-/issues/');
        if (urlParts.length === 2) {
          const projectPath = urlParts[0].replace('https://gitlab.com/', '');
          const issueIid = parseInt(urlParts[1]);

          const url = `${this.apiUrl}/projects/${encodeURIComponent(projectPath)}/issues/${issueIid}`;
          const response = await fetch(url, {
            headers: { 'PRIVATE-TOKEN': this.token }
          });
          return response.ok ? response.json() : null;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  getSavedPrompts(): SavedPrompt[] {
    const saved = localStorage.getItem('duo-saved-prompts');
    return saved ? JSON.parse(saved) : this.getDefaultPrompts();
  }

  private getDefaultPrompts(): SavedPrompt[] {
    return [
      {
        id: 'weekly-check',
        name: 'Weekly Promotion Check',
        prompt: 'Review last 7 days GitLab activity. What builds technical credibility? List MRs with promotion scores.',
        category: 'promotion',
        createdAt: new Date().toISOString()
      },
      {
        id: 'florbela-update',
        name: 'Prep for Florbela Update',
        prompt: 'Summarize last 2 weeks most significant work. Focus on: strategic decisions, cross-team work, technical depth, team development.',
        category: 'strategic',
        createdAt: new Date().toISOString()
      },
      {
        id: 'team-activity',
        name: 'Team Activity Review',
        prompt: 'Show GitLab activity with my team (Brendan, Corey, Hari, Chuck). Where did I review MRs? Coaching moments?',
        category: 'team',
        createdAt: new Date().toISOString()
      },
      {
        id: 'incident-work',
        name: 'Incident & Reliability',
        prompt: 'Find GDCMOC incidents, on-call work, reliability improvements. What shows hands-on technical?',
        category: 'technical',
        createdAt: new Date().toISOString()
      }
    ];
  }

  savePrompt(prompt: SavedPrompt): void {
    const prompts = this.getSavedPrompts();
    const existing = prompts.findIndex(p => p.id === prompt.id);

    if (existing >= 0) {
      prompts[existing] = { ...prompt, lastUsed: new Date().toISOString() };
    } else {
      prompts.push(prompt);
    }

    localStorage.setItem('duo-saved-prompts', JSON.stringify(prompts));
  }

  deletePrompt(id: string): void {
    const prompts = this.getSavedPrompts().filter(p => p.id !== id);
    localStorage.setItem('duo-saved-prompts', JSON.stringify(prompts));
  }

  async runSavedPrompt(id: string): Promise<string> {
    const prompts = this.getSavedPrompts();
    const prompt = prompts.find(p => p.id === id);

    if (!prompt) throw new Error('Prompt not found');

    this.savePrompt({ ...prompt, lastUsed: new Date().toISOString() });
    return this.chat(prompt.prompt);
  }

  private async callDuoAI(content: string): Promise<string> {
    if (!this.token) throw new Error('Token not configured');

    console.log('🔍 Duo API call:', this.duoUrl);

    try {
      const response = await fetch(this.duoUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
          'X-Gitlab-Authentication-Type': 'oidc'
        },
        body: JSON.stringify({ content, role: 'user' })
      });

      console.log('📥 Duo response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Duo error:', errorText);
        throw new Error(`Duo API error: ${response.status}`);
      }

      const data = await response.json();
      return data.content || data.choices?.[0]?.message?.content || 'No response';
    } catch (error) {
      console.error('❌ Duo failed:', error);
      throw error;
    }
  }

  async chat(message: string): Promise<string> {
    return this.callDuoAI(message);
  }

  async generateSmartAgenda(personName: string, personRole: string): Promise<SmartAgendaData> {
    const prompt = `Prepare 1:1 agenda for ${personName} (${personRole}). Analyze recent GitLab activity with them. Generate 3-5 talking points.`;

    try {
      const response = await this.callDuoAI(prompt);
      return {
        person: personName,
        recentMRs: [],
        codeReviews: [],
        collaboration: [],
        suggestedTopics: this.parseTopics(response),
        talkingPoints: this.parseTalkingPoints(response)
      };
    } catch {
      return {
        person: personName,
        recentMRs: [],
        codeReviews: [],
        collaboration: [],
        suggestedTopics: ['Review recent work'],
        talkingPoints: ['Discuss contributions']
      };
    }
  }

  private parseTopics(response: string): string[] {
    const lines = response.split('\n').filter(l => l.trim());
    return lines.filter(l => l.includes('•') || l.match(/^\d+\./)).slice(0, 5);
  }

  private parseTalkingPoints(response: string): string[] {
    return this.parseTopics(response);
  }

  async analyzeSpecificItem(urlOrNumber: string, type: 'mr' | 'issue'): Promise<string> {
    const item = type === 'mr' ? await this.fetchMRByUrl(urlOrNumber) : await this.fetchIssueByUrl(urlOrNumber);

    if (!item) throw new Error(`${type.toUpperCase()} not found`);

    const prompt = `Analyze ${type === 'mr' ? 'MR' : 'Issue'} for senior manager promotion.

Title: ${item.title}
Description: ${item.description || 'No description'}

What category? Promotion relevance (0-100)? Senior manager signals? How to present in review?`;

    return this.callDuoAI(prompt);
  }

  async generateEvidenceFromUrl(urlOrNumber: string): Promise<Omit<Evidence, 'id'> | null> {
    try {
      const type = urlOrNumber.includes('/merge_requests/') || urlOrNumber.startsWith('!') ? 'mr' : 'issue';
      const item = type === 'mr' ? await this.fetchMRByUrl(urlOrNumber) : await this.fetchIssueByUrl(urlOrNumber);

      if (!item) return null;

      const analysis = await this.analyzeMRWithDuo(item as GitLabMR);
      return this.toEvidence(analysis, item.web_url, item.id.toString());
    } catch {
      return null;
    }
  }

  async getInsights(type: 'promotion' | 'technical' | 'coaching' | 'strategic'): Promise<string> {
    const prompts = {
      promotion: `Review last 30 days GitLab activity for senior manager promotion. Find cross-team work, architecture, incident leadership, mentoring. List top 5 with MR numbers and scores.`,
      technical: `Summarize hands-on technical work (last 30 days). Platform expertise, incidents, automation. List specific MRs.`,
      coaching: `Find coaching in code reviews. Where did I teach, guide, mentor? List MRs and examples.`,
      strategic: `What strategic/architectural work? Cross-team influence, platform decisions, initiatives. Give MR numbers.`
    };

    return this.callDuoAI(prompts[type]);
  }

  async exportInsightsAsMarkdown(insights: string, title: string): Promise<string> {
    const timestamp = new Date().toISOString().split('T')[0];

    return `# ${title}
**Generated:** ${timestamp}
**Source:** GitLab Duo AI Analysis

---

${insights}

---

**Tool:** Compass Leadership Platform
`;
  }

  exportInsightsAsJSON(insights: string, metadata: any): string {
    return JSON.stringify({ insights, metadata, generatedAt: new Date().toISOString() }, null, 2);
  }

  private buildMRAnalysisPrompt(mr: GitLabMR): string {
    return `Analyze MR for senior manager promotion.

MR !${mr.iid}: ${mr.title}
Description: ${mr.description || 'No description'}

Detect: cross-team (Switchboard/Geo/Migrations), architecture, incident (GDCMOC/RCA), observability (Grafana/monitoring), coaching.

RESPOND JSON:
{"category":"strategic|coaching|delivery|technical|leadership","priority":"high|medium|low","impact":"outcome","title":"review-ready","description":"leadership focus","promotionRelevance":0-100,"tags":["gitlab","mr"],"seniorManagerSignals":[],"strategicValue":""}`;
  }

  private async analyzeMRWithDuo(mr: GitLabMR): Promise<DuoAnalysis> {
    try {
      const prompt = this.buildMRAnalysisPrompt(mr);
      const response = await this.callDuoAI(prompt);

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          category: this.validateCategory(parsed.category),
          priority: this.validatePriority(parsed.priority),
          impact: parsed.impact || 'Technical',
          title: parsed.title || `MR: ${mr.title.slice(0, 50)}`,
          description: parsed.description || mr.description || mr.title,
          promotionRelevance: Math.min(Math.max(parsed.promotionRelevance || 60, 0), 100),
          tags: Array.isArray(parsed.tags) ? parsed.tags : ['gitlab', 'mr'],
          trustSignals: parsed.trustSignals,
          seniorManagerSignals: parsed.seniorManagerSignals,
          strategicValue: parsed.strategicValue
        };
      }
    } catch (error) {
      console.log('Duo failed, using enhanced basic');
    }

    return this.analyzeMRBasic(mr);
  }

  private analyzeMRBasic(mr: GitLabMR): DuoAnalysis {
    const text = (mr.title + ' ' + (mr.description || '')).toLowerCase();

    const patterns = {
      crossTeam: /switchboard|geo|migrations|cross-team/,
      architecture: /architecture|design|refactor|improve|scalability/,
      incident: /incident|outage|hotfix|rca|gdcmoc|critical/,
      observability: /observability|monitoring|grafana|splunk|metrics/,
      automation: /automation|ci\/cd|pipeline/,
      process: /process|standard|runbook/
    };

    const matches = Object.fromEntries(
      Object.entries(patterns).map(([k, v]) => [k, v.test(text)])
    ) as Record<string, boolean>;

    let category: Evidence['category'] = 'technical';
    if (matches.architecture && matches.crossTeam) category = 'strategic';
    else if (matches.incident) category = 'delivery';

    let priority: Evidence['priority'] = 'medium';
    if (matches.architecture || matches.incident || (mr.changes_count && mr.changes_count > 100)) {
      priority = 'high';
    }

    let promotionRelevance = 60;
    if (matches.architecture) promotionRelevance += 10;
    if (matches.crossTeam) promotionRelevance += 10;
    if (matches.incident) promotionRelevance += 5;
    if (matches.observability) promotionRelevance += 5;

    const signals: string[] = [];
    if (matches.crossTeam) signals.push('Cross-team');
    if (matches.architecture) signals.push('Architecture');
    if (matches.incident) signals.push('Incident leadership');
    if (matches.observability) signals.push('Observability expertise');

    return {
      category,
      priority,
      impact: matches.incident ? 'Incident resolution' : matches.architecture ? 'Platform improvement' : 'Technical',
      title: `MR: ${mr.title.slice(0, 50)}`,
      description: mr.description || mr.title,
      promotionRelevance: Math.min(promotionRelevance, 100),
      tags: ['gitlab', 'mr', 'enhanced-basic'],
      seniorManagerSignals: signals.length > 0 ? signals : undefined
    };
  }

  private analyzeIssueBasic(issue: GitLabIssue): DuoAnalysis {
    const text = (issue.title + ' ' + (issue.description || '')).toLowerCase();
    const isClosed = issue.state === 'closed';

    const patterns = {
      incident: /incident|outage|hotfix|rca|gdcmoc|critical|sev|oncall|pagerduty/,
      architecture: /architecture|design|refactor|improve|scalability|migration/,
      process: /process|runbook|standard|workflow|sop/,
      crossTeam: /switchboard|geo|migrations|cross-team|ea team|ea-team/,
      strategic: /strategic|initiative|roadmap|okr|q[1-4]/,
      observability: /observability|monitoring|grafana|splunk|metrics|alert/
    };

    const m = Object.fromEntries(
      Object.entries(patterns).map(([k, v]) => [k, v.test(text)])
    ) as Record<string, boolean>;

    let category: Evidence['category'] = 'delivery';
    if (m.strategic || m.architecture) category = 'strategic';
    else if (m.incident) category = 'delivery';
    else if (m.process) category = 'leadership';

    let priority: Evidence['priority'] = 'medium';
    if (m.incident || m.architecture || m.crossTeam) priority = 'high';

    let promotionRelevance = isClosed ? 65 : 50;
    if (m.crossTeam)    promotionRelevance += 10;
    if (m.architecture) promotionRelevance += 10;
    if (m.strategic)    promotionRelevance += 10;
    if (m.incident)     promotionRelevance += 8;
    if (isClosed)       promotionRelevance += 5;

    const signals: string[] = [];
    if (m.crossTeam)    signals.push('Cross-team collaboration');
    if (m.architecture) signals.push('Architecture decision');
    if (m.incident)     signals.push('Incident/reliability work');
    if (m.strategic)    signals.push('Strategic initiative');

    const stateLabel = isClosed ? 'Resolved issue' : 'Active issue';
    return {
      category,
      priority,
      impact: m.incident ? 'Incident resolution' : m.strategic ? 'Strategic initiative' : stateLabel,
      title: `Issue: ${issue.title.slice(0, 60)}`,
      description: issue.description?.slice(0, 300) || issue.title,
      promotionRelevance: Math.min(promotionRelevance, 100),
      tags: ['gitlab', 'issue', issue.state, ...signals.map(s => s.toLowerCase().replace(/ /g, '-'))],
      seniorManagerSignals: signals.length > 0 ? signals : undefined
    };
  }

  /** Convert a significant GitLab event to evidence.
   *  Returns null for events that aren't evidence-worthy. */
  private analyzeEventBasic(event: GitLabEvent): DuoAnalysis | null {
    const action = event.action_name;
    const targetType = event.target_type;
    const note = event.note;

    // Skip push events with 0 commits and low-signal actions
    if (action === 'pushed to' && (event.push_data?.commit_count ?? 0) === 0) return null;

    // Comments on MRs or Issues
    if (action === 'commented on' && note) {
      const body = note.body || '';
      if (body.length < 20) return null;  // Skip trivial comments

      const isOnMR    = note.noteable_type === 'MergeRequest';
      const isOnIssue = note.noteable_type === 'Issue';

      if (!isOnMR && !isOnIssue) return null;

      const isCoaching = /lgtm|looks good|consider|suggest|why not|recommend|could we|thoughts|this should|instead of|pattern/i.test(body);
      const isStrategic = /architecture|decision|approach|tradeoff|impact|strategy/i.test(body);

      return {
        category: isCoaching ? 'coaching' : isStrategic ? 'strategic' : 'delivery',
        priority: 'low',
        impact: isOnMR ? 'Code review feedback' : 'Issue contribution',
        title: `Comment on ${isOnMR ? 'MR' : 'Issue'} #${note.noteable_iid}: ${body.slice(0, 50)}`,
        description: body.slice(0, 400),
        promotionRelevance: isCoaching ? 55 : isStrategic ? 60 : 40,
        tags: ['gitlab', 'comment', isOnMR ? 'mr-review' : 'issue-comment'],
        seniorManagerSignals: isCoaching ? ['Code review leadership'] : undefined
      };
    }

    // Approved an MR
    if (action === 'approved') {
      return {
        category: 'coaching',
        priority: 'low',
        impact: 'MR approval / quality gate',
        title: `Approved: ${event.target_title?.slice(0, 60) || 'MR'}`,
        description: `Approved merge request: ${event.target_title || ''}`,
        promotionRelevance: 45,
        tags: ['gitlab', 'approval', 'code-review'],
        seniorManagerSignals: ['Team quality oversight']
      };
    }

    // Opened/closed an issue
    if ((action === 'opened' || action === 'closed') && targetType === 'Issue') {
      return {
        category: action === 'closed' ? 'delivery' : 'strategic',
        priority: 'low',
        impact: action === 'closed' ? 'Issue resolved' : 'Problem identified',
        title: `${action === 'closed' ? 'Closed' : 'Opened'} issue: ${event.target_title?.slice(0, 60) || ''}`,
        description: event.target_title || '',
        promotionRelevance: action === 'closed' ? 50 : 45,
        tags: ['gitlab', 'issue', action]
      };
    }

    return null;
  }

  private validateCategory(cat: string): Evidence['category'] {
    const valid = ['technical', 'coaching', 'strategic', 'delivery', 'leadership', 'trust', 'platform-depth'];
    return valid.includes(cat) ? cat as Evidence['category'] : 'technical';
  }

  private validatePriority(pri: string): Evidence['priority'] {
    const valid = ['high', 'medium', 'low'];
    return valid.includes(pri) ? pri as Evidence['priority'] : 'medium';
  }

  async sync(options: SyncOptions, onProgress?: (msg: string) => void): Promise<SyncResult> {
    const empty: SyncResult = {
      success: false, error: 'Token not configured',
      mrsFound: 0, issuesFound: 0, evidenceCreated: 0, evidencePreviewed: 0,
      duoAnalyzed: 0, coachingMoments: 0, duplicatesSkipped: 0,
      reviewedMRsFound: 0, issuesProcessed: 0, eventsProcessed: 0
    };

    if (!this.token) return empty;

    try {
      // ── 1. Fetch all requested activity in parallel ─────────────────────
      onProgress?.('Fetching GitLab activity…');
      const [allMRs, reviewedMRs, issues, events] = await Promise.all([
        this.fetchMergeRequests(options.days),
        options.includeReviewedMRs ? this.fetchReviewedMRs(options.days) : Promise.resolve([] as GitLabMR[]),
        options.includeIssues ? this.fetchIssues(options.days) : Promise.resolve([] as GitLabIssue[]),
        options.includeEvents   ? this.fetchUserEvents(options.days)   : Promise.resolve([] as GitLabEvent[])
      ]);

      // ── 2. Determine which authored MRs to process ─────────────────────
      const mrsToProcess = options.includeAllMRStates
        ? allMRs.slice(0, options.maxMRs)
        : allMRs.filter(m => m.state === 'merged').slice(0, options.maxMRs);

      // Exclude reviewed MRs the user also authored (to avoid double-counting)
      const authoredIds = new Set(allMRs.map(m => m.id));
      const reviewOnlyMRs = reviewedMRs
        .filter(m => !authoredIds.has(m.id))
        .slice(0, options.maxMRs);

      const previews: EvidencePreview[] = [];
      let evidenceCreated = 0;
      let duplicatesSkipped = 0;
      let duoAnalyzed = 0;
      let coachingMoments = 0;
      let issuesProcessed = 0;
      let eventsProcessed = 0;

      // ── 3. Process authored MRs ─────────────────────────────────────────
      onProgress?.(`Analysing ${mrsToProcess.length} MRs…`);
      for (let i = 0; i < mrsToProcess.length; i++) {
        const mr = mrsToProcess[i];
        const activityDate = (mr.merged_at || mr.created_at || '').split('T')[0];

        let analysis: DuoAnalysis;
        try {
          analysis = options.mode === 'duo' ? await this.analyzeMRWithDuo(mr) : this.analyzeMRBasic(mr);
          if (options.mode === 'duo') duoAnalyzed++;
        } catch {
          analysis = this.analyzeMRBasic(mr);
        }

        const evidence = this.toEvidence(analysis, mr.web_url, mr.id.toString(), activityDate);
        if (await this.checkDuplicate(evidence.sourceUrl || '')) { duplicatesSkipped++; continue; }

        if (options.preview) {
          previews.push({ ...evidence, sourceItem: `MR !${mr.iid} (${mr.state})`, duoAnalysis: JSON.stringify(analysis, null, 2), editable: true });
        } else {
          await dataManager.addEvidenceAsync(evidence);
          evidenceCreated++;
        }
        if (i > 0 && i % 5 === 0) onProgress?.(`MRs: ${i}/${mrsToProcess.length}…`);
      }

      // ── 4. Process reviewed MRs (coaching evidence) ─────────────────────
      if (reviewOnlyMRs.length > 0) {
        onProgress?.(`Analysing ${reviewOnlyMRs.length} code reviews…`);
        for (const mr of reviewOnlyMRs) {
          const activityDate = (mr.merged_at || mr.created_at || '').split('T')[0];
          const reviewEvidence = this.toEvidence({
            category: 'coaching',
            priority: 'medium',
            impact: 'Code review / mentoring',
            title: `Reviewed MR: ${mr.title.slice(0, 60)}`,
            description: `Reviewed and provided feedback on: ${mr.title}. Author: ${mr.author?.name || 'unknown'}`,
            promotionRelevance: 65,
            tags: ['gitlab', 'code-review', 'coaching', mr.author?.username || ''],
            seniorManagerSignals: ['Code review leadership', 'Technical mentoring']
          }, mr.web_url + '#reviewed', mr.id.toString(), activityDate);

          if (await this.checkDuplicate(reviewEvidence.sourceUrl || '')) { duplicatesSkipped++; continue; }

          if (options.preview) {
            previews.push({ ...reviewEvidence, sourceItem: `Review of MR !${mr.iid}`, duoAnalysis: 'code-review', editable: true });
          } else {
            await dataManager.addEvidenceAsync(reviewEvidence);
            evidenceCreated++;
            coachingMoments++;
          }
        }
      }

      // ── 5. Process issues (authored + assigned) ─────────────────────────
      if (issues.length > 0) {
        onProgress?.(`Analysing ${Math.min(issues.length, options.maxIssues)} issues…`);
        for (const issue of issues.slice(0, options.maxIssues)) {
          // Only capture closed issues (resolved = delivery evidence) or
          // high-signal open issues (strategic/architectural)
          const analysis = this.analyzeIssueBasic(issue);
          if (analysis.promotionRelevance < 50) continue;  // Skip trivial issues

          const activityDate = (issue.closed_at || issue.created_at || '').split('T')[0];
          const evidence = this.toEvidence(analysis, issue.web_url, `issue-${issue.id}`, activityDate);

          if (await this.checkDuplicate(evidence.sourceUrl || '')) { duplicatesSkipped++; continue; }

          if (options.preview) {
            previews.push({ ...evidence, sourceItem: `Issue #${issue.iid} (${issue.state})`, duoAnalysis: JSON.stringify(analysis, null, 2), editable: true });
          } else {
            await dataManager.addEvidenceAsync(evidence);
            evidenceCreated++;
            issuesProcessed++;
          }
        }
      }

      // ── 6. Process events (comments, approvals, pushes) ─────────────────
      if (events.length > 0) {
        onProgress?.(`Analysing ${events.length} activity events…`);
        for (const event of events) {
          const analysis = this.analyzeEventBasic(event);
          if (!analysis) continue;

          const activityDate = event.created_at.split('T')[0];
          // Build a stable source URL for deduplication
          const sourceUrl = event.note?.url
            || `https://gitlab.com/events/${event.id}`;

          const evidence = this.toEvidence(analysis, sourceUrl, `event-${event.id}`, activityDate);
          if (await this.checkDuplicate(evidence.sourceUrl || '')) { duplicatesSkipped++; continue; }

          if (options.preview) {
            previews.push({ ...evidence, sourceItem: `Event: ${event.action_name} ${event.target_type || ''}`, duoAnalysis: JSON.stringify(analysis, null, 2), editable: true });
          } else {
            await dataManager.addEvidenceAsync(evidence);
            evidenceCreated++;
            eventsProcessed++;
          }
        }
      }

      localStorage.setItem('gitlab-last-sync', new Date().toISOString());

      return {
        success: true,
        mrsFound: allMRs.length,
        issuesFound: issues.length,
        evidenceCreated,
        evidencePreviewed: previews.length,
        duoAnalyzed,
        coachingMoments,
        duplicatesSkipped,
        reviewedMRsFound: reviewOnlyMRs.length,
        issuesProcessed,
        eventsProcessed,
        previews: options.preview ? previews : undefined
      };

    } catch (error) {
      return { ...empty, success: false, error: error instanceof Error ? error.message : 'Unknown' };
    }
  }

  async saveEvidencePreview(preview: EvidencePreview): Promise<void> {
    const { sourceItem, duoAnalysis, editable, ...evidence } = preview;
    await dataManager.addEvidenceAsync(evidence);
  }

  /** Async duplicate check against SQLite — replaces broken loadAll() call */
  private async checkDuplicate(sourceUrl: string): Promise<boolean> {
    if (!sourceUrl) return false;
    try {
      const all = await dataManager.getAllEvidence();
      return all.some(e => e.sourceUrl === sourceUrl);
    } catch {
      return false;
    }
  }

  private toEvidence(
    analysis: DuoAnalysis,
    sourceUrl: string,
    gitlabId: string,
    activityDate?: string
  ): Omit<Evidence, 'id'> {
    return {
      title: analysis.title,
      description: analysis.description,
      category: analysis.category,
      priority: analysis.priority,
      date: activityDate || new Date().toISOString().split('T')[0],
      impact: analysis.impact,
      source: 'gitlab',
      direction: 'about-me',
      subject: 'Nitin Dutt Sharma',
      observer: 'Nitin Dutt Sharma',
      person: 'Nitin Dutt Sharma',
      tags: analysis.tags,
      verified: true,
      promotionRelevance: analysis.promotionRelevance,
      sourceUrl,
      metadata: {
        gitlabMRId: gitlabId,
        extractionMethod: 'enhanced-basic',
        strategicValue: analysis.strategicValue,
        trustPoints: analysis.trustSignals?.reduce((sum, t) => sum + t.points, 0) || 0
      }
    };
  }

  getLastSyncTime(): string | null {
    return localStorage.getItem('gitlab-last-sync');
  }
}

export const gitlabService = new GitLabService();