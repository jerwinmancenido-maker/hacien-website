"use client";

/**
 * EnquiryCart — the enquiry-list surface (build plan, Decision C
 * catalog; Slice 3): the visitor's per-shelf enquiry lists, the
 * contact details, and the submit action. The lists' data model is
 * client-owned state (the EnquiryListProvider); everything the
 * visitor changes — quantities, removals, the active shelf — is a
 * data-model update on this surface, and the lead-chain submission
 * handler sits behind the submit action (Decision B, A2UI rule 5).
 *
 * One list is shown at a time and each is submitted separately — a
 * submission never mixes shelves (rev 4 §1). When the other shelf
 * also holds a list, the surface names it plainly. The shelf switcher
 * follows the ARIA tabs pattern: the tabs name one shared panel
 * (aria-controls / role="tabpanel"), only the selected tab is
 * Tab-reachable (roving tabindex), and Arrow Left/Right move focus
 * and selection together with wrap-around while Home/End jump to
 * the first/last tab — the same pattern the TermSelector follows.
 *
 * Submission (Slice 3 entry condition, amendment G1): the enquiry
 * goes through the existing lead chain (`sendInquiryEmail`, the same
 * validated path the site's forms use), with the ready lines itemised
 * by the domain builder. Stale lines are excluded and stay on the
 * list, marked for quotation. On failure the list is PRESERVED,
 * the error is stated in plain words, and the email fallback is
 * shown — mirroring the chat's failure line. On success the chain's
 * reference is shown and only the submitted lines leave the list.
 * The cart is a totals-free surface: no money total is computed or
 * shown, because an enquiry is not an order.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2).
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { sendInquiryEmail } from "@/app/actions/send-inquiry";
import type { StoreShelf } from "@/data/products";
import { CartLine } from "@/components/CartLine";
import { StoreNotice } from "@/components/StoreNotice";
import { TurnstileField } from "@/components/TurnstileField";
import { useEnquiryList } from "@/components/EnquiryListProvider";
import { buildEnquirySubmission } from "@/lib/store/enquiry-list";
import { INQUIRY_EMAIL_PATTERN } from "@/lib/validation/inquiry";

const SHELF_LABELS: Record<StoreShelf, string> = {
  products: "Products",
  subscriptions: "Software licences",
};

// While the second shelf is off (P-4d) the list has one shelf: no shelf
// tabs render, and the second shelf is never named or linked. The flag
// is server-side only (HACIEN_ANNUAL_LICENCES_SHELF), so the page passes
// its value in; a missing prop means off.
const ALL_SHELVES: StoreShelf[] = ["products", "subscriptions"];
const PRODUCTS_ONLY: StoreShelf[] = ["products"];

type SubmitState =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; shelf: StoreShelf; referenceNumber: string; leftOut: number }
  | { kind: "failed"; message: string };

const inputClass = "focus-ring w-full rounded border border-grey-200 px-3 py-2";
const labelClass = "block text-sm font-semibold text-grey-700 mb-1";

export function EnquiryCart({
  turnstileSiteKey,
  licencesShelfEnabled = false,
}: {
  turnstileSiteKey: string;
  licencesShelfEnabled?: boolean;
}) {
  const SHELVES = licencesShelfEnabled ? ALL_SHELVES : PRODUCTS_ONLY;
  const { resolved, removeLines } = useEnquiryList();
  const [activeShelf, setActiveShelf] = useState<StoreShelf>(() =>
    !licencesShelfEnabled || resolved.products.length > 0 || resolved.subscriptions.length === 0
      ? "products"
      : "subscriptions",
  );
  const [contact, setContact] = useState({ name: "", email: "", company: "", phone: "", notes: "" });
  const [formError, setFormError] = useState("");
  const [submit, setSubmit] = useState<SubmitState>({ kind: "idle" });
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const formStartedAtRef = useRef("");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // The anti-spam clock starts when the visitor reaches the list —
  // building the list was the start of this form. Set once, on the
  // client only (a prerendered timestamp would be stale by visit),
  // in a ref — the QuoteRequestForm pattern.
  useEffect(() => {
    if (!formStartedAtRef.current) {
      formStartedAtRef.current = String(Date.now());
    }
  }, []);

  const lines = resolved[activeShelf];
  const readyLines = lines.filter((line) => line.state === "ready");
  const staleCount = lines.length - readyLines.length;
  const otherShelf: StoreShelf = activeShelf === "products" ? "subscriptions" : "products";
  const otherCount = licencesShelfEnabled ? resolved[otherShelf].length : 0;

  const setField =
    (field: keyof typeof contact) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setContact((current) => ({ ...current, [field]: value }));
    };

  // ARIA tabs pattern: Arrow Left/Right move focus and selection
  // together with wrap-around; Home/End jump to the first/last tab.
  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const last = SHELVES.length - 1;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
        next = index === last ? 0 : index + 1;
        break;
      case "ArrowLeft":
        next = index === 0 ? last : index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    setActiveShelf(SHELVES[next]);
    tabRefs.current[next]?.focus();
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readyLines.length === 0 || submit.kind === "sending") return;

    const name = contact.name.trim();
    const email = contact.email.trim();
    if (!name) {
      setFormError("Please enter your name.");
      return;
    }
    if (!INQUIRY_EMAIL_PATTERN.test(email)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    setFormError("");

    const data = new FormData(event.currentTarget);
    const payload = buildEnquirySubmission(
      readyLines,
      {
        name,
        email,
        company: contact.company.trim(),
        phone: contact.phone.trim(),
        notes: contact.notes.trim(),
      },
      {
        website: String(data.get("_website") ?? ""),
        formStartedAt: formStartedAtRef.current,
        turnstileToken: String(data.get("cf-turnstile-response") ?? ""),
      },
    );

    setSubmit({ kind: "sending" });
    try {
      const result = await sendInquiryEmail(payload);
      if (result.success) {
        removeLines(
          activeShelf,
          readyLines.map((line) => line.line),
        );
        setSubmit({
          kind: "sent",
          shelf: activeShelf,
          referenceNumber: result.referenceNumber || "",
          leftOut: staleCount,
        });
      } else {
        setSubmit({
          kind: "failed",
          message: result.error || "Unable to send. Please try again later.",
        });
      }
    } catch {
      setSubmit({ kind: "failed", message: "Unable to send. Please try again later." });
    }
    // A spent Turnstile token must not block the next attempt.
    setTurnstileResetSignal((value) => value + 1);
  }

  return (
    <section className="px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {SHELVES.length > 1 ? (
        <div
          className="grid grid-cols-2 gap-2 text-sm font-semibold sm:max-w-md"
          role="tablist"
          aria-label="Enquiry lists by shelf"
        >
          {SHELVES.map((shelf, index) => {
            const isActive = shelf === activeShelf;
            return (
              <button
                key={shelf}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                id={`enquiry-tab-${shelf}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="enquiry-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveShelf(shelf)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={
                  isActive
                    ? "min-h-11 cursor-pointer rounded-full bg-blue px-4 py-2.5 text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                    : "min-h-11 cursor-pointer rounded-full border border-grey-300 bg-white px-4 py-2.5 text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                }
              >
                {SHELF_LABELS[shelf]} ({resolved[shelf].length})
              </button>
            );
          })}
        </div>
        ) : null}

        <div
          {...(SHELVES.length > 1
            ? { role: "tabpanel", "aria-labelledby": `enquiry-tab-${activeShelf}` }
            : {})}
          id="enquiry-panel"
        >
          {otherCount > 0 ? (
            <div className="mt-6">
              <StoreNotice
                flush
                text={`You also have an enquiry list for ${SHELF_LABELS[otherShelf].toLowerCase()} with ${otherCount} item${otherCount === 1 ? "" : "s"}. Each list is sent separately. Send this one first, then switch lists to send the other.`}
              />
            </div>
          ) : null}

          {submit.kind === "sent" && submit.shelf === activeShelf ? (
            <div className="mt-6 rounded border border-grey-200 bg-grey-50 p-5" role="status">
              <div className="text-sm font-bold text-ink">Enquiry sent</div>
              <p className="mt-2 text-sm leading-6 text-grey-700">
                Thank you. HACIEN received your enquiry list and will review it before a
                quotation is prepared.
              </p>
              {submit.referenceNumber ? (
                <div className="mt-4 rounded border border-grey-200 bg-white p-3 text-sm text-ink">
                  Reference: <span className="font-bold">{submit.referenceNumber}</span>
                  <Link
                    href={`/track/${submit.referenceNumber}`}
                    className="ml-3 font-bold text-blue hover:underline"
                  >
                    Track request
                  </Link>
                </div>
              ) : null}
              {submit.leftOut > 0 ? (
                <p className="mt-3 text-sm leading-6 text-grey-700">
                  {submit.leftOut} item{submit.leftOut === 1 ? " was" : "s were"} not included:
                  {submit.leftOut === 1 ? " it is" : " they are"} still in your list below, marked
                  for quotation.
                </p>
              ) : null}
            </div>
          ) : null}

          {submit.kind === "failed" ? (
            <div className="mt-6 rounded border border-red-200 bg-red-50 p-5" role="alert">
              <div className="text-sm font-bold text-red-800">Unable to send</div>
              <p className="mt-2 text-sm leading-6 text-red-700">{submit.message}</p>
              <p className="mt-2 text-sm leading-6 text-red-700">
                Your enquiry list is still here. You can try again, or email{" "}
                <a href="mailto:sales@haciensolutions.com" className="font-semibold underline">
                  sales@haciensolutions.com
                </a>{" "}
                and we&apos;ll pick it up from there.
              </p>
            </div>
          ) : null}

          {lines.length === 0 ? (
            <div className="mt-6 rounded-lg border border-grey-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-ink">Your enquiry list is empty</h2>
              <p className="mt-2 text-sm leading-6 text-grey-600">
                Items from the store can be added to this list, then sent to us as one enquiry.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={activeShelf === "products" ? "/store/products" : "/store/subscriptions"}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                >
                  Browse the {SHELF_LABELS[activeShelf].toLowerCase()} shelf
                </Link>
                <Link
                  href="/quote"
                  className="interactive-link inline-flex cursor-pointer text-sm font-medium text-blue"
                >
                  Request a quotation instead
                </Link>
              </div>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4">
              {lines.map((line) => (
                <CartLine
                  key={`${line.product.slug}-${line.line.term ?? ""}`}
                  resolved={line}
                />
              ))}
            </ul>
          )}

          {lines.length > 0 && readyLines.length === 0 ? (
            <p className="mt-6 text-sm leading-6 text-grey-700">
              None of the items in this list can be sent right now: the item
              {staleCount === 1 ? " is" : "s are"} handled by quotation instead, as marked above.
            </p>
          ) : null}

          {readyLines.length > 0 ? (
            <form onSubmit={handleSubmit} className="mt-8 rounded-lg border border-grey-200 bg-white p-6">
              <h2 className="text-xl font-bold text-ink">Send this enquiry list</h2>
              <p className="mt-2 text-sm leading-6 text-grey-600">
                We reply with a quotation for the {readyLines.length} item
                {readyLines.length === 1 ? "" : "s"} above. This is an enquiry, not an order:
                no payment is taken.
              </p>
              <p className="mt-1 text-xs text-grey-600">* required</p>

              <div className="absolute -left-[9999px]" aria-hidden="true">
                <input type="text" name="_website" tabIndex={-1} autoComplete="off" />
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="enquiry-name" className={labelClass}>
                    Name <span className="text-grey-600">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    value={contact.name}
                    onChange={setField("name")}
                    maxLength={120}
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="enquiry-email" className={labelClass}>
                    Email <span className="text-grey-600">*</span>
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    value={contact.email}
                    onChange={setField("email")}
                    maxLength={254}
                    autoComplete="email"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="enquiry-company" className={labelClass}>
                    Company or organization
                  </label>
                  <input
                    id="enquiry-company"
                    type="text"
                    value={contact.company}
                    onChange={setField("company")}
                    maxLength={160}
                    autoComplete="organization"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="enquiry-phone" className={labelClass}>
                    Phone
                  </label>
                  <input
                    id="enquiry-phone"
                    type="tel"
                    value={contact.phone}
                    onChange={setField("phone")}
                    maxLength={40}
                    autoComplete="tel"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="enquiry-notes" className={labelClass}>
                    Anything else we should know?
                  </label>
                  <textarea
                    id="enquiry-notes"
                    value={contact.notes}
                    onChange={setField("notes")}
                    maxLength={4000}
                    rows={3}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="mt-5">
                <TurnstileField siteKey={turnstileSiteKey} resetSignal={turnstileResetSignal} />
              </div>

              {formError ? (
                <p className="mt-4 text-sm font-semibold text-red-700" role="alert">
                  {formError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submit.kind === "sending"}
                className="mt-5 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-6 py-3 text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submit.kind === "sending" ? "Sending…" : "Send enquiry"}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </section>
  );
}
