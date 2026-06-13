/**
 * Claude-vision extraction of a landlord's security-deposit deduction letter.
 * Uses the Anthropic SDK with a FORCED tool call (tool_choice) so the model must
 * return structured line items — no free-text JSON parsing. The model only
 * PROPOSES a category and a confidence; the deterministic adjudication layer
 * decides lawful/unlawful, and any item below the confidence threshold is routed
 * to "needs review" (never auto-guessed into a legal claim).
 */
import Anthropic from "@anthropic-ai/sdk";
import type { ClaimedDeduction, DeductionCategory } from "../case/types";

// Per the claude-api reference: default to claude-opus-4-8 (vision-capable).
export const EXTRACT_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

export const VALID_CATEGORIES: DeductionCategory[] = [
  "unpaid_rent",
  "damage_beyond_wear",
  "cleaning_to_movein",
  "normal_wear",
  "routine_repaint",
  "upgrade_improvement",
  "unspecified",
];

export const EXTRACT_TOOL = {
  name: "report_deductions",
  description:
    "Report every individual deduction/charge the landlord listed against the security deposit.",
  input_schema: {
    type: "object" as const,
    properties: {
      lineItems: {
        type: "array",
        description: "One entry per individual charge/deduction. Do NOT include the deposit total itself.",
        items: {
          type: "object",
          properties: {
            label: { type: "string", description: "The charge as written on the letter." },
            amountDollars: { type: "number", description: "Dollar amount of this charge." },
            category: {
              type: "string",
              enum: VALID_CATEGORIES,
              description:
                "Best-fit category. Use unspecified if the charge is vague, illegible, or doesn't fit.",
            },
            confidence: {
              type: "number",
              description: "0..1 confidence in this line item (label, amount, and category).",
            },
          },
          required: ["label", "amountDollars", "category", "confidence"],
        },
      },
    },
    required: ["lineItems"],
  },
};

const PROMPT = `You are reading a photograph or scan of a letter a landlord sent a tenant itemizing deductions from a security deposit.

Extract EACH individual deduction/charge as a separate line item: the label as written, the dollar amount, a best-fit category, and your confidence (0..1).

Rules:
- Extract only the individual charges/deductions. Do NOT emit the total security deposit amount as a line item.
- If a charge's amount or meaning is unclear or illegible, still include it but set a LOW confidence (< 0.5) and category "unspecified". Never invent an amount you cannot read.
- Categories: unpaid_rent; damage_beyond_wear (damage beyond ordinary wear and tear); cleaning_to_movein (cleaning to move-in condition); normal_wear (ordinary wear and tear); routine_repaint (routine repainting from ordinary wear); upgrade_improvement (upgrades/improvements, not tenant-caused damage); unspecified.
- Call the report_deductions tool exactly once with all line items.`;

export type ExtractResult = {
  deductions: ClaimedDeduction[];
  model: string;
};

/** PURE: map the model's tool input to validated ClaimedDeductions. Drops items
 * with no label or a non-positive amount; clamps confidence to [0,1]; coerces
 * any unknown category to "unspecified". Unit-tested offline. */
export function mapExtraction(input: unknown): ClaimedDeduction[] {
  const items = (input as { lineItems?: unknown })?.lineItems;
  if (!Array.isArray(items)) return [];
  const out: ClaimedDeduction[] = [];
  for (const raw of items) {
    const it = raw as Record<string, unknown>;
    const label = typeof it.label === "string" ? it.label.trim() : "";
    const amountDollars = Number(it.amountDollars);
    if (!label || !Number.isFinite(amountDollars) || amountDollars <= 0) continue;
    const category = VALID_CATEGORIES.includes(it.category as DeductionCategory)
      ? (it.category as DeductionCategory)
      : "unspecified";
    let confidence = Number(it.confidence);
    if (!Number.isFinite(confidence)) confidence = 0;
    confidence = Math.min(1, Math.max(0, confidence));
    out.push({ label, amountCents: Math.round(amountDollars * 100), category, confidence });
  }
  return out;
}

export async function extractDeductions(
  base64: string,
  mediaType: string
): Promise<ExtractResult> {
  const client = new Anthropic();
  const res = await client.messages.create({
    model: EXTRACT_MODEL,
    max_tokens: 2048,
    tools: [EXTRACT_TOOL],
    tool_choice: { type: "tool", name: EXTRACT_TOOL.name },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType as "image/png" | "image/jpeg" | "image/webp" | "image/gif",
              data: base64,
            },
          },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });
  const toolUse = res.content.find((b) => b.type === "tool_use");
  const deductions =
    toolUse && toolUse.type === "tool_use" ? mapExtraction(toolUse.input) : [];
  return { deductions, model: EXTRACT_MODEL };
}
