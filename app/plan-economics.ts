// Paid plan economics guardrail. Pure constants and math, no imports,
// so tests can prove every allowance stays inside plan revenue before
// any price, allowance, model, or copy change ships.
//
// Planning assumptions, deliberately conservative for a small budget:
// - Standard Seedream render: US$0.04 a design. Expensive Bria and
//   Nano Banana Pro paths are off by default and are not plan costs.
// - Detection allowance: US$0.02 a design. This is a planning buffer
//   for number marking and retries, not a quoted provider price.
// - Exchange rate: US$1 = CA$1.40.
// - Stripe Canada card fee planning rate: 2.9 percent plus CA$0.30 a
//   charge. Yearly fees are spread over 12 monthly allowances.
// - Tax buffer: 15 percent of gross plan revenue held back. This is a
//   safety reserve, not tax advice and not a promise about tax owed.
// - Safety ceiling: maximum render plus detection cost may use at most
//   55 percent of revenue left after the tax buffer and Stripe fee.
//   The rest must cover hosting, support, refunds, failed payments,
//   exchange movement, and profit.
//
// Result at full allowance use:
// - Gold monthly CA$25, 100 designs: CA$8.40 variable cost against
//   CA$20.23 after tax buffer and Stripe fee, about 41.5 percent.
// - Gold yearly CA$249, 100 a month: CA$8.40 against CA$17.01 a
//   month, about 49.4 percent. Gold stays at 100.
// - Premium monthly CA$45, 200 designs: CA$16.80 against CA$36.65,
//   about 45.8 percent.
// - Premium yearly CA$449, 200 a month: CA$16.80 against CA$30.69 a
//   month, about 54.7 percent. Premium at 300 would cost CA$25.20,
//   about 82.1 percent of the yearly net figure, so 200 is the safe
//   round allowance at the current price.

export const PLAN_ECONOMICS = {
  renderUsdPerDesign: 0.04,
  detectionAllowanceUsdPerDesign: 0.02,
  usdToCad: 1.4,
  stripePercent: 0.029,
  stripeFixedCad: 0.3,
  taxBufferPercent: 0.15,
  maxVariableCostShareOfNetRevenue: 0.55,
  pricesCad: {
    gold: { monthly: 25, yearly: 249 },
    premium: { monthly: 45, yearly: 449 },
  },
} as const;

export type PaidPlanName = keyof typeof PLAN_ECONOMICS.pricesCad;
export type BillingPeriod = "monthly" | "yearly";

export function variableCostCadPerDesign(): number {
  return (
    (PLAN_ECONOMICS.renderUsdPerDesign +
      PLAN_ECONOMICS.detectionAllowanceUsdPerDesign) *
    PLAN_ECONOMICS.usdToCad
  );
}

export function monthlyPlanEconomics(input: {
  plan: PaidPlanName;
  billing: BillingPeriod;
  designsPerMonth: number;
}) {
  const chargeCad = PLAN_ECONOMICS.pricesCad[input.plan][input.billing];
  const months = input.billing === "yearly" ? 12 : 1;
  const grossMonthlyRevenueCad = chargeCad / months;
  const taxBufferCad = grossMonthlyRevenueCad * PLAN_ECONOMICS.taxBufferPercent;
  const stripeFeeCad =
    (chargeCad * PLAN_ECONOMICS.stripePercent + PLAN_ECONOMICS.stripeFixedCad) /
    months;
  const netMonthlyRevenueCad =
    grossMonthlyRevenueCad - taxBufferCad - stripeFeeCad;
  const maxVariableCostCad =
    input.designsPerMonth * variableCostCadPerDesign();
  return {
    grossMonthlyRevenueCad,
    taxBufferCad,
    stripeFeeCad,
    netMonthlyRevenueCad,
    maxVariableCostCad,
    variableCostShareOfNetRevenue:
      maxVariableCostCad / netMonthlyRevenueCad,
    contributionAfterVariableCostCad:
      netMonthlyRevenueCad - maxVariableCostCad,
  };
}
