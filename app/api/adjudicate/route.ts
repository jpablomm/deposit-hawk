import { NextResponse } from "next/server";
import { adjudicate } from "@/lib/adjudicate/california";
import { buildDemandLetter } from "@/lib/letter/demand";
import { DEMO_CASE } from "@/lib/case/demo";
import { loadSnapshot } from "@/lib/statute/snapshot";
import type { DepositCase } from "@/lib/case/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { case?: DepositCase };
  const c = body.case ?? DEMO_CASE;
  const adjudication = adjudicate(c);
  const letter = buildDemandLetter(c, adjudication);

  let statuteFetchedAt: string | null = null;
  try {
    statuteFetchedAt = loadSnapshot().fetchedAt;
  } catch {
    statuteFetchedAt = null;
  }

  return NextResponse.json({ case: c, adjudication, letter, statuteFetchedAt });
}
