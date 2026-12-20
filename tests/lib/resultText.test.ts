import { describe, expect, it } from "vitest";
import { quoteResultText, reminderResultText, RESULT_TEXT_MAX } from "../../src/lib/resultText";
import { STRINGS } from "../../src/i18n/strings";

describe("reminderResultText", () => {
  it("joins subject, letter and the WhatsApp version with a localized label", () => {
    const text = reminderResultText({ subject: "Sollecito", letter: "Gentile cliente,\n\nTesto.", whatsapp: "Breve" }, "it");
    expect(text).toBe(`Sollecito\n\nGentile cliente,\n\nTesto.\n\n${STRINGS.it.reminder.whatsappVersion}:\nBreve`);
  });

  it("is capped at the length the unlock endpoint accepts", () => {
    const text = reminderResultText({ subject: "S", letter: "x".repeat(30_000), whatsapp: "W" }, "en");
    expect(text.length).toBe(RESULT_TEXT_MAX);
  });
});

describe("quoteResultText", () => {
  it("lists the score, then numbered findings grouped by severity, without a rewritten quote", () => {
    const text = quoteResultText(
      {
        isQuote: true,
        score: 64,
        findings: [{ checkId: "validity", severity: "medium", title: "No validity", explanation: "Add 30 days." }],
        mathIssues: [{ code: "total_mismatch", expected: 1220, actual: 1300 }],
      },
      "en",
      "IT",
    );
    const en = STRINGS.en.quote;
    expect(text.startsWith(`${en.score}: 64/100\n\n\n${en.sevHigh.toUpperCase()}\n\n1. ${en.math}\n`)).toBe(true);
    expect(text).toContain(`${en.sevMedium.toUpperCase()}\n\n2. No validity\nAdd 30 days.`);
    expect(text).not.toContain("rewritten");
  });

  it("says it is not a quote when the images show something else", () => {
    const text = quoteResultText({ isQuote: false, score: 0, findings: [], mathIssues: [] }, "es", "ES");
    expect(text).toBe(STRINGS.es.quote.notQuote);
  });
});
