// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { TermSelector } from "@/components/TermSelector";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TERMS = ["Monthly", "Annual", "2-year"];

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(termOptions: readonly string[] = TERMS) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(createElement(TermSelector, { termOptions }));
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

function options(): HTMLButtonElement[] {
  return Array.from(container?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? []);
}

function checkedIndex(): number {
  return options().findIndex((el) => el.getAttribute("aria-checked") === "true");
}

function pressKey(element: HTMLElement, key: string) {
  act(() => {
    element.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  });
}

describe("TermSelector — ARIA radio-group keyboard pattern", () => {
  afterEach(() => {
    unmount();
  });

  it("renders one radio per term in a labelled radiogroup, first term checked", () => {
    mount();
    expect(container?.querySelector('[role="radiogroup"]')?.getAttribute("aria-label")).toBe(
      "Billing term",
    );
    expect(options().map((el) => el.textContent)).toEqual(TERMS);
    expect(checkedIndex()).toBe(0);
  });

  it("roving tabindex: only the selected option is Tab-reachable", () => {
    mount();
    expect(options().map((el) => el.tabIndex)).toEqual([0, -1, -1]);
  });

  it("ArrowRight moves focus and selection to the next option together", () => {
    mount();
    options()[0].focus();
    pressKey(options()[0], "ArrowRight");
    expect(checkedIndex()).toBe(1);
    expect(document.activeElement).toBe(options()[1]);
    expect(options().map((el) => el.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("ArrowRight wraps from the last option back to the first", () => {
    mount();
    options()[0].focus();
    pressKey(options()[0], "ArrowRight");
    pressKey(options()[1], "ArrowRight");
    expect(checkedIndex()).toBe(2);
    pressKey(options()[2], "ArrowRight");
    expect(checkedIndex()).toBe(0);
    expect(document.activeElement).toBe(options()[0]);
  });

  it("ArrowLeft wraps from the first option to the last", () => {
    mount();
    options()[0].focus();
    pressKey(options()[0], "ArrowLeft");
    expect(checkedIndex()).toBe(2);
    expect(document.activeElement).toBe(options()[2]);
  });

  it("ArrowDown and ArrowUp move like ArrowRight and ArrowLeft", () => {
    mount();
    options()[0].focus();
    pressKey(options()[0], "ArrowDown");
    expect(checkedIndex()).toBe(1);
    pressKey(options()[1], "ArrowUp");
    expect(checkedIndex()).toBe(0);
  });

  it("Home and End jump to the first and last options", () => {
    mount();
    options()[0].focus();
    pressKey(options()[0], "End");
    expect(checkedIndex()).toBe(2);
    expect(document.activeElement).toBe(options()[2]);
    pressKey(options()[2], "Home");
    expect(checkedIndex()).toBe(0);
    expect(document.activeElement).toBe(options()[0]);
  });

  it("clicking an option still selects it", () => {
    mount();
    act(() => {
      options()[2].click();
    });
    expect(checkedIndex()).toBe(2);
    expect(options().map((el) => el.tabIndex)).toEqual([-1, -1, 0]);
  });

  it("renders nothing when fewer than two terms exist", () => {
    mount(["Monthly"]);
    expect(options()).toEqual([]);
  });
});
