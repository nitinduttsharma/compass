// src/services/intelligenceAnalyzer.ts
// v2.3.0 - Quality-Based Relationship Health System
// COMPLETE FILE - Ready to replace existing intelligenceAnalyzer.ts

import { Evidence, Person, ActionItem, CoachingMoment, RelationshipHealth, MeetingType } from '../types';
import { oneNoteDocumentService } from './oneNoteDocumentService';

// ============================================
// CONSTANTS
// ============================================

const EXPECTED_CADENCE_DAYS: Record<string, number> = {
  // Leadership
  'Florbela Viegas': 7,  // Weekly 1:1
  // Peers
  'Craig Miskell': 7,
  'Stephen Denham': 7,
  'Amy Shiel': 14,
  'Oriol Lluch': 7,
  'Chris Balane': 14,
  // Team
  'Brendan McKitrick': 7,
  'Corey Cross': 7,
  'Harpratap Singh': 7,
  'Chuck Daminato': 7,
  // Stakeholders
  'Rachael Nienabar': 21
};

// ============================================
// HELPER INTERFACES
// ============================================

export interface TrafficLight {
  color: '🟢' | '🟡' | '🔴';
  score: number;
  label: string;
}

export interface WeeklyPriority {
  id: string;
  title: string;
  type: 'relationship' | 'technical' | 'strategic' | 'delivery' | 'team';
  urgency: 'urgent' | 'important' | 'opportunity';
  impactStars: number; // 1-5
  effortStars: number; // 1-5
  description: string;
  evidenceValue: string[];
  deadline?: string;
  actions: Array<{ label: string; action: string }>;
}

// ============================================
// ENHANCED RELATIONSHIP ALERT INTERFACE
// ============================================

export interface RelationshipAlert {
  person: string;
  role: string;
  daysSince: number;
  importance: 'critical' | 'high' | 'medium';
  why: string;
  action: string;

  // Quality-based health intelligence
  healthScore: number;                    // 0-100 overall quality score
  traffic: '🟢' | '🟡' | '🔴';           // Traffic light indicator
  cadenceExpected: number;                 // Expected meeting frequency (days)
  cadenceStatus: 'on-track' | 'due-soon' | 'overdue';
  momentum: 'improving' | 'steady' | 'declining';

  // 4-Factor Breakdown
  evidenceScore: number;                   // 0-100 evidence quality
  oneNoteScore: number;                    // 0-100 OneNote engagement
  cadenceScore: number;                    // 0-100 cadence adherence
  trustScore: number;                      // 0-100 trust signals

  // Intelligence details
  evidenceCounts: {
    total: number;
    technical: number;
    coaching: number;
    strategic: number;
    trust: number;
    highPriority: number;
  };

  oneNoteDetails: {
    lastGenerated: string | null;
    daysSinceNote: number;
    totalNotes: number;
    hasPatterns: boolean;
    evidenceCreated: number;
  };

  evidenceGaps: Array<{
    category: string;
    current: number;
    target: number;
    priority: 'high' | 'medium' | 'low';
  }>;

  recentActivity: Array<{
    date: string;
    type: 'evidence' | 'onenote' | 'action' | 'trust';
    category: string;
    description: string;
  }>;

  recommendations: {
    urgent: string[];      // Add to Daily Actions (Critical)
    thisWeek: string[];    // Add to Daily/Week (Important)
    maintain: string[];    // Add to Week Planner (Maintain)
  };

  quickLinks: {
    oneNoteCount: number;
    evidenceCount: number;
    actionsCount: number;
    coachingCount: number;
  };
}

export interface Opportunity {
  id: string;
  title: string;
  category: 'technical' | 'leadership' | 'strategic';
  value: string;
  actions: string[];
  evidence: Evidence[];
}

export interface CommandCenterIntelligence {
  weeklyPriorities: {
    high: WeeklyPriority[];
    medium: WeeklyPriority[];
    low: WeeklyPriority[];
  };
  opportunities: Opportunity[];
  relationshipAlerts: RelationshipAlert[];
  quickHealth: {
    overall: TrafficLight;
    technical: TrafficLight;
    teamDev: TrafficLight;
    strategic: TrafficLight;
    delivery: TrafficLight;
  };
  focusAreas: string[];
  nextActions: string[];
}

