"use client";

/**
 * EnquiryListProvider — the store enquiry lists' client state (build
 * plan, Decision B): one list per shelf, persisted to localStorage
 * under the store's OWN key. It is a fully separate store from the
 * legacy RFQ package (`QuoteCartProvider`, key
 * `hacien_rfq_package_v1`): neither provider reads, writes, counts, or
 * renders the other's basket (amendment G8 — coexistence).
 *
 * The rule-shaped work (add/merge/refuse, stale-line resolution,
 * payload composition) lives in `lib/store/enquiry-list.ts`; this
 * provider is state + persistence + resolution against the live
 * catalogue, following the QuoteCartProvider pattern.
 */

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  catalogueProducts,
  type Product,
  type StoreShelf,
} from "@/data/products";
import {
  addToEnquiryList,
  clearEnquiryList,
  emptyEnquiryLists,
  enquiryLineKey,
  parseEnquiryLists,
  removeEnquiryLines,
  removeFromEnquiryList,
  resolveEnquiryLists,
  setEnquiryLineQuantity,
  ENQUIRY_LISTS_STORAGE_KEY,
  type AddEnquiryOptions,
  type EnquiryLists,
  type ResolvedEnquiryLists,
  type StoredEnquiryLine,
} from "@/lib/store/enquiry-list";

interface EnquiryListContextValue {
  /** The stored lines, exactly as persisted. */
  lists: EnquiryLists;
  /** The lists resolved against the current catalogue: ready lines,
   *  stale lines, and the count dropped at resolution. */
  resolved: ResolvedEnquiryLists;
  /** Add an entry to its shelf's list; returns false when Decision B's
   *  selector refuses the entry. */
  add: (product: Product, options?: AddEnquiryOptions) => boolean;
  remove: (shelf: StoreShelf, target: { slug: string; term?: string }) => void;
  setQuantity: (slug: string, quantity: number) => void;
  /** Remove exactly the given lines (the post-submit clear). */
  removeLines: (shelf: StoreShelf, lines: readonly StoredEnquiryLine[]) => void;
  clearList: (shelf: StoreShelf) => void;
  /** The stored line for an entry, if one is on its shelf's list. */
  lineFor: (shelf: StoreShelf, slug: string, term?: string) => StoredEnquiryLine | undefined;
  /** Lines on a shelf after resolution (ready + stale); lines dropped
   *  at resolution are not counted. */
  countFor: (shelf: StoreShelf) => number;
}

const EnquiryListContext = createContext<EnquiryListContextValue | null>(null);

export function EnquiryListProvider({
  children,
  catalogue = catalogueProducts,
}: React.PropsWithChildren<{
  /** The catalogue lines resolve against — the real one in the app;
   *  component tests pass fixtures. */
  catalogue?: readonly Product[];
}>) {
  const [lists, setLists] = useState<EnquiryLists>(() => {
    if (typeof window === "undefined") return emptyEnquiryLists();
    try {
      return parseEnquiryLists(window.localStorage.getItem(ENQUIRY_LISTS_STORAGE_KEY));
    } catch {
      return emptyEnquiryLists();
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(ENQUIRY_LISTS_STORAGE_KEY, JSON.stringify(lists));
    } catch {
      // Storage can be unavailable (private mode, quota); the lists
      // still live in memory for the visit.
    }
  }, [lists, catalogue]);

  const value = useMemo<EnquiryListContextValue>(() => {
    const resolved = resolveEnquiryLists(lists, catalogue);
    return {
      lists,
      resolved,
      add: (product, options) => {
        const result = addToEnquiryList(lists, product, options);
        if (result.added) setLists(result.lists);
        return result.added;
      },
      remove: (shelf, target) => setLists((current) => removeFromEnquiryList(current, shelf, target)),
      setQuantity: (slug, quantity) =>
        setLists((current) => setEnquiryLineQuantity(current, slug, quantity)),
      removeLines: (shelf, lines) =>
        setLists((current) => removeEnquiryLines(current, shelf, lines)),
      clearList: (shelf) => setLists((current) => clearEnquiryList(current, shelf)),
      lineFor: (shelf, slug, term) => {
        const key = enquiryLineKey(shelf, { slug, term });
        return lists[shelf].find((line) => enquiryLineKey(shelf, line) === key);
      },
      countFor: (shelf) => resolved[shelf].length,
    };
  }, [lists, catalogue]);

  return <EnquiryListContext.Provider value={value}>{children}</EnquiryListContext.Provider>;
}

export function useEnquiryList() {
  const context = useContext(EnquiryListContext);
  if (!context) {
    throw new Error("useEnquiryList must be used within EnquiryListProvider.");
  }
  return context;
}
