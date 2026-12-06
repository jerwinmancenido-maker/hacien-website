/**
 * SpecRenderer — the thin in-repo A2UI renderer (build plan, Decision C),
 * on the pattern the codebase already proves with the chat's product cards:
 * data → validated typed spec → the site's own native components.
 *
 * Server component. It validates the spec first and throws on any error —
 * specs are repo-authored data, pinned valid by the test suite, so an
 * invalid spec at render time is a build defect, never visitor input.
 * Interactive surfaces receive their value changes as data-model updates to
 * the spec's data, never re-rendered structure (A2UI rule 4); the renderer
 * never reaches into a component's internals.
 */

import { Fragment } from "react";

import { A2UI_CATALOG } from "@/lib/store/catalog";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";

export function SpecRenderer({ spec }: { spec: SurfaceSpec }) {
  const errors = validateSpec(spec);
  if (errors.length > 0) {
    throw new Error(`Invalid surface spec "${spec.surface}": ${errors.join("; ")}`);
  }
  return (
    <>
      {spec.components.map((node, index) => {
        const Component = A2UI_CATALOG[node.name].component;
        return (
          <Fragment key={`${node.name}-${index}`}>
            <Component {...(node.properties ?? {})} />
          </Fragment>
        );
      })}
    </>
  );
}
