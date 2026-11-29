import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

/**
 * Print legibility — the universal @media print reset.
 *
 * History: R2-PC-1 (Review Board Round 2, run 41) enumerated the dark
 * background / light text utility classes used by the Variant A home and
 * the /c/[id] card page and reset exactly those in print. Errands'
 * print-to-PDF check (2026-11-30, 21 pages at e57303c8, headless Chrome,
 * A4, no header/footer) then failed every inner page whose dark surfaces
 * the enumeration never named: inner-page heroes on bg-[#0A0A0A] and
 * bg-slate-950, photo heroes/tiles set with inline backgroundImage, dark
 * bands, snapshot panels and cards — all printed dark with light text.
 *
 * The reset is therefore universal, not enumerated: in @media print every
 * element's background is stripped, every text colour goes black, and
 * colour adjustment is forced to economy. These specs pin that mechanism,
 * the kept behaviours (chrome hiding, dark-logo swaps, body-link URL
 * expansion, the c-1 pill exemption, white-border outlines), and run a
 * whole-tree census of dark surfaces as a guard: the census proves the
 * exposure is real and non-trivial, so if the universal declarations ever
 * disappear the failure is loud rather than silent.
 *
 * Send-back round (PR #114 R2, CTO/Bugbot): the first universal-reset
 * head hid only the .cinematic-* backdrop layers. The EnterpriseMediaImage
 * category photos on /products are real <img> elements with the
 * "Supported Area" badge overlaid on the photo — the photo kept printing
 * and the badge, reset to black, was illegible on it. Card photos with
 * overlaid text now carry the .card-photo-backdrop marker and are hidden
 * with the backdrop layers; the same pin covers the home solutions cards
 * (number chip overlaid on the photo). This round also adds the
 * print-only business contact line that ends the printout in place of
 * the hidden footer.
 */
function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

