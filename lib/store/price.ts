/**
 * Price — the store's money value object (build plan, Decision A).
 *
 * A selling price is integer centavos in PHP, never a float: formatting is
 * derived from the integer parts, so a price can never drift by rounding.
 * Every price rendering on a store surface goes through this object (via
 * PriceBlock from Slice 2 on), so formatting cannot drift between card,
 * template, and cart.
 */
export class Price {
  readonly centavos: number;
  readonly currency = "PHP" as const;

  private constructor(centavos: number) {
    if (!Number.isInteger(centavos) || centavos < 0 || centavos > Number.MAX_SAFE_INTEGER) {
      throw new Error(`Price centavos must be a non-negative integer, got ${centavos}`);
    }
    this.centavos = centavos;
    Object.freeze(this);
  }

  static fromCentavos(centavos: number): Price {
    return new Price(centavos);
  }

  /** "₱1,234.50" — pesos grouped en-PH, remainder padded to two digits. */
  format(): string {
    const pesos = Math.trunc(this.centavos / 100);
    const remainder = this.centavos - pesos * 100;
    const grouped = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 }).format(pesos);
    return `₱${grouped}.${String(remainder).padStart(2, "0")}`;
  }

  equals(other: Price): boolean {
    return this.centavos === other.centavos && this.currency === other.currency;
  }
}
