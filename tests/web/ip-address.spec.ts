import { describe, expect, it } from "vitest";
import { IpAddress } from "@/lib/security/ip-address";

/**
 * Classification battery for the IpAddress value object — the SSRF
 * guard behind the company-lookup action depends on every spelling
 * of a private address classifying as private, and no public address
 * being newly blocked. Regression coverage for Review Board finding
 * #1671 (mapped/compatible IPv6 forms and CGNAT used to pass as
 * public).
 */

const PRIVATE_IPV4 = [
  "0.0.0.0",
  "0.1.2.3",
  "10.0.0.5",
  "10.255.255.255",
  "127.0.0.1",
  "127.255.0.1",
  "172.16.0.1",
  "172.31.255.255",
  "192.168.0.1",
  "192.168.255.255",
  "169.254.169.254",
  "224.0.0.1",
  "240.0.0.1",
  "255.255.255.255",
];

// CGNAT 100.64.0.0/10 — added by the #1671 fix.
const PRIVATE_CGNAT = ["100.64.0.0", "100.64.0.1", "100.100.100.100", "100.127.255.255"];

// IPv4-mapped forms (::ffff:0:0/96), dotted spelling.
const PRIVATE_MAPPED_DOTTED = [
  "::ffff:0.0.0.0",
  "::ffff:10.0.0.5",
  "::ffff:127.0.0.1",
  "::ffff:172.16.0.1",
  "::ffff:192.168.0.1",
  "::ffff:169.254.169.254",
  "::ffff:100.64.0.1",
  "0:0:0:0:0:ffff:127.0.0.1",
];

// IPv4-mapped forms, hex spelling.
const PRIVATE_MAPPED_HEX = [
  "::ffff:7f00:1",
  "::ffff:7f00:0001",
  "::ffff:a00:5",
  "::ffff:ac10:1",
  "::ffff:c0a8:1",
  "::ffff:a9fe:a9fe",
  "::ffff:6440:1",
  "::FFFF:7F00:1",
  "0:0:0:0:0:ffff:7f00:1",
];

// IPv4-compatible forms (::/96).
const PRIVATE_COMPATIBLE = [
  "::127.0.0.1",
  "::10.0.0.5",
  "::172.16.0.1",
  "::192.168.0.1",
  "::169.254.169.254",
  "::100.64.0.1",
  "0:0:0:0:0:0:127.0.0.1",
];

// Unspecified and loopback stay private in every spelling.
const PRIVATE_UNSPECIFIED_LOOPBACK = ["::", "::1", "::0.0.0.0", "::0.0.0.1", "0:0:0:0:0:0:0:1"];

const PRIVATE_IPV6_NATIVE = [
  "::1",
  "fe80::1",
  "fe80::ffff",
  "fe90::1",
  "febf::1",
  "fc00::1",
  "fd00::1",
  "fdff::1",
];

const PUBLIC_IPV4 = [
  "8.8.8.8",
  "1.1.1.1",
  "93.184.216.34",
  "172.15.0.1",
  "172.32.0.1",
  "192.167.0.1",
  "169.253.0.1",
  "223.255.255.255",
  // CGNAT boundaries: just outside 100.64.0.0/10 on both sides.
  "100.63.255.255",
  "100.128.0.0",
];

const PUBLIC_MAPPED = [
  "::ffff:8.8.8.8",
  "::ffff:808:808",
  "::ffff:100.63.255.255",
  "::ffff:100.128.0.0",
  "::ffff:172.32.0.1",
  "0:0:0:0:0:ffff:808:808",
];

const PUBLIC_COMPATIBLE = ["::8.8.8.8"];

const PUBLIC_IPV6_NATIVE = ["2606:4700:4700::1111", "2001:4860:4860::8888", "fe00::1", "fec0::1"];

const NOT_ADDRESSES = ["", "not-an-ip", "1.2.3", "1.2.3.4.5", "1.2.3.256", "gggg::1", "example.com"];

describe("IpAddress", () => {
  it.each([
    ...PRIVATE_IPV4,
    ...PRIVATE_CGNAT,
    ...PRIVATE_MAPPED_DOTTED,
    ...PRIVATE_MAPPED_HEX,
    ...PRIVATE_COMPATIBLE,
    ...PRIVATE_UNSPECIFIED_LOOPBACK,
    ...PRIVATE_IPV6_NATIVE,
  ])("classifies %s as private", (raw) => {
    expect(IpAddress.parse(raw)?.isPrivate()).toBe(true);
  });

  it.each([...PUBLIC_IPV4, ...PUBLIC_MAPPED, ...PUBLIC_COMPATIBLE, ...PUBLIC_IPV6_NATIVE])(
    "classifies %s as public",
    (raw) => {
      expect(IpAddress.parse(raw)?.isPrivate()).toBe(false);
    },
  );

  it.each(NOT_ADDRESSES)("refuses to parse %s as an address", (raw) => {
    expect(IpAddress.parse(raw)).toBeNull();
  });

  it("is immutable once parsed", () => {
    const parsed = IpAddress.parse("::ffff:127.0.0.1");
    expect(parsed).not.toBeNull();
    expect(Object.isFrozen(parsed)).toBe(true);
  });
});
