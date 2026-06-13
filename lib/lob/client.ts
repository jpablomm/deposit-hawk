/**
 * Lob client — address verification + certified-letter creation. Server-side
 * only (uses the secret test key). Built against Lob's real test-mode behavior,
 * confirmed by probe:
 *  - US Verifications: test keys DO NOT verify real addresses; they simulate from
 *    the documented inputs (primary_line "deliverable" + zip "11111"). Real
 *    verification happens with the live key on demo day.
 *  - Letters: require use_type "operational"; certified mail returns a USPS
 *    tracking_number; the rendered PDF url becomes reachable a few seconds later.
 */
import type { Address } from "../case/types";

const LOB_BASE = "https://api.lob.com/v1";

function authHeader(): string {
  const key = process.env.LOB_TEST_KEY;
  if (!key) throw new Error("LOB_TEST_KEY is not set");
  return "Basic " + Buffer.from(key + ":").toString("base64");
}

function addrToLob(a: Address) {
  return {
    name: a.name,
    address_line1: a.line1,
    address_line2: a.line2,
    address_city: a.city,
    address_state: a.state,
    address_zip: a.zip,
  };
}

export type VerificationResult = {
  id: string;
  deliverability: string;
  deliverable: boolean;
  primaryLine: string;
  lastLine: string;
};

export type VerifyInput = {
  primary_line: string;
  secondary_line?: string;
  city?: string;
  state?: string;
  zip_code: string;
};

export async function verifyAddress(input: VerifyInput): Promise<VerificationResult> {
  const res = await fetch(`${LOB_BASE}/us_verifications`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(`Lob verify ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  }
  const deliverability = String(data.deliverability ?? "");
  return {
    id: String(data.id ?? ""),
    deliverability,
    deliverable: deliverability.startsWith("deliverable"),
    primaryLine: String(data.primary_line ?? ""),
    lastLine: String(data.last_line ?? ""),
  };
}

/** Lob's documented test-mode inputs that simulate a deliverable verification. */
export const LOB_TEST_DELIVERABLE: VerifyInput = {
  primary_line: "deliverable",
  city: "San Francisco",
  state: "CA",
  zip_code: "11111",
};

export type CreatedLetter = {
  id: string;
  trackingNumber: string | null;
  carrier: string | null;
  url: string;
  expectedDeliveryDate: string | null;
  sendDate: string | null;
};

export async function createCertifiedLetter(params: {
  to: Address;
  from: Address;
  html: string;
  description?: string;
}): Promise<CreatedLetter> {
  const res = await fetch(`${LOB_BASE}/letters`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      to: addrToLob(params.to),
      from: addrToLob(params.from),
      file: params.html,
      color: false,
      extra_service: "certified",
      use_type: "operational",
      description: params.description ?? "Deposit Hawk demand letter",
    }),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const err = (data.error as { message?: string })?.message ?? JSON.stringify(data);
    throw new Error(`Lob letters ${res.status}: ${String(err).slice(0, 300)}`);
  }
  return {
    id: String(data.id ?? ""),
    trackingNumber: (data.tracking_number as string) ?? null,
    carrier: (data.carrier as string) ?? null,
    url: String(data.url ?? ""),
    expectedDeliveryDate: (data.expected_delivery_date as string) ?? null,
    sendDate: (data.send_date as string) ?? null,
  };
}

export type PdfCheck = {
  ok: boolean;
  status: number;
  contentType: string | null;
  bytes: number;
  isPdf: boolean;
};

/** The rendered PDF url is signed but takes a few seconds to materialize; poll. */
export async function fetchRenderedPdf(
  url: string,
  attempts = 10,
  delayMs = 1500
): Promise<PdfCheck> {
  let last: PdfCheck = { ok: false, status: 0, contentType: null, bytes: 0, isPdf: false };
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const isPdf = buf.subarray(0, 5).toString("latin1").startsWith("%PDF");
    last = {
      ok: res.ok,
      status: res.status,
      contentType: res.headers.get("content-type"),
      bytes: buf.length,
      isPdf,
    };
    if (res.ok && isPdf) return last;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return last;
}
