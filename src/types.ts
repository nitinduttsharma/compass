// src/types.ts - v2.0.7 Enhanced with AI Prompt Library types
// COMPLETE VERSION WITH INTELLIGENCE + EXTRACTION + PROMPT LIBRARY TYPES

export interface Person {
  id: string;
  name: string;
  role: string;
  category: 'team' | 'leadership' | 'peers' | 'stakeholders';
  relationshipType?: 'direct-manager' | 'skip-level' | 'other-director' | 'leadership-peer' | 'direct-report' | 'direct-peer' | 'indirect-peer' | 'stakeholder';
  relationshipWeight?: number;
  reportsTo?: string;
  score: number;
  trend: 'up' | 'down' | 'stable';
  lastInteraction: string;
  trustSignals: number | {
    total: number;
    theyTrustMe: number;
    iTrustThem: number;
    theyTrustMeItems: Evidence[];
    iTrustThemItems: Evidence[];
  };
  googleDocUrl: string;
  oneNoteUrl: string;
  meetingPattern: string;
  colorName?: string;
  displayOrder?: number;
}

export type FeedbackSource =
  'email' |
  'slack' |
  'meeting' |
  'onenote' |
  'gitlab' |
  'verbal' |
  'sync-note' |
  'observation' |
  'action-completion' |
  'project-completion' |
  'onenote-generator' |
  'communication-assistant' |
  'smart-agenda' |
  'daily-actions' |
  'week-planner' |
  'prompt-library';

export interface Evidence {
  id: string;
  title: string;
  description: string;
  date: string;
  category: 'technical' | 'coaching' | 'strategic' | 'delivery' | 'leadership' | 'trust' | 'platform-depth';
  priority: 'high' | 'medium' | 'low';
  impact: string;
  source: FeedbackSource | 'manual' | 'ai-extracted' | 'google-docs' | 'historical-import';
  direction: 'about-me' | 'about-them';
  subject: string;
  observer: string;
  person?: string;
  tags: string[];
  verified: boolean;
  promotionRelevance: number;
  sourceUrl?: string;
  subjectType?: 'list-person' | 'other-person';
  confidence?: number;
  metadata?: {
    meetingDate?: string;
    meetingType?: string;
    extractionMethod?: string;
    originalAction?: string;
    completedOn?: string;
    trustPoints?: number;
    learningSource?: string;
    gitlabLink?: string;
    winType?: string;
    gitlabMRId?: string;
    gitlabIssueId?: string;
    strategicValue?: string;
  };
}

export interface ActionItem {
  id: string;
  priority: 'critical' | 'important' | 'opportunity';
  item: string;
  category?: string;
  impact?: string;
  person?: string;
  dueDate?: string;
  completed: boolean;
  createdDate: string;
  source?: 'manual' | 'onenote' | 'onenote-generator' | 'leadership-pulse' | 'smart-agenda';
  linkedEvidence?: string;
}

export interface Project {
  id: string;
  name: string;
  dri: string;
  status: 'on-track' | 'at-risk' | 'complete' | 'in-progress' | 'blocked' | 'not-started' | 'on-hold' | 'parked';
  completion: number;
  quarter: string;
  priority: 'p0' | 'p1' | 'p2';
  targetDate?: string;
  blockers?: string;
  lastUpdated: string;
  description?: string;
}

export interface Scores {
  overall: number;
  technical: number;
  leadership: number;
  strategic: number;
  delivery: number;
  lastUpdated: string;
}

export interface TeamMember {
  name: string;
  currentRole: string;
  targetRole: string;
  scores: {
    overall: number;
    technical: number;
    leadership: number;
    communication: number;
    strategic: number;
  };
  promotionReadiness: number;
  targetDate: string;
  evidenceItems: string[];
  coachingMoments: number;
  lastUpdated: string;
}

export interface TeamMemberContext {
  personName: string;
  currentRole: string;
  targetRole: string;
  targetDate: string;
  keyFocus: string[];
  recentWins: string[];
  developmentNeeds: string[];
  lastUpdated: string;
}

