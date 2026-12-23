// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// These specs pin the cart as it behaves with the second shelf switched
// on: the shelf is built but OFF in production (Stage 1, P-4d), and its
// OFF-state cart is pinned in store-licences-shelf.spec.ts.
vi.mock("@/lib/store/flags", () => ({
  isAnnualLicencesShelfEnabled: () => true,
  SOFTWARE_LICENCES_SHELF_NAME: "1-year annual software licences (one-time payment, manual renewal)",
}));

vi.mock("@/app/actions/send-inquiry", () => ({
  sendInquiryEmail: vi.fn(),
}));

// The real TurnstileField loads Cloudflare's widget script; the cart's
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
import type { Product, StoreProduct } from "@/data/products";
import { AddToEnquiryButton } from "@/components/AddToEnquiryButton";
import { EnquiryCart } from "@/components/EnquiryCart";
import { EnquiryListProvider } from "@/components/EnquiryListProvider";
import { ENQUIRY_LISTS_STORAGE_KEY } from "@/lib/store/enquiry-list";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockSend = vi.mocked(sendInquiryEmail);

const firmProduct = {
  slug: "fixture-laptop",
  name: "Fixture Firm Laptop",
  brand: "Fixture Brand",
  category: "laptops",
  summary: "A firm-priced laptop.",
  description: "A firm-priced laptop.",
  highlights: [],
  specs: [],
  availability: "orderable",
  shelf: "products",
  priceState: "firm",
  priceCents: 123450,
  sku: "TST-SKU-001",
} as unknown as StoreProduct;

const quoteOnlyProduct = {
  ...firmProduct,
  slug: "fixture-quote-only",
  name: "Fixture Quote-Only Item",
  sku: "TST-SKU-002",
  priceCents: 250000,
  availability: "quote-only",
} as unknown as StoreProduct;

const fixedPlan = {
  slug: "fixture-plan",
  name: "Fixture Office Plan",
  brand: "Fixture Brand",
  category: "software",
  summary: "A fixed-price plan.",
  description: "A fixed-price plan.",
  highlights: [],
  specs: [],
  availability: "orderable",
  shelf: "subscriptions",
  priceState: "firm",
  priceCents: 125000,
  publisher: "Fixture Publisher",
  termOptions: ["Monthly", "Annual"],
  seats: { min: 5, max: 50, step: 5 },
  billingShape: "fixed",
} as unknown as StoreProduct;

const FIXTURE_CATALOGUE = [firmProduct, quoteOnlyProduct, fixedPlan] as unknown as Product[];

const RFQ_PACKAGE_KEY = "hacien_rfq_package_v1";
const RFQ_SENTINEL = JSON.stringify({ blocks: [{ id: "sentinel" }] });

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mountCart() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(
      createElement(
        EnquiryListProvider,
        { catalogue: FIXTURE_CATALOGUE },
        createElement(EnquiryCart, { turnstileSiteKey: "test-site-key", licencesShelfEnabled: true }),
      ),
    );
  });
}

function mountButton(product: StoreProduct, props: { term?: string; seats?: number } = {}) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(
      createElement(
        EnquiryListProvider,
        { catalogue: FIXTURE_CATALOGUE },
        createElement(AddToEnquiryButton, { product, ...props }),
      ),
    );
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

async function settle(ms = 60) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function seedLists(lists: unknown) {
  window.localStorage.setItem(ENQUIRY_LISTS_STORAGE_KEY, JSON.stringify(lists));
}

function storedLists(): { products: unknown[]; subscriptions: unknown[] } {
  return JSON.parse(window.localStorage.getItem(ENQUIRY_LISTS_STORAGE_KEY) ?? "{}");
}

function text(): string {
  return container?.textContent ?? "";
}

function clickButton(matching: string) {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find((candidate) =>
    candidate.textContent?.includes(matching),
  );
  if (!button) throw new Error(`button containing "${matching}" is not rendered`);
  act(() => {
    (button as HTMLButtonElement).click();
  });
}

function clickAriaLabel(label: string) {
  const button = container?.querySelector(`button[aria-label="${label}"]`);
  if (!button) throw new Error(`button with aria-label "${label}" is not rendered`);
  act(() => {
    (button as HTMLButtonElement).click();
  });
}

