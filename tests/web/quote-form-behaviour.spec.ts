// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/actions/send-inquiry", () => ({
  sendInquiryEmail: vi.fn(),
}));

// The real TurnstileField loads Cloudflare's widget script; the form's
// behaviour under test only needs the token field it leaves in the form.
vi.mock("@/components/TurnstileField", async () => {
  const { createElement: ce } = await import("react");
  return {
    TurnstileField: () =>
      ce("input", {
        type: "hidden",
        name: "cf-turnstile-response",
        value: "test-token",
        readOnly: true,
      }),
  };
});

vi.mock("next/link", async () => {
  const { createElement: ce } = await import("react");
  return {
    default: ({ href, children, ...rest }: { href: string; children?: ReactNode }) =>
      ce("a", { href, ...rest }, children),
  };
});

import { sendInquiryEmail } from "@/app/actions/send-inquiry";
import { QuoteRequestForm } from "@/components/QuoteRequestForm";
import {
  QUOTE_FORM_DRAFT_STORAGE_KEY,
  serializeQuoteFormDraft,
  type QuoteFormValues,
} from "@/lib/quote-form-draft";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockSend = vi.mocked(sendInquiryEmail);

const filled: QuoteFormValues = {
  requirementType: "Hardware procurement",
  budgetRange: "PHP 50,000 - PHP 250,000",
  timeline: "Within 2-4 weeks",
  message: "Ten laptops for the office.",
  name: "Maria Santos",
  company: "Santos Trading",
  email: "maria@example.com",
  phone: "+63 900 000 0000",
  industry: "Retail",
};

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(createElement(QuoteRequestForm, { turnstileSiteKey: "test-site-key" }));
  });
}

function unmount() {
  if (root) {
    const current = root;
    act(() => {
      current.unmount();
    });
  }
  root = null;
  container?.remove();
  container = null;
}

/** Let the deferred restore timer and the mocked action promise settle. */
async function settle(ms = 60) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function field(name: string): FieldElement {
  const el = container?.querySelector(`[name="${name}"]`);
  if (!el) throw new Error(`field "${name}" is not rendered`);
  return el as FieldElement;
}

function setFieldValue(name: string, value: string) {
  const el = field(name);
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  if (!setter) throw new Error(`no value setter for field "${name}"`);
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  });
}

function clickButton(text: string) {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!button) throw new Error(`button "${text}" is not rendered`);
  act(() => {
    (button as HTMLButtonElement).click();
  });
}

function submitForm() {
  const form = container?.querySelector("form");
  if (!form) throw new Error("form is not rendered");
  act(() => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

function fillStep1() {
  setFieldValue("requirementType", filled.requirementType);
  setFieldValue("budgetRange", filled.budgetRange);
  setFieldValue("timeline", filled.timeline);
  setFieldValue("message", filled.message);
}

function fillStep2() {
  setFieldValue("name", filled.name);
  setFieldValue("company", filled.company);
  setFieldValue("email", filled.email);
  setFieldValue("phone", filled.phone);
  setFieldValue("industry", filled.industry);
}

beforeEach(() => {
  window.sessionStorage.clear();
  mockSend.mockReset();
});

afterEach(() => {
  unmount();
});

describe("QuoteRequestForm behaviour (F-D11-03)", () => {
  it("restores the draft on reload — and the mount sequence itself never wipes it", async () => {
    const stored = serializeQuoteFormDraft(filled, 2);
    window.sessionStorage.setItem(QUOTE_FORM_DRAFT_STORAGE_KEY, stored);

    mount();
    // Unmount BEFORE the deferred restore applies. On the pre-R2 code
    // the persist effect had already run against the empty initial
    // values by this point and removed the key, so the draft was gone
    // before it was ever applied — this assertion is what catches it.
    unmount();
    expect(window.sessionStorage.getItem(QUOTE_FORM_DRAFT_STORAGE_KEY)).toBe(stored);

    // The reload: a fresh mount restores the fields and the wizard step.
    mount();
    await settle();
    expect((field("name") as HTMLInputElement).value).toBe(filled.name);
    expect((field("email") as HTMLInputElement).value).toBe(filled.email);
    clickButton("Back to requirement");
    expect((field("message") as HTMLTextAreaElement).value).toBe(filled.message);
    expect((field("requirementType") as HTMLSelectElement).value).toBe(filled.requirementType);
    // The restore does not consume the draft.
    expect(window.sessionStorage.getItem(QUOTE_FORM_DRAFT_STORAGE_KEY)).toContain(filled.name);
  });

  it("returns from a failed submit with every entered field intact", async () => {
    mockSend.mockResolvedValue({ success: false, error: "Unable to send. Please try again later." });
    mount();
    await settle();
    fillStep1();
    clickButton("Continue to buyer details");
    fillStep2();
    submitForm();
    await settle();
    expect(container?.textContent).toContain("Unable to send");

    clickButton("Try again");
    expect((field("name") as HTMLInputElement).value).toBe(filled.name);
    expect((field("company") as HTMLInputElement).value).toBe(filled.company);
    clickButton("Back to requirement");
    expect((field("message") as HTMLTextAreaElement).value).toBe(filled.message);
    expect((field("timeline") as HTMLSelectElement).value).toBe(filled.timeline);
  });

  it("keeps the original fill start on a retry after a failed submit", async () => {
    mockSend
      .mockResolvedValueOnce({ success: false, error: "Unable to send. Please try again later." })
      .mockResolvedValue({ success: true, referenceNumber: "HAC-TEST-1" });
    mount();
    await settle();
    fillStep1();
    clickButton("Continue to buyer details");
    fillStep2();
    submitForm();
    await settle();
    expect(mockSend).toHaveBeenCalledTimes(1);
    const firstStartedAt = (mockSend.mock.calls[0][0] as { formStartedAt?: unknown }).formStartedAt;
    expect(typeof firstStartedAt).toBe("string");
    expect(firstStartedAt).not.toBe("");

    clickButton("Try again");
    submitForm();
    await settle();
    expect(mockSend).toHaveBeenCalledTimes(2);
    const secondStartedAt = (mockSend.mock.calls[1][0] as { formStartedAt?: unknown }).formStartedAt;
    // The retry is the same fill: it carries the first attempt's start
    // time rather than a fresh one, so the server's 3-second
    // minimum-fill-time check measures from when the visitor actually
    // started — a quick retry is not rejected as a bot submit. (The
    // gate itself, including the fresh-form rejection, is pinned in
    // quote-form-draft.spec.ts.)
    expect(secondStartedAt).toBe(firstStartedAt);
    expect(container?.textContent).toContain("Quotation request sent");
  });

  it("clears the stored draft after a successful submit", async () => {
    mockSend.mockResolvedValue({ success: true, referenceNumber: "HAC-TEST-2" });
    mount();
    await settle();
    fillStep1();
    expect(window.sessionStorage.getItem(QUOTE_FORM_DRAFT_STORAGE_KEY)).toContain(filled.message);
    clickButton("Continue to buyer details");
    fillStep2();
    submitForm();
    await settle();
    expect(container?.textContent).toContain("Quotation request sent");
    expect(window.sessionStorage.getItem(QUOTE_FORM_DRAFT_STORAGE_KEY)).toBeNull();
  });
});