export interface CompassData {
  evidence: Evidence[];
  actions: ActionItem[];
  projects: Project[];
  scores: Scores;
  teamPerformance: TeamMember[];
  people: Person[];
  teamContext: TeamMemberContext[];
  aiPrompts?: AIPrompt[];
  version: string;
  lastBackup: string;
}

export interface PersonColor {
  bg: string;
  border: string;
  text: string;
  icon: string;
  iconColor: string;
  hex: string;
  name: string;
  bgDark?: string;
  borderDark?: string;
  textDark?: string;
  iconColorDark?: string;
}

export interface TeamMemberStats {
  evidenceItems: number;
  technicalItems: number;
  coachingMoments: number;
  strategicItems: number;
  deliveryItems: number;
  technical: number;
  leadership: number;
  communication: number;
  strategic: number;
  promotionReadiness: number;
}

// ============================================
// LEADERSHIP PULSE INTELLIGENCE TYPES
// ============================================

export interface PlatformDepth {
  gitProficiency: { score: number; evidenceCount: number; description: string };
  goProficiency: { score: number; evidenceCount: number; description: string };
  rubyProficiency: { score: number; evidenceCount: number; description: string };
  platformArchitecture: { score: number; evidenceCount: number; description: string };
  observability: { score: number; evidenceCount: number; description: string };
  awsCloud: { score: number; evidenceCount: number; description: string };
  kubernetes: { score: number; evidenceCount: number; description: string };
  automation: { score: number; evidenceCount: number; description: string };
  incidentManagement: { score: number; evidenceCount: number; description: string };
  securityCompliance: { score: number; evidenceCount: number; description: string };
  databases: { score: number; evidenceCount: number; description: string };
  rateLimiting: { score: number; evidenceCount: number; description: string };
  technicalEngagement: {
    gdcmocIncidents: number;
    onCallShifts: number;
    craigAssignments: number;
    automationMRs: number;
    technicalMRComments: number;
  };
  focusAreas: FocusArea[];
}

