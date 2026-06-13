import { adjudicate } from "@/lib/adjudicate/california";
import { buildSc100Values } from "@/lib/sc100/fields";
import { fillSc100 } from "@/lib/sc100/pdf";
import { loadSc100Source } from "@/lib/sc100/source";
import { DEMO_CASE } from "@/lib/case/demo";
import type { DepositCase } from "@/lib/case/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { case?: DepositCase };
  const c = body.case ?? DEMO_CASE;
  const adj = adjudicate(c);
  const values = buildSc100Values(c, adj);

  try {
    const filled = await fillSc100(values, loadSc100Source());
    // Uint8Array is a valid body at runtime; cast around a TS lib-dom/node mismatch.
    return new Response(filled as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="SC-100-prepared.pdf"',
        "X-SC100-Fields": String(Object.keys(values).length),
      },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
