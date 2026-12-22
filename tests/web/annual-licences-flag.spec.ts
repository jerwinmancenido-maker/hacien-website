import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { LICENCE_SHELF_SOLUTION_SLUGS, visibleSolutions } from "@/data/solutions";
import { visibleStoreProducts } from "@/lib/store/catalogue";
import { ANNUAL_LICENCES_SHELF_ENV, isAnnualLicencesShelfEnabled } from "@/lib/store/flags";

/**
 * B5 (Stage 1): the annual software licence shelf is switched by the
 * server-side env flag HACIEN_ANNUAL_LICENCES_SHELF. Default OFF; only
 * the exact value "on" enables it; it is never exposed as NEXT_PUBLIC_.
 */
describe("HACIEN_ANNUAL_LICENCES_SHELF", () => {
  it("is the env name the flag reads", () => {
    expect(ANNUAL_LICENCES_SHELF_ENV).toBe("HACIEN_ANNUAL_LICENCES_SHELF");
  });

  it("is off when unset", () => {
    expect(isAnnualLicencesShelfEnabled({})).toBe(false);
  });

  it("is off when empty", () => {
    expect(isAnnualLicencesShelfEnabled({ HACIEN_ANNUAL_LICENCES_SHELF: "" })).toBe(false);
  });

  it('is off for "true"', () => {
    expect(isAnnualLicencesShelfEnabled({ HACIEN_ANNUAL_LICENCES_SHELF: "true" })).toBe(false);
  });

  it('is on only for exactly "on"', () => {
    expect(isAnnualLicencesShelfEnabled({ HACIEN_ANNUAL_LICENCES_SHELF: "on" })).toBe(true);
  });

  it.each(["ON", "On", " on", "on ", "1", "yes", "enabled", "off", "false", "0"])(
    'is off for any other value (%j)',
    (value) => {
      expect(isAnnualLicencesShelfEnabled({ HACIEN_ANNUAL_LICENCES_SHELF: value })).toBe(false);
    },
  );

  it("ignores a NEXT_PUBLIC_ copy of the flag", () => {
    expect(isAnnualLicencesShelfEnabled({ NEXT_PUBLIC_HACIEN_ANNUAL_LICENCES_SHELF: "on" })).toBe(false);
  });

  it("is off in this test run's environment (the production default)", () => {
    expect(process.env.HACIEN_ANNUAL_LICENCES_SHELF).toBeUndefined();
    expect(isAnnualLicencesShelfEnabled()).toBe(false);
  });

  it("is never referenced as a NEXT_PUBLIC_ variable anywhere in the source", () => {
    const roots = ["app", "components", "lib", "data", "config"];
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|mjs|json)$/.test(name) && readFileSync(path, "utf8").includes("NEXT_PUBLIC_HACIEN_ANNUAL")) {
          hits.push(path);
        }
      }
    };
    for (const root of roots) walk(join(process.cwd(), root));
    for (const file of ["next.config.ts", ".env.example"]) {
      try {
        if (readFileSync(join(process.cwd(), file), "utf8").includes("NEXT_PUBLIC_HACIEN_ANNUAL")) hits.push(file);
      } catch {
        // file absent: nothing to check
      }
    }
    expect(hits).toEqual([]);
  });
});

describe("B3: licence solution pages follow the flag", () => {
  it("drops cloud-productivity and software-licensing while off", () => {
    const slugs = visibleSolutions(false).map((solution) => solution.slug);
    for (const gated of LICENCE_SHELF_SOLUTION_SLUGS) expect(slugs).not.toContain(gated);
    expect(LICENCE_SHELF_SOLUTION_SLUGS).toEqual(["cloud-productivity", "software-licensing"]);
  });

  it("restores them when on", () => {
    const slugs = visibleSolutions(true).map((solution) => solution.slug);
    for (const gated of LICENCE_SHELF_SOLUTION_SLUGS) expect(slugs).toContain(gated);
  });

  it("defaults to off, so the sitemap and cards omit them", () => {
    const slugs = visibleSolutions().map((solution) => solution.slug);
    for (const gated of LICENCE_SHELF_SOLUTION_SLUGS) expect(slugs).not.toContain(gated);
  });

  it("keeps the store's second shelf out by default", () => {
    expect(visibleStoreProducts().some((entry) => entry.shelf === "subscriptions")).toBe(false);
  });
});