export interface FocusArea {
  area: string;
  currentLevel: number;
  targetLevel: number;
  description?: string;
  evidenceCount?: number;
  suggestedActions: string[];
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface StrategicPriority {
  type: 'relationship' | 'credibility' | 'performance' | 'delivery' | 'opportunity';
  severity: 'urgent' | 'important' | 'opportunity';
  title: string;
  context: string;
  recommendation: string;
  dataSource: string;
  person?: string;
  dueDate?: string;
}

export interface TacticalAction {
  action: string;
  priority: 'high' | 'medium' | 'low';
  owner: string;
  dueDate?: string;
  rationale: string;
  impact: string;
  category: 'relationship' | 'technical' | 'team' | 'strategic';
}

export interface UrgentItem {
  title: string;
  severity: 'critical' | 'warning' | 'info';
  context: string;
  immediateAction: string;
  person?: string;
  daysOverdue?: number;
}

export interface StakeholderIntelligence {
  person: Person;
  healthScore: number;
  daysSinceLastInteraction: number;
  needsFromMe: ActionRecommendation[];
  needsFromThem: ActionRecommendation[];
  recentSignals: Evidence[];
  alert?: string;
  priority: 'urgent' | 'important' | 'maintain';
  relationshipLevel: 'direct-manager' | 'skip-level' | 'other-director';
}

export interface PeerIntelligence {
  person: Person;
  healthScore: number;
  daysSinceLastInteraction: number;
  needsFromMe: ActionRecommendation[];
  needsFromThem: ActionRecommendation[];
  recentCollaboration: Evidence[];
  alert?: string;
  priority: 'high' | 'medium' | 'low';
  peerType: 'direct-peer' | 'indirect-peer';
}

export interface TeamMemberIntelligence {
  person: Person;
  currentProgress: string;
  needsFromMe: ActionRecommendation[];
  personShouldDo: ActionRecommendation[];
  signals: string[];
  trajectory: 'accelerating' | 'on-track' | 'needs-attention' | 'at-risk';
  urgency: 'high' | 'medium' | 'low';
  promotionReadiness: number;
}

export interface ActionRecommendation {
  action: string;
  priority: 'high' | 'medium' | 'low';
  rationale: string;
  impact?: string;
  dueDate?: string;
  category?: string;
}

export interface RoadmapIntelligence {
  critical: RoadmapItem[];
  upcoming: RoadmapItem[];
  myCommitments: Commitment[];
  teamDRIs: TeamDRI[];
}

export interface RoadmapItem {
  project: Project;
  status: 'on-track' | 'at-risk' | 'blocked';
  priority: 'p0' | 'p1' | 'p2';
  myRole: string;
  recommendation?: string;
}

export interface Commitment {
  what: string;
  who: string;
  when: string;
  status: 'on-track' | 'at-risk' | 'overdue';
}

export interface TeamDRI {
  person: string;
  project: string;
  readiness: number;
  support: string[];
}

export interface TacticalIntelligence {
  myFocus: {
    strategic: StrategicPriority[];
    tactical: TacticalAction[];
    urgent: UrgentItem[];
  };
  leadership: {
    directManager?: StakeholderIntelligence;
    skipLevel?: StakeholderIntelligence;
    otherDirectors: StakeholderIntelligence[];
  };
  peers: PeerIntelligence[];
  stakeholders: StakeholderIntelligence[];
  team: TeamMemberIntelligence[];
  roadmap: RoadmapIntelligence;
  myDevelopment: {
    platformDepth: PlatformDepth;
    focusAreas: FocusArea[];
    strengths: string[];
    growthAreas: string[];
  };
  generatedAt: string;
}

// ============================================
// ONENOTE EXTRACTION TYPES
// ============================================

export interface WinItem {
  title: string;
  description: string;
  date: string;
  person: string;
  direction: 'about-me' | 'about-them';
}


// ============================================
// LAYOUT CUSTOMIZATION TYPES
// ============================================

export type ModuleKey = 'execution' | 'ai' | 'dashboard' | 'system';

export interface LayoutPreferences {
  moduleOrder: ModuleKey[];
  subTabOrder: {
    [key: string]: string[];
  };
  visibility: {
    modules: {
      [key: string]: boolean;
    };
    tabs: {
      [key: string]: boolean;
    };
  };
}

// ============================================
// AI PROMPT LIBRARY TYPES (NEW v2.0.7)
// ============================================

export type AIModel = 'GitLab Duo' | 'Claude' | 'Gemini' | 'ChatGPT';

export type ToolIntegration =
  | 'smart-agenda'
  | 'onenote-generator'
  | 'communication-assistant'
  | 'appraisal-generator'
  | 'promotion-builder'
  | 'evidence-extractor'
  | 'standalone';

export type PromptCategory =
  | 'Meeting & Communication'
  | 'Code Review'
  | 'Incident Response'
  | 'Performance Review'
  | 'Coaching & Feedback'
  | 'Technical Writing'
  | 'Strategy & Planning'
  | 'Custom';

export type MeetingType =
  | 'direct-report'
  | 'manager'
  | 'peer'
  | 'stakeholder'
  | 'skip-level'
  | 'cross-team'
  | 'customer';

export interface AIPrompt {
  id: string;
  title: string;
  description: string;
  category: PromptCategory;
  tags: string[];

  // Prompt content
  promptText: string;
  systemPrompt?: string;
  variables: PromptVariable[];

  // Tool integration
  usableIn: ToolIntegration[];
  isDefault: boolean;
  meetingType?: MeetingType;

  // AI model compatibility
  testedModels: AIModelCompatibility[];
  bestModel?: AIModel;

  // Generation settings
  temperature: number;
  topP?: number;
  outputFormat?: 'markdown' | 'json' | 'text' | 'structured';
  outputLength?: string;
  exampleOutput?: string;

  // Usage tracking
  usageCount: number;
  lastUsed?: Date;
  effectiveness: 1 | 2 | 3 | 4 | 5;
  isFavorite: boolean;