export interface ProfileIntelligence {
  relationshipHealth: Array<{
    person: string;
    category: string;
    level: 'strong' | 'good' | 'building' | 'concern';
    trustSignals: { positive: string[]; concerns: string[] };
    trajectory: 'improving' | 'stable' | 'declining';
  }>;
  platformDepth: {
    areas: Array<{
      name: string;
      score: number;
      evidenceCount: number;
      focusLevel: 'strength' | 'developing' | 'needs-focus';
    }>;
  };
  teamDevelopment: Array<{
    person: string;
    trajectory: 'accelerating' | 'on-track' | 'needs-attention';
    keyWins: string[];
    focusAreas: string[];
  }>;
  effectiveness: {
    overall: { emoji: string; status: string; label: string; count: number };
    technical: { emoji: string; status: string; label: string; count: number };
    teamDev: { emoji: string; status: string; label: string; count: number };
    strategic: { emoji: string; status: string; label: string; count: number };
    delivery: { emoji: string; status: string; label: string; count: number };
  };
  evidencePatterns: {
    byCategory: Array<{
      category: string;
      count: number;
      trend: 'up' | 'down' | 'steady';
    }>;
  };
  topAchievements: Array<{
    title: string;
    description: string;
    date: string;
    category: string;
    impact: string;
    promotionRelevance: number;
  }>;
}

// ============================================
// QUALITY-BASED SCORING FUNCTIONS
// ============================================

/**
 * Get last interaction date from BOTH Evidence AND OneNote
 */
async function getLastInteractionDate(
  personName: string,
  personEvidence: Evidence[]
): Promise<Date | null> {
  // Get latest evidence date
  let latestEvidence: Date | null = null;
  if (personEvidence.length > 0) {
    const sorted = personEvidence.sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    latestEvidence = new Date(sorted[0].date);
  }

  // Get latest OneNote date
  let latestNote: Date | null = null;
  try {
    const history = await oneNoteDocumentService.getHistory(personName);
    if (history.length > 0) {
      latestNote = new Date(history[0].meetingDate);
    }
  } catch (error) {
    console.warn(`Failed to get OneNote history for ${personName}:`, error);
  }

  // Return most recent
  if (!latestEvidence && !latestNote) return null;
  if (!latestEvidence) return latestNote;
  if (!latestNote) return latestEvidence;

  return latestEvidence > latestNote ? latestEvidence : latestNote;
}

/**
 * Calculate evidence quality score (0-100)
 * Factors: quantity, recency, diversity, priority
 */
function calculateEvidenceScore(personEvidence: Evidence[]): number {
  if (personEvidence.length === 0) return 20;

  const now = Date.now();
  const stats = personEvidence.reduce((acc, e) => {
    const daysSince = Math.floor((now - new Date(e.date).getTime()) / 86400000);
    acc.recent += daysSince <= 7 ? 1 : 0;
    acc.categories.add(e.category);
    acc.highPriority += e.priority === 'high' ? 1 : 0;
    return acc;
  }, { recent: 0, categories: new Set<string>(), highPriority: 0 });

  const score = 40
    + Math.min(20, personEvidence.length * 2)   // quantity bonus
    + Math.min(20, stats.recent * 5)             // recency bonus
    + stats.categories.size * 2                  // diversity bonus
    + Math.min(10, stats.highPriority * 2);      // priority bonus

  return Math.min(100, Math.max(0, score));
}

/**
 * Calculate OneNote engagement score (0-100)
 * Factors: total notes, recency, evidence creation rate
 */
