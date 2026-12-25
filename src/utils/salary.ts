export interface SalarySchedule {
  hoursPerWeek: number;
  daysPerWeek: number;
}

export interface SalaryBreakdown {
  hourlyUsd: number;
  dailyUsd: number;
  weeklyUsd: number;
  monthlyUsd: number;
  annualUsd: number;
  hoursPerDay: number;
  dailyInr: number;
  weeklyInr: number;
  monthlyInr: number;
  annualInr: number;
}

export const WEEKS_PER_MONTH = 52 / 12; // 4.3333... standard annual-average monthly weeks
export const WEEKS_PER_YEAR = 52;

function roundOneDecimal(n: number): number {
  return Math.round(n * 10) / 10;
}

export function updateFromWeeklyHours(
  prev: SalarySchedule,
  nextWeeklyHours: number
): SalarySchedule {
  const clampedHours = Math.max(0, Math.min(168, roundOneDecimal(nextWeeklyHours)));
  return {
    hoursPerWeek: clampedHours,
    daysPerWeek: prev.daysPerWeek,
  };
}

export function updateFromDailyHours(
  prev: SalarySchedule,
  nextDailyHours: number
): SalarySchedule {
  const clampedDaily = Math.max(0, Math.min(24, roundOneDecimal(nextDailyHours)));
  const nextWeekly = Math.min(168, roundOneDecimal(clampedDaily * prev.daysPerWeek));
  return {
    hoursPerWeek: nextWeekly,
    daysPerWeek: prev.daysPerWeek,
  };
}

export function updateFromDaysPerWeek(
  prev: SalarySchedule,
  nextDays: number
): SalarySchedule {
  const clampedDays = Math.max(1, Math.min(7, Math.round(nextDays)));
  const currentDaily = prev.daysPerWeek > 0 ? prev.hoursPerWeek / prev.daysPerWeek : 8;
  const nextWeekly = Math.max(1, Math.min(168, roundOneDecimal(currentDaily * clampedDays)));
  return {
    hoursPerWeek: nextWeekly,
    daysPerWeek: clampedDays,
  };
}

export function calculateSalaryBreakdown(
  hourlyUsd: number,
  hoursPerWeek: number,
  daysPerWeek: number,
  usdToInrRate: number
): SalaryBreakdown {
  const safeHourly = Number.isFinite(hourlyUsd) ? hourlyUsd : 0;
  const safeHours = Math.max(0, Math.min(168, hoursPerWeek));
  const safeDays = Math.max(1, Math.min(7, daysPerWeek));

  const weeklyUsd = safeHourly * safeHours;
  const dailyUsd = weeklyUsd / safeDays;
  const monthlyUsd = weeklyUsd * WEEKS_PER_MONTH;
  const annualUsd = weeklyUsd * WEEKS_PER_YEAR;

  return {
    hourlyUsd: safeHourly,
    dailyUsd,
    weeklyUsd,
    monthlyUsd,
    annualUsd,
    hoursPerDay: safeHours / safeDays,
    dailyInr: dailyUsd * usdToInrRate,
    weeklyInr: weeklyUsd * usdToInrRate,
    monthlyInr: monthlyUsd * usdToInrRate,
    annualInr: annualUsd * usdToInrRate,
  };
}

export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)}Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(abs >= 1_000_000 ? 1 : 2)}L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}
