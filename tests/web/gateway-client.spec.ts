import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
}));

vi.mock("@/lib/email/inquiry-confirmation", () => ({
  sendInquiryConfirmationEmail: vi.fn(async () => true),
}));

vi.mock("@/lib/email/staff-notification", () => ({
  sendStaffNotificationEmail: vi.fn(async () => true),
}));

import { sendInquiryEmail } from "@/app/actions/send-inquiry";
import { buildQuotePayload } from "@/lib/guided-chat/payloads";
import {
  deriveSubmissionIdempotencyKey,
  fetchLeadTracking,
  getGatewayApiKey,
  getGatewayAuthHeaders,
  getGatewayBaseUrl,
} from "@/lib/gateway/gateway-client";

const GATEWAY_BASE = "https://erp.test/api/v1";
// One fill, one start stamp: retries of a submission keep it, a new
// fill restamps it. Pinned once so the fixture's calls share a fill.
const FORM_STARTED_AT = String(Date.now() - 10_000);

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function quickRfqFormData(overrides: Record<string, unknown> = {}) {
  return {
    type: "Quick RFQ",
    website: "",
    formStartedAt: FORM_STARTED_AT,
    turnstileToken: "token-one",
    requirementType: "Products",
    budgetRange: "PHP 25,000 – 50,000",
    timeline: "Within this month",
    message: "Please quote a replacement projector lamp for our training room.",
    name: "Jose Reyes",
    company: "Reyes Learning Center Inc.",
    email: "admin@reyeslearning.example.ph",
    phone: "+63 2 8555 0100",
    industry: "Education",
    submittedAt: "2026-12-07T00:41:12.000Z",
    sourceUrl: "https://haciensolutions.com/rfq",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    ...overrides,
  };
}

describe("gateway client configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads the API key from the server env, trimmed, and treats blank as unset", () => {
    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "  test-key  ");
    expect(getGatewayApiKey()).toBe("test-key");
    expect(getGatewayAuthHeaders()).toEqual({ authorization: "Bearer test-key" });

    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "   ");
    expect(getGatewayApiKey()).toBeNull();
    expect(getGatewayAuthHeaders()).toBeNull();
  });

  it("normalizes the gateway base URL to the /api/v1 root", () => {
    vi.stubEnv("HACIEN_GATEWAY_API_URL", "https://erp.test/");
    expect(getGatewayBaseUrl()).toBe(GATEWAY_BASE);

    vi.stubEnv("HACIEN_GATEWAY_API_URL", "https://erp.test/api/v1");
    expect(getGatewayBaseUrl()).toBe(GATEWAY_BASE);
  });
});

describe("deriveSubmissionIdempotencyKey", () => {
  it("produces a key inside the intake's accepted format", () => {
    const key = deriveSubmissionIdempotencyKey("RFQ", { name: "Maria Santos" });
    expect(key).toMatch(/^web-[0-9a-f]{64}$/);
    // Intake guard: 8–191 chars of letters / numbers / . _ : -
    expect(key.length).toBeGreaterThanOrEqual(8);
    expect(key.length).toBeLessThanOrEqual(191);
    expect(key).toMatch(/^[A-Za-z0-9._:-]+$/);
  });

  it("is stable across object key order and rebuilt volatile fields", () => {
    const first = deriveSubmissionIdempotencyKey("RFQ", {
      name: "Maria Santos",
      email: "purchasing@sampaguita.example.ph",
      requirementBlocks: [{ category: "Hardware", details: "10 units of item X" }],
      submittedAt: "2026-12-07T00:41:12.000Z",
      turnstileToken: "token-one",
    });
    const rebuilt = deriveSubmissionIdempotencyKey("RFQ", {
      turnstileToken: "token-two",
      submittedAt: "2026-12-07T00:42:59.000Z",
      requirementBlocks: [{ details: "10 units of item X", category: "Hardware" }],
      email: "purchasing@sampaguita.example.ph",
      name: "Maria Santos",
    });
    expect(rebuilt).toBe(first);
  });

  it("changes when the submission content or type changes", () => {
    const base = deriveSubmissionIdempotencyKey("RFQ", { name: "Maria Santos" });
    expect(deriveSubmissionIdempotencyKey("RFQ", { name: "Jose Reyes" })).not.toBe(base);
    expect(deriveSubmissionIdempotencyKey("CONTACT", { name: "Maria Santos" })).not.toBe(base);
  });

  it("is bound to the fill: same content from a new fill derives a new key", () => {
    const payload = { name: "Maria Santos", email: "purchasing@sampaguita.example.ph" };
    const firstFill = deriveSubmissionIdempotencyKey("RFQ", payload, "1765000000000");
    const retrySameFill = deriveSubmissionIdempotencyKey("RFQ", payload, "1765000000000");
    const newFill = deriveSubmissionIdempotencyKey("RFQ", payload, "1765090000000");
    expect(retrySameFill).toBe(firstFill);
    expect(newFill).not.toBe(firstFill);
  });
});

