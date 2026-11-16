/**
 * Horizon Voyages — SLA & Escalation Engine
 *
 * Computes business-hours-aware response and resolution deadlines
 * according to Bangladesh Standard Time (Asia/Dhaka GMT+6).
 */

export interface BusinessSchedule {
  [day: string]: { open: string; close: string } | null;
}

export const DEFAULT_DHAKA_HOURS: BusinessSchedule = {
  saturday: { open: '09:00', close: '21:00' },
  sunday: { open: '09:00', close: '21:00' },
  monday: { open: '09:00', close: '21:00' },
  tuesday: { open: '09:00', close: '21:00' },
  wednesday: { open: '09:00', close: '21:00' },
  thursday: { open: '09:00', close: '21:00' },
  friday: { open: '14:00', close: '21:00' },
};

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Calculates deadline by adding target business minutes to the start date,
 * respecting daily open/close windows in Asia/Dhaka time.
 */
export function calculateSlaDeadline(
  startDate: Date,
  targetMinutes: number,
  schedule: BusinessSchedule = DEFAULT_DHAKA_HOURS,
  timezone: string = 'Asia/Dhaka'
): Date {
  let remainingMinutes = targetMinutes;
  let current = new Date(startDate);

  // Safeguard loop limit: max 30 calendar days
  let safetyCounter = 0;
  const maxIterations = 30 * 24 * 60;

  while (remainingMinutes > 0 && safetyCounter < maxIterations) {
    safetyCounter++;

    // Convert current to local time components in target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });

    const parts = formatter.formatToParts(current);
    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value.toLowerCase() || 'sunday';
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const currentMinsFromMidnight = hour * 60 + minute;

    const daySchedule = schedule[weekdayStr];

    if (!daySchedule) {
      // Day is closed, advance 1 hour
      current = new Date(current.getTime() + 60 * 60 * 1000);
      continue;
    }

    const [openH, openM] = daySchedule.open.split(':').map(Number);
    const [closeH, closeM] = daySchedule.close.split(':').map(Number);
    const openMins = openH * 60 + openM;
    const closeMins = closeH * 60 + closeM;

    if (currentMinsFromMidnight < openMins) {
      // Before business opens today, jump to open
      const diffMins = openMins - currentMinsFromMidnight;
      current = new Date(current.getTime() + diffMins * 60 * 1000);
      continue;
    } else if (currentMinsFromMidnight >= closeMins) {
      // After business closes today, jump 1 hour to enter next day
      current = new Date(current.getTime() + 60 * 60 * 1000);
      continue;
    } else {
      // Inside business hours
      const availableMinutesToday = closeMins - currentMinsFromMidnight;
      if (remainingMinutes <= availableMinutesToday) {
        current = new Date(current.getTime() + remainingMinutes * 60 * 1000);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= availableMinutesToday;
        // Move to close of today
        current = new Date(current.getTime() + availableMinutesToday * 60 * 1000);
      }
    }
  }

  return current;
}

/**
 * Checks ticket SLA status: 'ON_TRACK', 'DUE_SOON', or 'BREACHED'
 */
export function evaluateSlaStatus(
  dueAt: Date | null | undefined,
  completedAt: Date | null | undefined
): {
  status: 'ON_TRACK' | 'DUE_SOON' | 'BREACHED';
  isBreached: boolean;
  minutesRemainingOrOverdue: number;
} {
  if (!dueAt) {
    return { status: 'ON_TRACK', isBreached: false, minutesRemainingOrOverdue: 9999 };
  }

  const referenceTime = completedAt ? new Date(completedAt).getTime() : Date.now();
  const diffMs = new Date(dueAt).getTime() - referenceTime;
  const diffMinutes = Math.round(diffMs / (60 * 1000));

  if (diffMinutes < 0) {
    return {
      status: 'BREACHED',
      isBreached: true,
      minutesRemainingOrOverdue: Math.abs(diffMinutes),
    };
  } else if (diffMinutes <= 30) {
    return {
      status: 'DUE_SOON',
      isBreached: false,
      minutesRemainingOrOverdue: diffMinutes,
    };
  } else {
    return {
      status: 'ON_TRACK',
      isBreached: false,
      minutesRemainingOrOverdue: diffMinutes,
    };
  }
}