async function calculateOneNoteScore(personName: string): Promise<{
  score: number;
  details: {
    lastGenerated: string | null;
    daysSinceNote: number;
    totalNotes: number;
    hasPatterns: boolean;
    evidenceCreated: number;
  };
}> {
  try {
    const history = await oneNoteDocumentService.getHistory(personName);

    if (history.length === 0) {
      return {
        score: 30, // Baseline for no notes
        details: {
          lastGenerated: null,
          daysSinceNote: 999,
          totalNotes: 0,
          hasPatterns: false,
          evidenceCreated: 0
        }
      };
    }

    let score = 50; // Base for having notes

    // Quantity bonus (max +15)
    const quantityBonus = Math.min(15, history.length * 3);
    score += quantityBonus;

    // Recency bonus (max +20)
    const lastNote = history[0];
    const daysSince = Math.floor(
      (Date.now() - new Date(lastNote.meetingDate).getTime()) / 86400000
    );
    let recencyBonus = 0;
    if (daysSince <= 7) recencyBonus = 20;
    else if (daysSince <= 14) recencyBonus = 15;
    else if (daysSince <= 21) recencyBonus = 10;
    else if (daysSince <= 30) recencyBonus = 5;
    score += recencyBonus;

    // Evidence creation rate (max +15)
    const totalEvidence = history.reduce((sum, doc) => sum + doc.evidenceCreated, 0);
    const avgEvidencePerNote = history.length > 0 ? totalEvidence / history.length : 0;
    const evidenceBonus = Math.min(15, avgEvidencePerNote * 2);
    score += evidenceBonus;

    return {
      score: Math.min(100, Math.max(0, score)),
      details: {
        lastGenerated: lastNote.meetingDate,
        daysSinceNote: daysSince,
        totalNotes: history.length,
        hasPatterns: history.length >= 3,
        evidenceCreated: totalEvidence
      }
    };
  } catch (error) {
    console.warn(`Failed to calculate OneNote score for ${personName}:`, error);
    return {
      score: 30,
      details: {
        lastGenerated: null,
        daysSinceNote: 999,
        totalNotes: 0,
        hasPatterns: false,
        evidenceCreated: 0
      }
    };
  }
}

/**
 * Calculate cadence adherence score (0-100)
 * Compares actual vs expected meeting frequency
 */
function calculateCadenceScore(
  daysSince: number,
  expectedCadence: number
): number {
  const daysOverdue = daysSince - expectedCadence;

  if (daysOverdue <= 0) return 100; // On time or early
  if (daysOverdue <= 3) return 90;  // Slightly late
  if (daysOverdue <= 7) return 70;  // Due soon
  if (daysOverdue <= 14) return 40; // Overdue
  return 10; // Very overdue
}

/**
 * Calculate trust signals score (0-100)
 */
function calculateTrustScore(personEvidence: Evidence[]): number {
  const trustEvidence = personEvidence.filter(e => e.category === 'trust');

  if (trustEvidence.length === 0) return 50; // Neutral baseline

  let score = 60; // Base for having trust signals

  // Quantity bonus (max +25)
  const quantityBonus = Math.min(25, trustEvidence.length * 8);
  score += quantityBonus;

  // Recency bonus (max +15)
  const now = Date.now();
  const recentTrust = trustEvidence.filter(e => {
    const daysSince = Math.floor((now - new Date(e.date).getTime()) / 86400000);
    return daysSince <= 14;
  }).length;
  const recencyBonus = Math.min(15, recentTrust * 5);
  score += recencyBonus;

  return Math.min(100, Math.max(0, score));
}

/**
 * Generate recommendations based on scores
 */