describe("sendInquiryEmail gateway wiring", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(
      jsonResponse(
        { referenceNumber: "LEAD-2026-000001", tracking: { status: "RECEIVED" }, duplicate: false },
        201,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("HACIEN_GATEWAY_API_URL", "https://erp.test");
    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "test-key");
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("posts the submission with the Bearer key and an Idempotency-Key", async () => {
    const result = await sendInquiryEmail(quickRfqFormData());

    expect(result.success).toBe(true);
    expect(result.referenceNumber).toBe("LEAD-2026-000001");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${GATEWAY_BASE}/gateway/submissions`);
    const headers = init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    expect(headers["idempotency-key"]).toMatch(/^web-[0-9a-f]{64}$/);
    // The key itself never rides inside the payload.
    const body = JSON.parse(String(init.body)) as { payload: Record<string, unknown> };
    expect(body.payload.idempotencyKey).toBeUndefined();
    expect(body.payload.turnstileToken).toBeUndefined();
  });

  it("posts a Describe-requirements payload with the typed text in both message and notes", async () => {
    // LEAD-2026-000023 regression: the guided-chat quote payload is built
    // by the real builder (free text, empty cart) and must reach the
    // gateway with the customer's text under `message` - the key the ERP
    // intake reads - as well as `notes`.
    const payload = buildQuotePayload(
      {
        need: "Please quote 25 laptops for our new office in Makati.",
        name: "Maria Santos",
        company: "Acme Corp",
        email: "describe@acme.example.ph",
        phone: "09171234567",
        location: "Makati",
        targetDate: "2026-12-30",
      },
      [],
      { website: "", formStartedAt: FORM_STARTED_AT, turnstileToken: "token-one" },
    );

    const result = await sendInquiryEmail(payload);

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      payload: Record<string, unknown>;
    };
    expect(body.payload.intakePath).toBe("Describe requirements");
    expect(body.payload.message).toBe(
      "Please quote 25 laptops for our new office in Makati.",
    );
    expect(body.payload.notes).toBe(
      "Please quote 25 laptops for our new office in Makati.",
    );
  });

  it("reuses the same Idempotency-Key when the same submission is retried", async () => {
    // A retry rebuilds the payload: fresh submittedAt, fresh Turnstile
    // token, identical visitor content. The key must not change.
    await sendInquiryEmail(quickRfqFormData({ email: "retry@reyeslearning.example.ph" }));
    await sendInquiryEmail(
      quickRfqFormData({
        email: "retry@reyeslearning.example.ph",
        submittedAt: "2026-12-07T00:43:10.000Z",
        turnstileToken: "token-two",
      }),
    );

    const keys = fetchMock.mock.calls.map(
      (call) =>
        ((call[1] as RequestInit).headers as Record<string, string>)["idempotency-key"],
    );
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it("derives a different key for a different submission", async () => {
    await sendInquiryEmail(quickRfqFormData({ email: "one@reyeslearning.example.ph" }));
    await sendInquiryEmail(
      quickRfqFormData({
        email: "two@reyeslearning.example.ph",
        message: "Please quote ten office chairs instead.",
      }),
    );

    const keys = fetchMock.mock.calls.map(
      (call) =>
        ((call[1] as RequestInit).headers as Record<string, string>)["idempotency-key"],
    );
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("fails closed without sending when the API key is not configured", async () => {
    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "");

    const result = await sendInquiryEmail(
      quickRfqFormData({ email: "nokey@reyeslearning.example.ph" }),
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unable to send RFQ. Please try again later.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("fetchLeadTracking", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("HACIEN_GATEWAY_API_URL", "https://erp.test");
    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("carries the Bearer key on both reads and returns the compat shapes", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("/tracking")
        ? jsonResponse({ referenceNumber: "LEAD-2026-000001", status: "IN_REVIEW", receivedAt: "2026-12-07T00:41:12.000Z" })
        : jsonResponse({ events: [{ occurredAt: "2026-12-07T00:41:12.000Z" }] }),
    );

    const result = await fetchLeadTracking("LEAD-2026-000001");

    expect(result?.gateway.status).toBe("IN_REVIEW");
    expect(result?.gateway.receivedAt).toBe("2026-12-07T00:41:12.000Z");
    expect(result?.timeline.events).toHaveLength(1);

    const urls = fetchMock.mock.calls.map((call) => call[0] as string);
    expect(urls).toContain(`${GATEWAY_BASE}/gateway/submissions/LEAD-2026-000001/tracking`);
    expect(urls).toContain(`${GATEWAY_BASE}/timeline/public/references/LEAD-2026-000001`);
    for (const call of fetchMock.mock.calls) {
      const init = call[1] as RequestInit;
      expect((init.headers as Record<string, string>).authorization).toBe("Bearer test-key");
    }
  });

  it("fails closed without calling out when the API key is not configured", async () => {
    vi.stubEnv("HACIEN_GATEWAY_API_KEY", "");

    const result = await fetchLeadTracking("LEAD-2026-000001");

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns null when the tracking read is not ok", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: false, error: { code: "not_found" } }, 404));

    const result = await fetchLeadTracking("LEAD-2026-999999");

    expect(result).toBeNull();
  });
});
