import { afterEach, describe, expect, it } from "vitest";
import {
  assertTrackLookupAllowed,
  consumeTrackLookupRateLimit,
  createTrackLookupRateLimiterForTests,
  resetTrackLookupGuardStoresForTests,
} from "@/lib/security/track-lookup-guard";

// Production defaults of lib/security/track-lookup-guard.ts.
const PROD_MAX = 10;
const PROD_WINDOW_MS = 600_000;
const PROD_CAP = 2_000;

afterEach(() => {
  resetTrackLookupGuardStoresForTests();
});

describe("track lookup limiter eviction (finding #1672)", () => {
  it("(a) an at-limit entry survives cap+1 newer-key inserts inside its window", () => {
    const limiter = createTrackLookupRateLimiterForTests({
      max: PROD_MAX,
      windowMs: PROD_WINDOW_MS,
      maxEntries: PROD_CAP,
    });
    const t0 = 1_000_000;
    const victim = "2001:db8:1::1";

    for (let i = 0; i < PROD_MAX; i += 1) {
      expect(limiter.consume(victim, t0 + i).allowed).toBe(true);
    }
    expect(limiter.consume(victim, t0 + 100).allowed).toBe(false);

    // Flood: cap+1 distinct fresh keys, all inside the victim's window.
    // The first PROD_CAP - 1 fill the map to the cap; the rest must be
    // refused (fail closed) rather than evicting a live entry.
    let floodAllowed = 0;
    for (let i = 0; i < PROD_CAP + 1; i += 1) {
      const res = limiter.consume(`2001:db8:2::${i.toString(16)}`, t0 + 200);
      if (res.allowed) floodAllowed += 1;
    }
    expect(floodAllowed).toBe(PROD_CAP - 1);
    expect(limiter.size).toBe(PROD_CAP);

    // The victim's allowance must NOT have reset: still refused, repeatedly.
    expect(limiter.consume(victim, t0 + 300).allowed).toBe(false);
    expect(limiter.consume(victim, t0 + 400).allowed).toBe(false);
    expect(limiter.size).toBe(PROD_CAP);
  });

  it("(b) expired entries still evict: the map does not grow unboundedly and a limited key recovers after its window", () => {
    const limiter = createTrackLookupRateLimiterForTests({
      max: 2,
      windowMs: 1_000,
      maxEntries: 3,
    });
    const t0 = 5_000;
    expect(limiter.consume("198.51.100.1", t0).allowed).toBe(true);
    expect(limiter.consume("198.51.100.1", t0 + 1).allowed).toBe(true);
    expect(limiter.consume("198.51.100.1", t0 + 2).allowed).toBe(false);
    expect(limiter.consume("198.51.100.2", t0 + 3).allowed).toBe(true);
    expect(limiter.consume("198.51.100.3", t0 + 4).allowed).toBe(true);
    expect(limiter.size).toBe(3);

    // Full of live entries: a new key is refused (see (c)).
    expect(limiter.consume("198.51.100.4", t0 + 5).allowed).toBe(false);
    expect(limiter.size).toBe(3);

    // After every window has passed, the expired entries are swept on the
    // next insert: the map shrinks back instead of growing, and the new
    // key is admitted.
    expect(limiter.consume("198.51.100.4", t0 + 1_005).allowed).toBe(true);
    expect(limiter.size).toBe(1);

    // The previously limited key can consume again in its new window.
    expect(limiter.consume("198.51.100.1", t0 + 1_006).allowed).toBe(true);
  });

  it("(c) at cap with all entries live, a brand-new key is refused while existing keys keep their counts", () => {
    const limiter = createTrackLookupRateLimiterForTests({
      max: 2,
      windowMs: 60_000,
      maxEntries: 2,
    });
    const t0 = 9_000;
    expect(limiter.consume("192.0.2.1", t0).allowed).toBe(true); // count 1
    expect(limiter.consume("192.0.2.2", t0 + 1).allowed).toBe(true); // map at cap
    expect(limiter.size).toBe(2);

    // Fail closed: the new key is refused and NOT inserted.
    expect(limiter.consume("192.0.2.3", t0 + 2)).toEqual({ allowed: false });
    expect(limiter.size).toBe(2);

    // The existing key's count is undisturbed: one more allowed, then limited.
    expect(limiter.consume("192.0.2.1", t0 + 3).allowed).toBe(true); // count 2
    expect(limiter.consume("192.0.2.1", t0 + 4).allowed).toBe(false);
  });

  it("(d) fail-closed refusal surfaces through assertTrackLookupAllowed as rate_limited", async () => {
    resetTrackLookupGuardStoresForTests();
    const t0 = 2_000_000;
    // Fill the production module store to its cap with distinct live keys.
    for (let i = 0; i < PROD_CAP; i += 1) {
      const res = consumeTrackLookupRateLimit(`2001:db8:3::${i.toString(16)}`, { now: t0 });
      expect(res.allowed).toBe(true);
    }
    // One more distinct key inside the window: refused by the limiter, and
    // the caller-facing gate reports it with the existing rate_limited shape.
    await expect(
      assertTrackLookupAllowed({ ip: "2001:db8:4::1", now: t0 + 1, env: {} }),
    ).resolves.toEqual({ ok: false, reason: "rate_limited" });
  });
});
