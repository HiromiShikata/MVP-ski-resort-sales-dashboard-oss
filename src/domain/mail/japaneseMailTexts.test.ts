import { describe, expect, it } from "vitest";
import { PRODUCT_NAME, buildAddressConfirmationMail, buildAlreadyRegisteredMail, buildPasswordResetMail, buildOperatorDailySummaryMail, buildOperatorErrorNoticeMail } from "./japaneseMailTexts";
import type { OperatorErrorEvent } from "../operator-error/operatorErrorEvent";
const event: OperatorErrorEvent = { id: "e1", occurredAt: "2026-01-02T03:04:05.000Z", kind: "webhook_failed", message: "webhook error", requestPath: "/api/hook", notifiedAt: null };
const eventWithoutPath = { ...event, requestPath: null };

describe("Japanese mail texts", () => {
  it.each([
    { name: "address confirmation", mail: buildAddressConfirmationMail({ to: "a@example.com", confirmationUrl: "https://app.example/verify-email?token=t" }), terms: ["https://app.example/verify-email?token=t", "24", PRODUCT_NAME] },
    { name: "already registered", mail: buildAlreadyRegisteredMail({ to: "a@example.com", loginUrl: "https://app.example/login" }), terms: ["https://app.example/login", PRODUCT_NAME] },
    { name: "password reset", mail: buildPasswordResetMail({ to: "a@example.com", resetUrl: "https://app.example/reset-password?token=t" }), terms: ["https://app.example/reset-password?token=t", "1", PRODUCT_NAME] },
  ])("builds $name mail with recipient, subject and required text", ({ mail, terms }) => { expect(mail.to).toBe("a@example.com"); expect(mail.subject).toContain(PRODUCT_NAME); for (const term of terms) expect(mail.text).toContain(term); });
  it("does not put a reset link in the already-registered notice", () => expect(buildAlreadyRegisteredMail({ to: "a@example.com", loginUrl: "https://app.example/login" }).text).not.toContain("reset-password"));
  it.each([{ name: "with request path", value: event }, { name: "without request path", value: eventWithoutPath }])("includes operator event fields $name", ({ value }) => { const mail = buildOperatorErrorNoticeMail({ to: "ops@example.com", event: value }); expect(mail.text).toContain(value.occurredAt); expect(mail.text).toContain(value.message); if (value.requestPath) expect(mail.text).toContain(value.requestPath); });
  it("lists every daily event and count", () => { const mail = buildOperatorDailySummaryMail({ to: "ops@example.com", date: "2026-01-02", events: [event, { ...event, id: "e2", kind: "price_mismatch", message: "price error" }] }); expect(mail.text).toContain("2026-01-02"); expect(mail.text).toContain(event.occurredAt); expect(mail.text).toContain("webhook error"); expect(mail.text).toContain("price error"); expect(mail.text).toContain("2"); expect(mail.subject).toContain(PRODUCT_NAME); });
});