/** Extract the @media print block (brace-balanced) from globals.css. */
function printBlock(css: string): string {
  const start = css.indexOf("@media print");
  if (start === -1) return "";
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") {
      depth--;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  return css.slice(start);
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Every source file that can render a page surface. */
function surfaceFiles(): string[] {
  const out: string[] = [];
  for (const dir of ["app", "components"]) {
    for (const entry of readdirSync(join(ROOT, dir), { recursive: true })) {
      const rel = join(dir, String(entry));
      if (/\.(tsx|ts|css)$/.test(rel) && !rel.includes("node_modules")) {
        out.push(rel);
      }
    }
  }
  return out;
}

function census() {
  const darkBgHexes = new Set<string>();
  const darkPalette = new Set<string>();
  let backgroundImages = 0;
  for (const rel of surfaceFiles()) {
    const src = read(rel);
    for (const m of src.matchAll(/(?<![:\w-])bg-\[#([0-9A-Fa-f]{6})\]/g)) {
      if (luminance(m[1]) < 0.2) darkBgHexes.add(m[1].toUpperCase());
    }
    for (const m of src.matchAll(
      /bg-(?:slate|gray|zinc|neutral|stone)-(?:800|900|950)\b/g,
    )) {
      darkPalette.add(m[0]);
    }
    backgroundImages += (src.match(/backgroundImage/g) ?? []).length;
  }
  return { darkBgHexes, darkPalette, backgroundImages };
}

const block = printBlock(read("app/globals.css"));
const found = census();

describe("print stylesheet neutralises dark surfaces (universal reset)", () => {
  it("census finds the real dark-surface exposure (guard against a vacuous pass)", () => {
    // The families Errands' 2026-11-30 print check caught on paper.
    expect(found.darkBgHexes).toContain("0A0A0A"); // ink — inner-page heroes/sections
    expect(found.darkPalette).toContain("bg-slate-950"); // palette dark sections
    expect(found.backgroundImages).toBeGreaterThan(0); // photo heroes/tiles
  });

  it("has a @media print block", () => {
    expect(block).not.toBe("");
  });

  it("strips every background and forces black text on every element", () => {
    expect(block).toContain("*::before");
    expect(block).toContain("*::after");
    expect(block).toContain("background-color: transparent !important");
    expect(block).toContain("background-image: none !important");
    expect(block).toContain("color: #000 !important");
    expect(block).toContain("text-decoration-color: #000 !important");
  });

  it("forces print colour adjustment to economy", () => {
    expect(block).toContain("-webkit-print-color-adjust: economy !important");
    expect(block).toContain("print-color-adjust: economy !important");
  });

  it("hides the cinematic backdrop layers (real <img> photo backdrops)", () => {
    // PremiumPageHero / EnterprisePhotoPanel place a photograph behind
    // their text via .cinematic-photo; stripping CSS backgrounds alone
    // leaves the photo as the dark surface on paper.
    for (const cls of [
      ".cinematic-photo",
      ".cinematic-aurora",
      ".cinematic-lines",
      ".cinematic-sweep",
      ".global-cinematic-backdrop",
    ]) {
      expect(block, `print block must hide ${cls}`).toContain(cls);
    }
  });

  it("hides card photo backdrops in the same rule as the cinematic layers", () => {
    // The marker must sit inside the backdrop rule that actually carries
    // display: none — merely appearing somewhere in the print block
    // would not hide anything.
    const ruleStart = block.indexOf(".cinematic-photo");
    expect(ruleStart).toBeGreaterThan(-1);
    const rule = block.slice(ruleStart, block.indexOf("}", ruleStart));
    expect(rule).toContain(".card-photo-backdrop");
    expect(rule).toContain("display: none");
    // Wiring: the two EnterpriseMediaImage usages whose photos carry
    // overlaid text outside a cinematic wrapper must carry the marker —
    // the /products category cards ("Supported Area" badge) and the
    // home solutions cards (number chip). Thumbnails beside copy have
    // no overlaid text and intentionally stay printable content.
    expect(read("app/products/page.tsx")).toContain("card-photo-backdrop");
    expect(read("components/HomeV3Sections.tsx")).toContain("card-photo-backdrop");
  });

  it("ends the printout with the business contact line instead of the footer", () => {
    const css = read("app/globals.css");
    // Screen: the line never shows.
    expect(css).toMatch(/\.print-contact-line\s*\{\s*display: none;/);
    // Print: the line shows, at the end of the document flow.
    const ruleStart = block.indexOf(".print-contact-line");
    expect(ruleStart).toBeGreaterThan(-1);
    const rule = block.slice(ruleStart, block.indexOf("}", ruleStart));
    expect(rule).toContain("display: block");
    // Wiring + source of the details: the layout renders the line from
    // data/companyContact — the same email and address the footer shows
    // on screen. The site publishes no phone number; the line has none.
    const layout = read("app/layout.tsx");
    expect(layout).toContain("print-contact-line");
    expect(layout).toContain("companyContact.legalName");
    expect(layout).toContain("companyContact.email");
    expect(layout).toContain("companyContact.addressOneLine");
  });

  it("gives white/opacity borders a visible colour on paper", () => {
    expect(block).toContain('[class*="border-white"]');
    expect(block).toContain("border-color: #000 !important");
  });

  it("hides site chrome in print (header, footer, chat, cookie dialog)", () => {
    expect(block).toContain("display: none !important");
    expect(block).toContain("footer");
    expect(block).toContain(".va-chat");
    expect(block).toContain('aria-label="Cookie preferences"');
  });

  it("swaps white logos for the dark versions in print", () => {
    expect(block).toContain('img[src="/brand/logo-full-white.svg"]');
    expect(block).toContain('content: url("/brand/logo-full.svg")');
    expect(block).toContain('img[src="/brand/logo-wordmark-white.svg"]');
    expect(block).toContain('content: url("/brand/logo-wordmark.svg")');
    // The swap targets must be real shipped assets, not guessed paths.
    for (const asset of [
      "public/brand/logo-full.svg",
      "public/brand/logo-full-white.svg",
      "public/brand/logo-wordmark.svg",
      "public/brand/logo-wordmark-white.svg",
    ]) {
      expect(existsSync(join(ROOT, asset)), asset).toBe(true);
    }
  });

  it("still expands body-text link URLs and exempts the card pills (c-1)", () => {
    expect(block).toContain('content: " (" attr(href) ")"');
    expect(block).toContain("a.card-link-pill::after");
    expect(block).toContain("content: none");
  });
});
