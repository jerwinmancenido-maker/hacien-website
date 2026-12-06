/**
 * A2UI surface specs and their validation (build plan, Decision C).
 *
 * A spec is data: a flat list of named components with data values, modelled
 * on the v1.0 message shapes (createSurface / updateComponents /
 * updateDataModel semantics represented as data). Specs are authored as data
 * modules in the repo and rendered server-side by `SpecRenderer`.
 *
 * Validation is a test, not a hope (§6): every component a spec names must
 * exist in the catalog (rule 2), a spec may set only the properties the
 * catalog declares for that component, and no key anywhere in a spec may
 * carry styling (rule 3) — a spec that invents a component or carries
 * styling fails the suite.
 */

import { A2UI_CATALOG } from "@/lib/store/catalog";

export interface SpecComponentNode {
  /** A component name from the A2UI catalog. */
  name: string;
  /** Data values for the component's declared properties — never styling. */
  properties?: Record<string, unknown>;
}

export interface SurfaceSpec {
  /** The surface's own identifier (a data label, not styling). */
  surface: string;
  components: SpecComponentNode[];
}

/** Keys that would smuggle styling into a spec (A2UI rule 3). Compared
 *  case-insensitively, at any depth of the spec object. */
export const BANNED_SPEC_KEYS: readonly string[] = [
  "style",
  "styles",
  "classname",
  "class",
  "css",
  "theme",
  "color",
  "colour",
  "background",
  "backgroundcolor",
  "fontfamily",
  "fontsize",
  "fontweight",
  "margin",
  "padding",
  "width",
  "height",
  "border",
  "borderradius",
  "boxshadow",
  "opacity",
  "display",
  "position",
  // The camelCase CSS property names (stored lowercase — matching is
  // case-insensitive): per-side spacing, flex/grid, and box properties a
  // spec could otherwise smuggle in one key at a time.
  "margintop",
  "marginbottom",
  "marginleft",
  "marginright",
  "paddingtop",
  "paddingbottom",
  "paddingleft",
  "paddingright",
  "gap",
  "rowgap",
  "columngap",
  "lineheight",
  "letterspacing",
  "textalign",
  "zindex",
  "flexdirection",
  "justifycontent",
  "alignitems",
  "float",
  "borderwidth",
  "bordercolor",
  "minwidth",
  "maxwidth",
  "minheight",
  "maxheight",
  "top",
  "left",
  "right",
  "bottom",
  "overflow",
];

function findBannedKeys(value: unknown, path: string, errors: string[]): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => findBannedKeys(item, `${path}[${index}]`, errors));
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (BANNED_SPEC_KEYS.includes(key.toLowerCase())) {
        errors.push(`banned styling key "${key}" at ${path}`);
      }
      findBannedKeys(nested, `${path}.${key}`, errors);
    }
  }
}

/** Every way this spec breaks the catalog rules, as human-readable errors.
 *  An empty list means the spec is valid and `SpecRenderer` may render it. */
export function validateSpec(spec: SurfaceSpec): string[] {
  const errors: string[] = [];
  if (!spec || typeof spec !== "object") {
    return ["spec is not an object"];
  }
  findBannedKeys(spec, "spec", errors);
  if (!Array.isArray(spec.components) || spec.components.length === 0) {
    errors.push("spec.components must be a non-empty list");
    return errors;
  }
  spec.components.forEach((node, index) => {
    if (!node || typeof node !== "object") {
      errors.push(`component ${index}: node is not an object`);
      return;
    }
    const entry = A2UI_CATALOG[node.name];
    if (!entry) {
      errors.push(`component ${index}: "${node.name}" is not in the A2UI catalog`);
      return;
    }
    for (const key of Object.keys(node.properties ?? {})) {
      if (!entry.properties.includes(key)) {
        errors.push(
          `component ${index} ("${node.name}"): property "${key}" is not declared in the catalog`,
        );
      }
    }
  });
  return errors;
}
