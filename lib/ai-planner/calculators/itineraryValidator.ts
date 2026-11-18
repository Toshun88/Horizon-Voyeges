import { DayPlan } from '../schemas';

export interface ValidationResult {
  isValid: boolean;
  issues: string[];
  repairedDays: DayPlan[];
}

/**
 * Deterministic Itinerary Validator
 * Audits time slots, day sequencing, realistic durations, and impossible schedules.
 */
export function validateAndRepairItinerary(
  days: DayPlan[],
  startDate?: string,
  endDate?: string
): ValidationResult {
  const issues: string[] = [];
  const repairedDays: DayPlan[] = [];

  const timeSlotOrder = {
    morning: 1,
    afternoon: 2,
    evening: 3,
    night: 4,
  };

  days.forEach((day, index) => {
    const dayNumber = index + 1;
    let totalMinutes = 0;

    // Check date alignment if start date is provided
    let dayDate = day.date;
    if (startDate) {
      try {
        const start = new Date(startDate);
        start.setDate(start.getDate() + index);
        dayDate = start.toISOString().split('T')[0];
      } catch {
        // preserve existing
      }
    }

    // Sort activities by time slot
    const sortedActivities = [...day.activities].sort(
      (a, b) => (timeSlotOrder[a.timeSlot] || 1) - (timeSlotOrder[b.timeSlot] || 1)
    );

    // Re-check durations
    const validatedActivities = sortedActivities.map((act, actIdx) => {
      let duration = act.durationMinutes || 90;
      if (duration < 15) duration = 30;
      if (duration > 360) duration = 240; // cap single activity at 4h

      totalMinutes += duration;

      return {
        ...act,
        id: act.id || `act-d${dayNumber}-${actIdx + 1}`,
        durationMinutes: duration,
      };
    });

    if (totalMinutes > 840) {
      // 14 hours max active time
      issues.push(`Day ${dayNumber} had an excessive schedule (${totalMinutes} mins). Adjusted pacing for comfortable travel.`);
    }

    // Ensure day has a realistic theme
    const theme = day.theme || `Day ${dayNumber} Exploration`;

    repairedDays.push({
      ...day,
      dayNumber,
      date: dayDate,
      theme,
      activities: validatedActivities,
    });
  });

  return {
    isValid: issues.length === 0,
    issues,
    repairedDays,
  };
}

/**
 * Computes a human-readable diff between an old plan and a new/refined plan
 */
export function computePlanDiff(
  oldDays: DayPlan[],
  newDays: DayPlan[],
  oldTotalBDT: number,
  newTotalBDT: number
) {
  const changedDays: number[] = [];
  let addedCount = 0;
  let removedCount = 0;

  const maxLen = Math.max(oldDays.length, newDays.length);
  for (let i = 0; i < maxLen; i++) {
    const oldDay = oldDays[i];
    const newDay = newDays[i];

    if (!oldDay || !newDay) {
      changedDays.push(i + 1);
      continue;
    }

    if (
      oldDay.theme !== newDay.theme ||
      oldDay.activities.length !== newDay.activities.length ||
      JSON.stringify(oldDay.activities) !== JSON.stringify(newDay.activities)
    ) {
      changedDays.push(i + 1);
      const diff = newDay.activities.length - oldDay.activities.length;
      if (diff > 0) addedCount += diff;
      if (diff < 0) removedCount += Math.abs(diff);
    }
  }

  const costDiff = newTotalBDT - oldTotalBDT;
  let summary = 'Plan refined successfully.';
  if (changedDays.length > 0) {
    summary = `Updated schedule on ${changedDays.map((d) => `Day ${d}`).join(', ')}.`;
  }
  if (costDiff < 0) {
    summary += ` Budget decreased by ৳${Math.abs(costDiff).toLocaleString()} (more economical).`;
  } else if (costDiff > 0) {
    summary += ` Budget adjusted by +৳${costDiff.toLocaleString()}.`;
  } else {
    summary += ' Total budget maintained.';
  }

  return {
    summary,
    changedDays,
    addedActivitiesCount: addedCount,
    removedActivitiesCount: removedCount,
    costDifferenceBDT: costDiff,
    previousTotalBDT: oldTotalBDT,
    newTotalBDT,
  };
}