function tabs(): HTMLButtonElement[] {
  return Array.from(container?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
}

function pressKey(element: HTMLElement, key: string) {
  act(() => {
    element.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  });
}

function setFieldById(id: string, value: string) {
  const el = container?.querySelector(`#${id}`) as HTMLInputElement | null;
  if (!el) throw new Error(`field #${id} is not rendered`);
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  if (!setter) throw new Error(`no value setter for #${id}`);
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function submitForm() {
  const form = container?.querySelector("form");
  if (!form) throw new Error("form is not rendered");
  act(() => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

beforeEach(() => {
  window.localStorage.clear();
  mockSend.mockReset();
});

afterEach(() => {
  unmount();
});

describe("EnquiryCart (Slice 3)", () => {
  it("renders stored lines with their per-shelf fields, and the cross-shelf note", async () => {
    seedLists({
      products: [{ slug: "fixture-laptop", quantity: 3 }],
      subscriptions: [{ slug: "fixture-plan", term: "Annual", seats: 10 }],
    });
    mountCart();
    await settle();

    expect(text()).toContain("Fixture Firm Laptop");
    expect(text()).toContain("SKU: TST-SKU-001");
    expect(text()).toContain("₱1,234.50");
    expect(text()).toContain("You also have an enquiry list for software licences with 1 item");

    clickButton("Software licences (1)");
    expect(text()).toContain("Fixture Office Plan");
    expect(text()).toContain("Term: Annual");
    expect(text()).toContain("Seats: 10");
    expect(text()).toContain("₱1,250.00");
  });

  it("edits quantity with the stepper, clamped at 1, and persists", async () => {
    seedLists({ products: [{ slug: "fixture-laptop", quantity: 1 }], subscriptions: [] });
    mountCart();
    await settle();

    const decrease = container?.querySelector(
      'button[aria-label="Reduce quantity for Fixture Firm Laptop"]',
    ) as HTMLButtonElement | null;
    expect(decrease?.disabled).toBe(true);

    clickAriaLabel("Increase quantity for Fixture Firm Laptop");
    expect(storedLists().products).toEqual([{ slug: "fixture-laptop", quantity: 2 }]);
    expect(text()).toContain("2");
  });

  it("removes a line and shows the empty state", async () => {
    seedLists({ products: [{ slug: "fixture-laptop", quantity: 1 }], subscriptions: [] });
    mountCart();
    await settle();

    clickButton("Remove");
    expect(text()).toContain("Your enquiry list is empty");
    expect(storedLists().products).toEqual([]);
  });

  it("a stale line is marked for quotation and no submit form renders", async () => {
    seedLists({ products: [{ slug: "fixture-quote-only", quantity: 1 }], subscriptions: [] });
    mountCart();
    await settle();

    expect(text()).toContain("can no longer be sent as an enquiry-list item");
    expect(text()).toContain("None of the items in this list can be sent right now");
    expect(container?.querySelector("form")).toBeNull();
    const quoteLink = Array.from(container?.querySelectorAll("a") ?? []).find(
      (anchor) => anchor.textContent?.includes("Request a quotation"),
    );
    expect(quoteLink?.getAttribute("href")).toBe("/quote");
  });

  it("submit success: reference shown, submitted lines cleared, stale + other shelf kept", async () => {
    seedLists({
      products: [
        { slug: "fixture-laptop", quantity: 2 },
        { slug: "fixture-quote-only", quantity: 1 },
      ],
      subscriptions: [{ slug: "fixture-plan", term: "Annual", seats: 10 }],
    });
    window.localStorage.setItem(RFQ_PACKAGE_KEY, RFQ_SENTINEL);
    mockSend.mockResolvedValue({ success: true, referenceNumber: "LEAD-2026-000123" });
    mountCart();
    await settle();

    setFieldById("enquiry-name", "Maria Santos");
    setFieldById("enquiry-email", "maria@example.com");
    submitForm();
    await settle();

    expect(mockSend).toHaveBeenCalledTimes(1);
    const payload = mockSend.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.type).toBe("Universal RFQ Gateway Submission");
    expect(payload.requirementCount).toBe(1);
    expect(String(payload.requirements)).toContain("Fixture Firm Laptop");
    expect(String(payload.requirements)).toContain("Quantity: 2");
    expect(String(payload.requirements)).not.toContain("Fixture Quote-Only Item");
    expect(String(payload.turnstileToken)).toBe("test-token");
    expect(Number(payload.formStartedAt)).toBeGreaterThan(0);

    expect(text()).toContain("Enquiry sent");
    expect(text()).toContain("LEAD-2026-000123");
    expect(text()).toContain("1 item was not included");
    const trackLink = Array.from(container?.querySelectorAll("a") ?? []).find(
      (anchor) => anchor.textContent?.includes("Track request"),
    );
    expect(trackLink?.getAttribute("href")).toBe("/track/LEAD-2026-000123");

    // Only the submitted (ready) line left the products list; the stale
    // line and the other shelf's list are untouched.
    expect(storedLists().products).toEqual([{ slug: "fixture-quote-only", quantity: 1 }]);
    expect(storedLists().subscriptions).toEqual([
      { slug: "fixture-plan", term: "Annual", seats: 10 },
    ]);
    // G8: the legacy RFQ package was never touched.
    expect(window.localStorage.getItem(RFQ_PACKAGE_KEY)).toBe(RFQ_SENTINEL);
  });

  it("submit failure: the list is preserved and the email fallback shows (G1)", async () => {
    seedLists({ products: [{ slug: "fixture-laptop", quantity: 2 }], subscriptions: [] });
    mockSend.mockResolvedValue({
      success: false,
      error: "Unable to send RFQ. Please try again later.",
    });
    mountCart();
    await settle();

    setFieldById("enquiry-name", "Maria Santos");
    setFieldById("enquiry-email", "maria@example.com");
    submitForm();
    await settle();

    expect(text()).toContain("Unable to send");
    expect(text()).toContain("Unable to send RFQ. Please try again later.");
    expect(text()).toContain("Your enquiry list is still here");
    expect(text()).toContain("sales@haciensolutions.com");
    // The line is still rendered and still stored — nothing was lost.
    expect(text()).toContain("Fixture Firm Laptop");
    expect(storedLists().products).toEqual([{ slug: "fixture-laptop", quantity: 2 }]);
  });

  it("client validation stops a bad email before the send seam", async () => {
    seedLists({ products: [{ slug: "fixture-laptop", quantity: 1 }], subscriptions: [] });
    mountCart();
    await settle();

    setFieldById("enquiry-name", "Maria Santos");
    setFieldById("enquiry-email", "not-an-email");
    submitForm();
    await settle();

    expect(text()).toContain("Please enter a valid email address.");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("an empty list shows the empty state and no form", async () => {
    mountCart();
    await settle();
    expect(text()).toContain("Your enquiry list is empty");
    expect(container?.querySelector("form")).toBeNull();
  });

  it("shelf switcher follows the tab pattern: ids, panel association, roving tabindex", async () => {
    seedLists({
      products: [{ slug: "fixture-laptop", quantity: 1 }],
      subscriptions: [{ slug: "fixture-plan", term: "Annual", seats: 10 }],
    });
    mountCart();
    await settle();

    const [productsTab, subscriptionsTab] = tabs();
    expect(productsTab.id).toBe("enquiry-tab-products");
    expect(subscriptionsTab.id).toBe("enquiry-tab-subscriptions");
    expect(productsTab.getAttribute("aria-controls")).toBe("enquiry-panel");
    expect(subscriptionsTab.getAttribute("aria-controls")).toBe("enquiry-panel");
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1]);

    const panel = container?.querySelector('[role="tabpanel"]');
    expect(panel?.id).toBe("enquiry-panel");
    expect(panel?.getAttribute("aria-labelledby")).toBe("enquiry-tab-products");

    clickButton("Software licences (1)");
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, 0]);
    expect(
      container?.querySelector('[role="tabpanel"]')?.getAttribute("aria-labelledby"),
    ).toBe("enquiry-tab-subscriptions");
  });

  it("shelf switcher: Arrow keys move focus and selection with wrap-around; Home/End jump", async () => {
    seedLists({
      products: [{ slug: "fixture-laptop", quantity: 1 }],
      subscriptions: [{ slug: "fixture-plan", term: "Annual", seats: 10 }],
    });
    mountCart();
    await settle();

    tabs()[0].focus();
    pressKey(tabs()[0], "ArrowRight");
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs()[1]);
    expect(text()).toContain("Fixture Office Plan");

    pressKey(tabs()[1], "ArrowRight");
    expect(tabs()[0].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs()[0]);

    pressKey(tabs()[0], "End");
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs()[1]);

    pressKey(tabs()[1], "Home");
    expect(tabs()[0].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs()[0]);

    pressKey(tabs()[0], "ArrowLeft");
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs()[1]);
  });

  it("a plan line with neither term nor seats renders no empty detail paragraph", async () => {
    seedLists({ products: [], subscriptions: [{ slug: "fixture-plan" }] });
    mountCart();
    await settle();

    expect(text()).toContain("Fixture Office Plan");
    const emptyParagraphs = Array.from(container?.querySelectorAll("p") ?? []).filter(
      (paragraph) => (paragraph.textContent ?? "").trim() === "",
    );
    expect(emptyParagraphs).toEqual([]);
  });

  it("stored lines survive a remount (persistence across visits)", async () => {
    seedLists({ products: [{ slug: "fixture-laptop", quantity: 4 }], subscriptions: [] });
    mountCart();
    await settle();
    expect(text()).toContain("Fixture Firm Laptop");
    unmount();
    mountCart();
    await settle();
    expect(text()).toContain("Fixture Firm Laptop");
  });
});