  // Context
  whenToUse?: string;
  exampleInput?: string;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  isPrivate: boolean;
  version: number;
}

export interface PromptVariable {
  name: string;
  placeholder: string;
  description: string;
  required: boolean;
  defaultValue?: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: string[];
}

export interface AIModelCompatibility {
  model: AIModel;
  rating: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  isBest: boolean;
  lastTested?: Date;
}

export interface CoachingMoment {
  who: string;
  topic: string;
  approach: string;
  impact: 'high' | 'medium' | 'low';
  date: string;
  category: 'technical' | 'leadership' | 'communication' | 'strategic';
}

export interface CoachingNeed {
  area: string;
  context: string;
  action: string;
  date: string;
  priority: 'high' | 'medium' | 'low';
}

export interface RelationshipHealth {
  person: string;
  level: 'strong' | 'good' | 'building' | 'concern';
  trustSignals: {
    positive: string[];
    concerns: string[];
  };
  communicationQuality: 'excellent' | 'good' | 'needs-work';
  collaborationQuality: 'excellent' | 'good' | 'needs-work';
  trajectory: 'improving' | 'stable' | 'declining';
  progression: string;
  lastAssessed: Date;
}

export interface OneNoteGenerationResult {
  fullContent: string;
  structured: {
    metadata: {
      person: string;
      date: string;
      meetingType: MeetingType;
      meetingNumber: number;
    };
    theirPerformance?: {
      person: string;
      scores: {
        technical?: number;
        delivery?: number;
        leadership?: number;
        strategic?: number;
      };
      evidence: Omit<Evidence, 'id'>[];
    };
    myPerformance?: {
      person: string;
      scores: Record<string, number>;
      evidence: Omit<Evidence, 'id'>[];
    };
    coaching: {
      iCoached: CoachingMoment[];
      theyCoached: CoachingMoment[];
      iNeedCoaching: CoachingNeed[];
    };
    relationshipHealth: Omit<RelationshipHealth, 'lastAssessed'>;
    actions: Omit<ActionItem, 'id' | 'createdDate' | 'completed'>[];
  };
}

// ============================================
// ONENOTE DOCUMENT PERSISTENCE (v2.0.7)
// ============================================

export interface OneNoteDocument {
  id: string;
  person: string;
  meetingDate: string;
  meetingNumber: number;
  meetingType: MeetingType;
  markdownContent: string;
  htmlContent: string;
  generatedAt: Date;
  promptUsed: string;
  aiModel: AIModel;
  evidenceCreated: number;
  scoresUpdated: string[];
  actionsCreated: number;
  isCurrent: boolean;
  version: number;
}
// ============================================
// OPERATIONAL MASTERY TYPES (v1.0.0)
// ============================================

export interface OperationalTask {
  id: string;
  name: string;
  time?: string;
  duration?: string;
  trigger?: string;
  priority: 'P0' | 'P1' | 'P2';
  what: string;
  why: string;
  how?: string[];
  tips: string[];
  links?: TaskLink[];
  protocol?: string;
  rule?: string;
  category: 'daily-morning' | 'daily-ongoing' | 'daily-evening' | 'weekly';
  dayOfWeek?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  isCritical?: boolean;
  timeEstimate?: string;
  completed?: boolean;
  count?: number;
  createdAt: Date;
  updatedAt: Date;
  isCustom: boolean;
}

export interface TaskLink {
  title: string;
  url: string;
}

export interface KnowledgeItem {
  id: string;
  source: 'samir' | 'florbela' | 'oriol' | 'stephen' | 'brendan' | 'craig' | 'amy' | 'custom';
  topic: string;
  rule: string;
  detail: string;
  when?: string;
  format?: string;
  link?: string;
  examples?: string;
  category: 'decision-framework' | 'protocol' | 'strategic' | 'operational' | 'team-insight' | 'platform';
  isCustom: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OperationalProgress {
  incidents: number;
  docs: number;
  sessions: number;
  weeks: number;
  lastResetDate: string;
  weekStartDate: string;
}

export interface OperationalMasteryData {
  tasks: OperationalTask[];
  knowledge: KnowledgeItem[];
  progress: OperationalProgress;
  version: string;
}