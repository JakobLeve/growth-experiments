import { describe, expect, it } from "vitest";
import { computeLateInterest } from "../../src/lib/interest";

describe("computeLateInterest", () => {
  it("matches the Italian B2B reference example", () => {
    const r = computeLateInterest({ country: "IT", customerType: "business", amount: 2380, dueDate: "2026-08-29", today: "2026-10-10" });
    expect(r.daysOverdue).toBe(42);
    expect(r.interest).toBe(28.48);
    expect(r.flatFee).toBe(40);
    expect(r.total).toBe(2448.48);
    expect(r.fullyCovered).toBe(true);
    expect(r.coveredFrom).toBe("2026-08-30");
    expect(r.coveredTo).toBe("2026-10-10");
  });

  it("charges no flat fee to private customers", () => {
    const r = computeLateInterest({ country: "IT", customerType: "private", amount: 1000, dueDate: "2026-01-31", today: "2026-03-01" });
    expect(r.daysOverdue).toBe(29);
    expect(r.interest).toBe(1.27);
    expect(r.flatFee).toBe(0);
    expect(r.total).toBe(1001.27);
  });

  it("returns zero when not overdue", () => {
    const r = computeLateInterest({ country: "ES", customerType: "business", amount: 500, dueDate: "2026-11-30", today: "2026-11-20" });
    expect(r.daysOverdue).toBe(0);
    expect(r.interest).toBe(0);
    expect(r.flatFee).toBe(0);
    expect(r.total).toBe(500);
    expect(r.coveredFrom).toBeNull();
    expect(r.coveredTo).toBeNull();
  });

  it("splits interest across rate periods", () => {
    const rates = [
      { from: "2026-01-01", to: "2026-06-30", ratePercent: 10, source: "test" },
      { from: "2026-07-01", to: "2026-12-31", ratePercent: 20, source: "test" },
    ];
    const r = computeLateInterest({ country: "IT", customerType: "business", amount: 3650, dueDate: "2026-06-25", today: "2026-07-05", rates });
    expect(r.segments.map((s) => s.days)).toEqual([5, 5]);
    expect(r.interest).toBe(15);
  });

  it("flags days before the first known period", () => {
    const rates = [{ from: "2026-01-01", to: "2026-12-31", ratePercent: 10, source: "test" }];
    const r = computeLateInterest({ country: "IT", customerType: "private", amount: 1000, dueDate: "2025-12-20", today: "2026-01-10", rates });
    expect(r.daysOverdue).toBe(21);
    expect(r.segments[0].days).toBe(10);
    expect(r.fullyCovered).toBe(false);
    expect(r.coveredFrom).toBe("2026-01-01");
    expect(r.coveredTo).toBe("2026-01-10");
  });

  it("reports only the covered days when the table ends before today", () => {
    const rates = [{ from: "2026-01-01", to: "2026-12-31", ratePercent: 10, source: "test" }];
    const r = computeLateInterest({ country: "IT", customerType: "business", amount: 1000, dueDate: "2026-12-20", today: "2027-01-10", rates });
    expect(r.daysOverdue).toBe(21);
    expect(r.fullyCovered).toBe(false);
    expect(r.coveredFrom).toBe("2026-12-21");
    expect(r.coveredTo).toBe("2026-12-31");
  });

  it("has no covered period when no rate is known for any overdue day", () => {
    const rates = [{ from: "2026-01-01", to: "2026-12-31", ratePercent: 10, source: "test" }];
    const r = computeLateInterest({ country: "IT", customerType: "business", amount: 1000, dueDate: "2027-01-05", today: "2027-01-10", rates });
    expect(r.daysOverdue).toBe(5);
    expect(r.interest).toBe(0);
    expect(r.fullyCovered).toBe(false);
    expect(r.coveredFrom).toBeNull();
    expect(r.coveredTo).toBeNull();
  });
});
