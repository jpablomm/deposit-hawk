import type { DepositCase } from "./types";

/**
 * Canonical California demo: $2,000 deposit, tenant moved out, landlord blew the
 * 21-day deadline and withheld the entire deposit on bogus "ordinary wear"
 * grounds. Used as the UI default, in tests, and by the e2e gate. Addresses are
 * real, deliverable US addresses so Lob verification passes in test mode (the
 * live demo swaps in the user's own controlled address).
 */
export const DEMO_CASE: DepositCase = {
  state: "CA",
  tenant: {
    name: "Alex Tenant",
    line1: "1600 Amphitheatre Pkwy",
    city: "Mountain View",
    state: "CA",
    zip: "94043",
    phone: "650-555-0142",
    email: "alex.tenant@example.com",
  },
  filingCounty: "Santa Clara",
  landlord: {
    name: "Pacific Property Management",
    line1: "1 Dr Carlton B Goodlett Pl",
    city: "San Francisco",
    state: "CA",
    zip: "94102",
  },
  depositCents: 200_000,
  moveOutDate: "2026-05-01",
  responseDate: null,
  asOfDate: "2026-06-13",
  amountReturnedCents: 0,
  deductions: [
    { label: "Repainting due to normal fading", amountCents: 120_000, category: "routine_repaint" },
    { label: "Nail holes and scuffs (ordinary wear)", amountCents: 50_000, category: "normal_wear" },
    { label: "Carpet upgrade to laminate", amountCents: 30_000, category: "upgrade_improvement" },
  ],
};
