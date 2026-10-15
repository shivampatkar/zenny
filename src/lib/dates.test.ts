import { getGreeting, formatRelativeDate, getMonthBounds, getCurrentMonthLabel } from "./dates";

describe("dates utilities", () => {
  describe("getGreeting", () => {
    it("returns morning greeting for morning hours", () => {
      const date = new Date(2026, 9, 14, 9, 30);
      expect(getGreeting(date)).toBe("Good morning,");
    });

    it("returns afternoon greeting for afternoon hours", () => {
      const date = new Date(2026, 9, 14, 14, 0);
      expect(getGreeting(date)).toBe("Good afternoon,");
    });

    it("returns evening greeting for evening hours", () => {
      const date = new Date(2026, 9, 14, 19, 0);
      expect(getGreeting(date)).toBe("Good evening,");
    });

    it("returns night greeting for late hours", () => {
      const date = new Date(2026, 9, 14, 23, 0);
      expect(getGreeting(date)).toBe("Good night,");
    });
  });

  describe("formatRelativeDate", () => {
    it("returns Today for current day", () => {
      const today = new Date();
      expect(formatRelativeDate(today)).toBe("Today");
    });

    it("returns Yesterday for previous day", () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(formatRelativeDate(yesterday)).toBe("Yesterday");
    });
  });

  describe("getMonthBounds", () => {
    it("returns proper start and end dates of the month", () => {
      const date = new Date(2026, 9, 14); // October 2026 (month index 9)
      const bounds = getMonthBounds(date);
      expect(bounds.start.getDate()).toBe(1);
      expect(bounds.end.getDate()).toBe(31);
      expect(bounds.daysRemaining).toBe(17);
    });
  });

  describe("getCurrentMonthLabel", () => {
    it("returns full month and year", () => {
      const date = new Date(2026, 9, 14);
      expect(getCurrentMonthLabel(date)).toBe("October 2026");
    });
  });
});
