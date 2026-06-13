import { NextResponse } from "next/server";
import { extractDeductions } from "@/lib/vision/extract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    imageBase64?: string;
    mediaType?: string;
  };
  if (!body.imageBase64) {
    return NextResponse.json({ error: "imageBase64 is required" }, { status: 400 });
  }
  try {
    const { deductions, model } = await extractDeductions(
      body.imageBase64,
      body.mediaType ?? "image/png"
    );
    return NextResponse.json({ deductions, model, count: deductions.length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
