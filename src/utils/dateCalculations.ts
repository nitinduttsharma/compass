// src/utils/dateCalculations.ts
// Dynamic tenure, milestone, and review date calculations

export const START_DATE = new Date('2025-08-11'); // Bhagwaan's GitLab start date
export const FIRST_REVIEW_DATE = new Date('2026-02-11'); // ~6 months from start

export const getTenureDays = (): number => {
  const today = new Date();
  const diffMs = today.getTime() - START_DATE.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
};

export const getMilestoneStatus = (): { days: number; achieved: boolean; daysAway: number } => {
  const tenureDays = getTenureDays();
  const MILESTONE_90_DAYS = 90;
  
  return {
    days: MILESTONE_90_DAYS,
    achieved: tenureDays >= MILESTONE_90_DAYS,
    daysAway: Math.max(0, MILESTONE_90_DAYS - tenureDays)
  };
};

export const getReviewCountdown = (): number => {
  const today = new Date();
  const diffMs = FIRST_REVIEW_DATE.getTime() - today.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
};

export const formatTenure = (): string => {
  const days = getTenureDays();
  return `${days}`;
};

export const formatMilestone = (): { display: string; achieved: boolean } => {
  const status = getMilestoneStatus();
  return {
    display: status.achieved ? '90 Days' : `${status.daysAway} days`,
    achieved: status.achieved
  };
};

export const formatReview = (): string => {
  const days = getReviewCountdown();
  return `${days}`;
};
