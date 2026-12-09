export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

/**
 * Returns 0 = Monday ... 6 = Sunday for local date.
 */
export function getTodayWeekdayIndex(): number {
  return (new Date().getDay() + 6) % 7;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDate(dt);
}

export function getCurrentWeekBounds(): { start: string; end: string } {
  const today = getTodayDateString();
  const weekdayIdx = getTodayWeekdayIndex();
  const start = addDaysToDateString(today, -weekdayIdx);
  const end = addDaysToDateString(start, 6);
  return { start, end };
}

export function formatReadableDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDayLabel(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString(undefined, { weekday: "short" });
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} s`;
  }
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (rem === 0) {
    return `${mins} min`;
  }
  return `${mins} min ${rem} s`;
}
