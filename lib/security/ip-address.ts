/**
 * IpAddress — an immutable IP-address value object.
 *
 * Parses a raw address string once at construction and answers its
 * own classification. Parsing is a real byte-level parse (an
 * inet-pton-style expansion), never string prefixes, so spellings
 * cannot drift apart: IPv4-mapped (`::ffff:0:0/96`) and
 * IPv4-compatible (`::/96`) forms are normalised to their embedded
 * IPv4 at parse time and classified by the IPv4 table.
 *
 * This object owns the private/public table behind the SSRF guard
 * in the company-lookup action (Review Board finding #1671): every
 * resolved address must classify as public before the server fetches
 * a visitor-supplied host.
 */

type Ipv4Bytes = readonly [number, number, number, number];

function parseIpv4Bytes(text: string): Ipv4Bytes | null {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  const bytes: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    bytes.push(value);
  }
  return [bytes[0], bytes[1], bytes[2], bytes[3]];
}

function parseIpv6Bytes(text: string): Uint8Array | null {
  let rest = text.toLowerCase();

  // An embedded dotted-quad tail ("::ffff:127.0.0.1") carries the
  // last 32 bits; rewrite it as two hex groups and parse uniformly.
  if (rest.includes(".")) {
    const lastColon = rest.lastIndexOf(":");
    if (lastColon < 0) return null;
    const tail = parseIpv4Bytes(rest.slice(lastColon + 1));
    if (!tail) return null;
    const hi = ((tail[0] << 8) | tail[1]).toString(16);
    const lo = ((tail[2] << 8) | tail[3]).toString(16);
    rest = `${rest.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const parseGroups = (chunk: string): number[] | null => {
    if (chunk === "") return [];
    const groups: number[] = [];
    for (const group of chunk.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      groups.push(parseInt(group, 16));
    }
    return groups;
  };

  const halves = rest.split("::");
  if (halves.length > 2) return null;
  let groups: number[];
  if (halves.length === 2) {
    const head = parseGroups(halves[0]);
    const tail = parseGroups(halves[1]);
    if (!head || !tail) return null;
    const compressed = 8 - head.length - tail.length;
    if (compressed < 1) return null;
    groups = [...head, ...new Array<number>(compressed).fill(0), ...tail];
  } else {
    const all = parseGroups(rest);
    if (!all || all.length !== 8) return null;
    groups = all;
  }

  const bytes = new Uint8Array(16);
  groups.forEach((group, index) => {
    bytes[index * 2] = group >> 8;
    bytes[index * 2 + 1] = group & 0xff;
  });
  return bytes;
}

/**
 * The IPv4 private table. Every range here was already classified
 * private by the guard this object replaces, plus CGNAT
 * 100.64.0.0/10, which the #1671 fix adds.
 */
function ipv4IsPrivate([a, b]: Ipv4Bytes): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    a >= 224
  );
}

function ipv6IsPrivate(bytes: Uint8Array): boolean {
  const leadingZeroes = (count: number): boolean => {
    for (let i = 0; i < count; i++) if (bytes[i] !== 0) return false;
    return true;
  };
  // IPv4-mapped ::ffff:0:0/96 — classify by the embedded IPv4.
  if (leadingZeroes(10) && bytes[10] === 0xff && bytes[11] === 0xff) {
    return ipv4IsPrivate([bytes[12], bytes[13], bytes[14], bytes[15]]);
  }
  // IPv4-compatible ::/96 (also covers "::" and "::1") — same rule.
  if (leadingZeroes(12)) {
    return ipv4IsPrivate([bytes[12], bytes[13], bytes[14], bytes[15]]);
  }
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return true; // fe80::/10 link-local
  if ((bytes[0] & 0xfe) === 0xfc) return true; // fc00::/7 unique local
  return false;
}

export class IpAddress {
  private constructor(
    private readonly ipv4: Ipv4Bytes | null,
    private readonly ipv6: Uint8Array | null,
  ) {
    Object.freeze(this);
  }

  /** Parse a raw address literal; null when it is not one. */
  static parse(raw: string): IpAddress | null {
    if (typeof raw !== "string" || raw.length === 0) return null;
    if (raw.includes(":")) {
      const bytes = parseIpv6Bytes(raw);
      return bytes ? new IpAddress(null, bytes) : null;
    }
    const bytes = parseIpv4Bytes(raw);
    return bytes ? new IpAddress(bytes, null) : null;
  }

  /** True when the address is private, loopback, link-local or otherwise non-public. */
  isPrivate(): boolean {
    if (this.ipv4) return ipv4IsPrivate(this.ipv4);
    if (this.ipv6) return ipv6IsPrivate(this.ipv6);
    return true;
  }
}