describe("AddToEnquiryButton (Slice 3)", () => {
  it("adds, merges on re-add, and reports the line's state", async () => {
    window.localStorage.setItem(RFQ_PACKAGE_KEY, RFQ_SENTINEL);
    mountButton(firmProduct);
    await settle();

    clickButton("Add to enquiry list");
    expect(storedLists().products).toEqual([{ slug: "fixture-laptop", quantity: 1 }]);
    expect(text()).toContain("1 in your enquiry list.");

    clickButton("Add to enquiry list");
    expect(storedLists().products).toEqual([{ slug: "fixture-laptop", quantity: 2 }]);
    expect(text()).toContain("2 in your enquiry list.");

    const viewLink = Array.from(container?.querySelectorAll("a") ?? []).find((anchor) =>
      anchor.textContent?.includes("View enquiry list"),
    );
    expect(viewLink?.getAttribute("href")).toBe("/store/enquiry-list");
    // G8: adding never touches the legacy RFQ package.
    expect(window.localStorage.getItem(RFQ_PACKAGE_KEY)).toBe(RFQ_SENTINEL);
  });

  it("a plan add carries the chosen term and seats onto the line", async () => {
    mountButton(fixedPlan, { term: "Annual", seats: 15 });
    await settle();

    clickButton("Add to enquiry list");
    expect(storedLists().subscriptions).toEqual([
      { slug: "fixture-plan", term: "Annual", seats: 15 },
    ]);
    expect(text()).toContain("In your enquiry list (Annual, 15 seats).");
  });

  it("a card re-add never clobbers seats chosen on the template", async () => {
    // Template add: the plan under its first term, with 25 seats chosen.
    mountButton(fixedPlan, { term: "Monthly", seats: 25 });
    await settle();
    clickButton("Add to enquiry list");
    expect(storedLists().subscriptions).toEqual([
      { slug: "fixture-plan", term: "Monthly", seats: 25 },
    ]);
    unmount();

    // Card re-add: the button's caller supplies no term/seats, so the
    // list layer's no-clobber protection decides — the 25 seats survive.
    mountButton(fixedPlan);
    await settle();
    clickButton("Add to enquiry list");
    expect(storedLists().subscriptions).toEqual([
      { slug: "fixture-plan", term: "Monthly", seats: 25 },
    ]);
    expect(text()).toContain("25 seats");
  });

  it("a plain card add lands with the plan's defaults (first term, minimum seats)", async () => {
    mountButton(fixedPlan);
    await settle();

    clickButton("Add to enquiry list");
    expect(storedLists().subscriptions).toEqual([
      { slug: "fixture-plan", term: "Monthly", seats: 5 },
    ]);
  });
});