function generateRecommendations(
  person: string,
  healthScore: number,
  evidenceScore: number,
  oneNoteScore: number,
  cadenceScore: number,
  trustScore: number,
  cadenceStatus: 'on-track' | 'due-soon' | 'overdue'
): {
  urgent: string[];
  thisWeek: string[];
  maintain: string[];
} {
  const urgent: string[] = [];
  const thisWeek: string[] = [];
  const maintain: string[] = [];

  // Critical issues (urgent)
  if (healthScore < 40) {
    urgent.push(`Schedule immediate 1:1 with ${person}`);
  }
  if (cadenceScore < 40) {
    urgent.push(`Meeting overdue - reach out today`);
  }

  // Important actions (this week)
  if (evidenceScore < 50) {
    thisWeek.push(`Create evidence from recent work with ${person}`);
  }
  if (oneNoteScore < 50) {
    thisWeek.push(`Generate OneNote to capture relationship progress`);
  }
  if (cadenceStatus === 'due-soon') {
    thisWeek.push(`Schedule next 1:1 before cadence slips`);
  }

  // Maintenance (doing well)
  if (healthScore >= 70) {
    maintain.push(`Strong relationship - keep current cadence`);
  }
  if (trustScore >= 70) {
    maintain.push(`Trust signals strong - document growth moments`);
  }
  if (evidenceScore >= 70 && oneNoteScore >= 70) {
    maintain.push(`Evidence pipeline healthy - maintain rhythm`);
  }

  return { urgent, thisWeek, maintain };
}

/**
 * Analyze evidence gaps by category
 */
function analyzeEvidenceGaps(
  personEvidence: Evidence[],
  category: string
): Array<{
  category: string;
  current: number;
  target: number;
  priority: 'high' | 'medium' | 'low';
}> {
  const counts = personEvidence.reduce(
    (acc, e) => {
      if (e.category in acc) acc[e.category as keyof typeof acc]++;
      return acc;
    },
    { technical: 0, coaching: 0, strategic: 0, trust: 0 }
  );

  // Targets vary by relationship category
  const targets =
    category === 'leadership' ? { technical: 3, coaching: 2, strategic: 5, trust: 3 } :
      category === 'team' ? { technical: 5, coaching: 8, strategic: 2, trust: 2 } :
        { technical: 3, coaching: 1, strategic: 3, trust: 1 }; // peers/stakeholders

  const gaps: Array<{
    category: string;
    current: number;
    target: number;
    priority: 'high' | 'medium' | 'low';
  }> = [];

  Object.entries(counts).forEach(([cat, count]) => {
    const target = targets[cat as keyof typeof targets];
    const deficit = target - count;

    if (deficit > 0) {
      gaps.push({
        category: cat,
        current: count,
        target: target,
        priority: deficit >= 3 ? 'high' : deficit >= 2 ? 'medium' : 'low'
      });
    }
  });

  return gaps;
}

/**
 * Build recent activity timeline
 */
