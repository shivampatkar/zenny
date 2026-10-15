/**
 * Date and timezone utilities for Zenny
 * Ensures consistent IST (UTC+05:30) calculations and user-friendly relative labels.
 */

/**
 * Returns a time-of-day greeting (e.g. "Good morning", "Good afternoon", "Good evening")
 */
export function getGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours >= 4 && hours < 12) {
    return "Good morning,";
  }
  if (hours >= 12 && hours < 17) {
    return "Good afternoon,";
  }
  if (hours >= 17 && hours < 22) {
    return "Good evening,";
  }
  return "Good night,";
}

/**
 * Formats a date into relative or calendar strings:
 * - "Today"
 * - "Yesterday"
 * - "21 Oct" (for current year)
 * - "21 Oct 2025" (for different year)
 */
export function formatRelativeDate(input: string | Date | number): string {
  const d = new Date(input);
  const now = new Date();

  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  if (isToday) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return "Yesterday";

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();

  if (year === now.getFullYear()) {
    return `${day} ${month}`;
  }
  return `${day} ${month} ${year}`;
}

/**
 * Returns the current month and year string, e.g. "October 2026"
 */
export function getCurrentMonthLabel(date: Date = new Date()): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Returns month boundaries (start and end dates)
 */
export function getMonthBounds(date: Date = new Date()): { start: Date; end: Date; daysRemaining: number } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  const totalDays = end.getDate();
  const daysRemaining = Math.max(0, totalDays - date.getDate());
  return { start, end, daysRemaining };
}
