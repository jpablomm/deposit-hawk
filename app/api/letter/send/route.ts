import { NextResponse } from "next/server";
import { adjudicate } from "@/lib/adjudicate/california";
import { buildDemandLetter } from "@/lib/letter/demand";
import { renderLetterHtml } from "@/lib/letter/html";
import { createCertifiedLetter, verifyAddress } from "@/lib/lob/client";
import { DEMO_CASE } from "@/lib/case/demo";
import type { DepositCase } from "@/lib/case/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    case?: DepositCase;
    confirmed?: boolean;
  };

  // Human confirmation gate — enforced on the server, not just the UI.
  if (body.confirmed !== true) {
    return NextResponse.json(
      { error: "Confirmation required before mailing a real certified letter." },
      { status: 400 }
    );
  }

  const c = body.case ?? DEMO_CASE;
  const adj = adjudicate(c);
  const letter = buildDemandLetter(c, adj);
  const html = renderLetterHtml(letter.subject, letter.text);

  // Verify the actual recipient address (honest result; test keys can't verify
  // real addresses, so this reads "undeliverable" until the live key is used).
  let verification: { deliverability: string; deliverable: boolean } | { error: string };
  try {
    const v = await verifyAddress({
      primary_line: c.landlord.line1,
      city: c.landlord.city,
      state: c.landlord.state,
      zip_code: c.landlord.zip,
    });
    verification = { deliverability: v.deliverability, deliverable: v.deliverable };
  } catch (e) {
    verification = { error: (e as Error).message };
  }

  try {
    const created = await createCertifiedLetter({
      to: c.landlord,
      from: c.tenant,
      html,
      description: "Deposit Hawk demand letter",
    });
    return NextResponse.json({
      sent: true,
      letter: {
        id: created.id,
        trackingNumber: created.trackingNumber,
        carrier: created.carrier,
        expectedDeliveryDate: created.expectedDeliveryDate,
        renderUrl: created.url,
      },
      verification,
      demandCents: letter.demandCents,
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