async function buildRecentActivity(
  personName: string,
  personEvidence: Evidence[]
): Promise<Array<{
  date: string;
  type: 'evidence' | 'onenote' | 'action' | 'trust';
  category: string;
  description: string;
}>> {
  const activity: Array<{
    date: string;
    type: 'evidence' | 'onenote' | 'action' | 'trust';
    category: string;
    description: string;
  }> = [];

  // Add recent evidence (last 14 days)
  const now = Date.now();
  personEvidence.forEach(e => {
    const daysSince = Math.floor((now - new Date(e.date).getTime()) / 86400000);
    if (daysSince <= 14) {
      activity.push({
        date: e.date,
        type: e.category === 'trust' ? 'trust' : 'evidence',
        category: e.category,
        description: e.title
      });
    }
  });

  // Add recent OneNote (last 14 days)
  try {
    const history = await oneNoteDocumentService.getHistory(personName);
    history.forEach(doc => {
      const daysSince = Math.floor(
        (now - new Date(doc.meetingDate).getTime()) / 86400000
      );
      if (daysSince <= 14) {
        activity.push({
          date: doc.meetingDate,
          type: 'onenote',
          category: doc.meetingType,
          description: `Meeting #${doc.meetingNumber} - ${doc.evidenceCreated} evidence created`
        });
      }
    });
  } catch (error) {
    // OneNote history not available
  }

  // Sort by date (most recent first)
  return activity.sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

// ============================================
// MAIN RELATIONSHIP ALERTS FUNCTION (ASYNC)
// ============================================

async function findRelationshipAlerts(
  evidence: Evidence[],
  people: Person[]
): Promise<RelationshipAlert[]> {
  const allImportantPeople = people.filter(p =>
    p.category === 'leadership' || p.category === 'peers' || p.category === 'team'
  );

  // Build evidence index once — O(n) — instead of filtering per person
  const evidenceByPerson = evidence.reduce((map, e) => {
    ([e.subject, e.person] as (string | undefined)[])
      .filter((n): n is string => Boolean(n))
      .forEach(name => {
        if (!map[name]) map[name] = [];
        map[name].push(e);
      });
    return map;
  }, {} as Record<string, Evidence[]>);

  const alerts = await Promise.all(
    allImportantPeople.map(async (person) => {
      const personEvidence = evidenceByPerson[person.name] || [];

      // Get last interaction from Evidence AND OneNote
      const lastInteraction = await getLastInteractionDate(person.name, personEvidence);
      const daysSince = lastInteraction
        ? Math.floor((Date.now() - lastInteraction.getTime()) / 86400000)
        : 999;

      // Get expected cadence
      const expectedCadence = EXPECTED_CADENCE_DAYS[person.name] || 7;

      // Calculate 4 factor scores
      const evidenceScore = calculateEvidenceScore(personEvidence);
      const oneNoteResult = await calculateOneNoteScore(person.name);
      const cadenceScore = calculateCadenceScore(daysSince, expectedCadence);
      const trustScore = calculateTrustScore(personEvidence);

      // Calculate weighted health score
      // Evidence: 40%, OneNote: 30%, Cadence: 20%, Trust: 10%
      const healthScore = Math.round(
        (evidenceScore * 0.4) +
        (oneNoteResult.score * 0.3) +
        (cadenceScore * 0.2) +
        (trustScore * 0.1)
      );

      // Determine traffic light
      const traffic: '🟢' | '🟡' | '🔴' =
        healthScore >= 70 ? '🟢' :
          healthScore >= 40 ? '🟡' : '🔴';

      // Determine cadence status
      const daysOverdue = daysSince - expectedCadence;
      const cadenceStatus: 'on-track' | 'due-soon' | 'overdue' =
        daysOverdue <= 0 ? 'on-track' :
          daysOverdue <= 7 ? 'due-soon' : 'overdue';

      // Evidence counts
      const evidenceCounts = {
        total: personEvidence.length,
        technical: personEvidence.filter(e => e.category === 'technical').length,
        coaching: personEvidence.filter(e => e.category === 'coaching').length,
        strategic: personEvidence.filter(e => e.category === 'strategic').length,
        trust: personEvidence.filter(e => e.category === 'trust').length,
        highPriority: personEvidence.filter(e => e.priority === 'high').length
      };

      // Generate recommendations
      const recommendations = generateRecommendations(
        person.name,
        healthScore,
        evidenceScore,
        oneNoteResult.score,
        cadenceScore,
        trustScore,
        cadenceStatus
      );

      // Analyze gaps
      const evidenceGaps = analyzeEvidenceGaps(personEvidence, person.category);

      // Build recent activity
      const recentActivity = await buildRecentActivity(person.name, personEvidence);

      return {
        person: person.name,
        role: person.role || person.category,
        daysSince,
        importance: person.category === 'leadership' ? 'critical' :
          person.category === 'peers' ? 'high' : 'medium',
        why: healthScore >= 70 ? 'Strong' : healthScore >= 40 ? 'Building' : 'Needs Attention',
        action: cadenceStatus === 'overdue'
          ? `Overdue by ${daysOverdue} days`
          : cadenceStatus === 'due-soon'
            ? 'Due for sync'
            : `On track (${expectedCadence}d)`,
        healthScore,
        traffic,
        cadenceExpected: expectedCadence,
        cadenceStatus,
        momentum: 'steady', // TODO: Calculate from historical data
        evidenceScore,
        oneNoteScore: oneNoteResult.score,
        cadenceScore,
        trustScore,
        evidenceCounts,
        oneNoteDetails: oneNoteResult.details,
        evidenceGaps,
        recentActivity,
        recommendations,
        quickLinks: {
          oneNoteCount: oneNoteResult.details.totalNotes,
          evidenceCount: evidenceCounts.total,
          actionsCount: 0, // TODO: Count from actions
          coachingCount: evidenceCounts.coaching
        }
      } as RelationshipAlert;
    })
  );

  // Sort by importance then health score
  return alerts.sort((a, b) => {
    const importanceOrder = { critical: 0, high: 1, medium: 2 };
    const impDiff = importanceOrder[a.importance] - importanceOrder[b.importance];
    if (impDiff !== 0) return impDiff;
    return a.healthScore - b.healthScore; // Lower health first
  });
}

// ============================================
// REST OF FILE (Unchanged from original)
// ============================================

function daysSince(dateString: string): number {
  const past = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - past.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function getTrafficLight(score: number): TrafficLight {
  if (score >= 75) {
    return { color: '🟢', score, label: 'Strong' };
  } else if (score >= 60) {
    return { color: '🟡', score, label: 'Good' };
  } else {
    return { color: '🔴', score, label: 'Needs Work' };
  }
}

// Calculate traffic light from evidence array (for TalentDevelopment)
export function calculateTrafficLight(evidence: Evidence[]): {
  emoji: string;
  status: 'strong' | 'building' | 'needs-work';
  label: string;
  count: number;
  score: number;
} {
  const count = evidence.length;
  const highPriorityCount = evidence.filter(e => e.priority === 'high').length;

  // Calculate score based on evidence
  let score = 50; // Baseline
  score += count * 3; // +3 per evidence item
  score += highPriorityCount * 5; // +5 per high priority item
  score = Math.min(100, score);

  // Determine status
  let emoji: string;
  let status: 'strong' | 'building' | 'needs-work';
  let label: string;

  if (score >= 75) {
    emoji = '🟢';
    status = 'strong';
    label = 'Strong';
  } else if (score >= 50) {
    emoji = '🟡';
    status = 'building';
    label = 'Building';
  } else {
    emoji = '🔴';
    status = 'needs-work';
    label = 'Needs Work';
  }

  // ✅ score is now returned so Sidebar progress bars can use it
  return { emoji, status, label, count, score };
}

// IMPORTANT: Make this function ASYNC
export async function analyzeCommandCenter(
  evidence: Evidence[],
  people: Person[],
  actions: ActionItem[]
): Promise<CommandCenterIntelligence> {

  // Calculate relationship alerts (NOW ASYNC!)
  const relationshipAlerts = await findRelationshipAlerts(evidence, people);

  // Calculate scores from evidence
  const techEvidence = evidence.filter(e => e.category === 'technical');
  const leadershipEvidence = evidence.filter(e => e.category === 'leadership' || e.category === 'coaching');
  const strategicEvidence = evidence.filter(e => e.category === 'strategic');
  const deliveryEvidence = evidence.filter(e => e.category === 'delivery');

  const technicalScore = Math.min(100, 50 + (techEvidence.length * 3) + (techEvidence.filter(e => e.priority === 'high').length * 5));
  const leadershipScore = Math.min(100, 50 + (leadershipEvidence.length * 3) + (leadershipEvidence.filter(e => e.priority === 'high').length * 5));
  const strategicScore = Math.min(100, 50 + (strategicEvidence.length * 3) + (strategicEvidence.filter(e => e.priority === 'high').length * 5));
  const deliveryScore = Math.min(100, 50 + (deliveryEvidence.length * 3) + (deliveryEvidence.filter(e => e.priority === 'high').length * 5));
  const overallScore = Math.round((technicalScore + leadershipScore + strategicScore + deliveryScore) / 4);

  // Weekly priorities
  const weeklyPriorities = {
    high: [] as WeeklyPriority[],
    medium: [] as WeeklyPriority[],
    low: [] as WeeklyPriority[]
  };

  // Opportunities
  const opportunities: Opportunity[] = [];

  return {
    weeklyPriorities,
    opportunities,
    relationshipAlerts,
    quickHealth: {
      overall: getTrafficLight(overallScore),
      technical: getTrafficLight(technicalScore),
      teamDev: getTrafficLight(leadershipScore),
      strategic: getTrafficLight(strategicScore),
      delivery: getTrafficLight(deliveryScore)
    },
    focusAreas: [],
    nextActions: []
  };
}

// Main function: Analyze for My Profile tab
export function analyzeProfile(
  evidence: Evidence[],
  people: Person[]
): ProfileIntelligence {
  const relationshipHealth = people
    .filter(p => ['leadership', 'peers', 'team'].includes(p.category))
    .map(person => {
      const personEvidence = evidence.filter(e =>
        e.subject === person.name || e.person === person.name
      );

      const trustEvidence = personEvidence.filter(e => e.category === 'trust');
      const recentEvidence = personEvidence.filter(e => daysSince(e.date) <= 30);

      return {
        person: person.name,
        category: person.category,
        level: recentEvidence.length >= 3 ? 'strong' :
          recentEvidence.length >= 1 ? 'good' : 'building' as 'strong' | 'good' | 'building' | 'concern',
        trustSignals: {
          positive: trustEvidence.map(e => e.title),
          concerns: []
        },
        trajectory: 'stable' as 'improving' | 'stable' | 'declining'
      };
    });

  const platformDepth = {
    areas: [
      { name: 'Git/GitLab', score: 65, evidenceCount: 3, focusLevel: 'developing' as const },
      { name: 'Go', score: 55, evidenceCount: 1, focusLevel: 'needs-focus' as const },
      { name: 'Ruby', score: 50, evidenceCount: 0, focusLevel: 'needs-focus' as const },
      { name: 'Observability', score: 85, evidenceCount: 8, focusLevel: 'strength' as const },
      { name: 'AWS', score: 90, evidenceCount: 12, focusLevel: 'strength' as const },
      { name: 'Incident Mgmt', score: 80, evidenceCount: 5, focusLevel: 'strength' as const }
    ]
  };

  const teamDevelopment = people
    .filter(p => p.category === 'team')
    .map(person => {
      const personEvidence = evidence.filter(e => e.subject === person.name);

      return {
        person: person.name,
        trajectory: personEvidence.length >= 5 ? 'accelerating' :
          personEvidence.length >= 2 ? 'on-track' : 'needs-attention' as 'accelerating' | 'on-track' | 'needs-attention',
        keyWins: personEvidence.filter(e => e.priority === 'high').map(e => e.title).slice(0, 3),
        focusAreas: []
      };
    });

  // Calculate effectiveness scores for MyProfileEnhanced
  const techEvidence = evidence.filter(e => e.category === 'technical');
  const leadershipEvidence = evidence.filter(e => e.category === 'leadership' || e.category === 'coaching');
  const strategicEvidence = evidence.filter(e => e.category === 'strategic');
  const deliveryEvidence = evidence.filter(e => e.category === 'delivery');

  const effectiveness = {
    overall: calculateTrafficLight(evidence),
    technical: calculateTrafficLight(techEvidence),
    teamDev: calculateTrafficLight(leadershipEvidence),
    strategic: calculateTrafficLight(strategicEvidence),
    delivery: calculateTrafficLight(deliveryEvidence)
  };

  // Evidence patterns for MyProfileEnhanced
  const evidencePatterns = {
    byCategory: [
      { category: 'technical', count: techEvidence.length, trend: 'up' as const },
      { category: 'leadership', count: leadershipEvidence.length, trend: 'up' as const },
      { category: 'strategic', count: strategicEvidence.length, trend: 'steady' as const },
      { category: 'delivery', count: deliveryEvidence.length, trend: 'up' as const }
    ]
  };

  // Top achievements for MyProfileEnhanced
  const topAchievements = evidence
    .filter(e => e.priority === 'high')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10)
    .map(e => ({
      title: e.title,
      description: e.description || e.title, // Add description
      date: e.date,
      category: e.category,
      impact: e.impact || 'High',
      promotionRelevance: e.promotionRelevance || 75 // Add promotionRelevance
    }));

  return {
    relationshipHealth,
    platformDepth,
    teamDevelopment,
    effectiveness,
    evidencePatterns,
    topAchievements
  };
}