"use client";

import { useState } from "react";
import { DEMO_CASE } from "@/lib/case/demo";
import { formatUSD } from "@/lib/letter/demand";
import type { DepositCase, ClaimedDeduction } from "@/lib/case/types";
import type { Adjudication } from "@/lib/adjudicate/california";
import type { DemandLetter } from "@/lib/letter/demand";

const CONFIDENCE_THRESHOLD = 0.6;

type AdjudicateResponse = {
  case: DepositCase;
  adjudication: Adjudication;
  letter: DemandLetter;
  statuteFetchedAt: string | null;
};

type SendResponse = {
  sent: boolean;
  letter: {
    id: string;
    trackingNumber: string | null;
    carrier: string | null;
    expectedDeliveryDate: string | null;
    renderUrl: string;
  };
  verification: { deliverability?: string; deliverable?: boolean; error?: string };
};

export default function Home() {
  const [depositDollars, setDepositDollars] = useState(DEMO_CASE.depositCents / 100);
  const [moveOutDate, setMoveOutDate] = useState(DEMO_CASE.moveOutDate);
  const [adj, setAdj] = useState<AdjudicateResponse | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState<SendResponse | null>(null);
  const [sc100, setSc100] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ClaimedDeduction[] | null>(null);

  const caseData = (): DepositCase => ({
    ...DEMO_CASE,
    depositCents: Math.round(depositDollars * 100),
    moveOutDate,
    deductions: extracted ?? DEMO_CASE.deductions,
  });

  async function onPhoto(file: File) {
    setBusy("extract");
    setError(null);
    setAdj(null);
    setSent(null);
    setSc100(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("could not read file"));
        r.readAsDataURL(file);
      });
      const comma = dataUrl.indexOf(",");
      const imageBase64 = dataUrl.slice(comma + 1);
      const mediaType = dataUrl.slice(5, comma).split(";")[0] || "image/png";
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? `extract failed (${res.status})`);
      setExtracted(data.deductions as ClaimedDeduction[]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function adjudicate() {
    setBusy("adjudicate");
    setError(null);
    setSent(null);
    setSc100(null);
    try {
      const res = await fetch("/api/adjudicate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case: caseData() }),
      });
      if (!res.ok) throw new Error(`adjudicate failed (${res.status})`);
      setAdj((await res.json()) as AdjudicateResponse);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    setBusy("send");
    setError(null);
    try {
      const res = await fetch("/api/letter/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case: caseData(), confirmed: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? `send failed (${res.status})`);
      setSent(data as SendResponse);
      setConfirming(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function downloadSc100() {
    setBusy("sc100");
    setError(null);
    try {
      const res = await fetch("/api/sc100", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case: caseData() }),
      });
      if (!res.ok) throw new Error(`SC-100 failed (${res.status})`);
      const fields = res.headers.get("X-SC100-Fields");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "SC-100-prepared.pdf";
      a.click();
      URL.revokeObjectURL(url);
      setSc100(`SC-100 generated with ${fields} populated fields (${blob.size} bytes).`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const e = adj?.adjudication.entitlement;

  return (
    <main className="wrap">
      <h1>Deposit Hawk</h1>
      <p className="lede">
        Your landlord kept your security deposit. We verify the statute, do the
        penalty math in code, mail a real certified letter, and hand you a
        court-ready SC-100.
      </p>

      {/* 1 — Intake */}
      <section className="card" style={{ marginBottom: 20 }}>
        <h2>1. Your situation (California)</h2>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", margin: "12px 0" }}>
          <label>
            Security deposit ($)
            <br />
            <input
              data-testid="deposit-input"
              type="number"
              value={depositDollars}
              onChange={(ev) => setDepositDollars(Number(ev.target.value))}
              style={{ padding: 8, width: 160 }}
            />
          </label>
          <label>
            Move-out date
            <br />
            <input
              data-testid="moveout-input"
              type="date"
              value={moveOutDate}
              onChange={(ev) => setMoveOutDate(ev.target.value)}
              style={{ padding: 8 }}
            />
          </label>
        </div>
        <p className="muted" style={{ margin: "8px 0" }}>
          Landlord withheld the full deposit, citing: {" "}
          {(extracted ?? DEMO_CASE.deductions)
            .map((d) => `${d.label} (${formatUSD(d.amountCents)})`)
            .join("; ")}
          . No itemized statement or refund received.
        </p>

        <div style={{ margin: "12px 0" }}>
          <label data-testid="photo-label" style={{ fontWeight: 600 }}>
            Or photograph the landlord&apos;s deduction letter (read by Claude vision):
          </label>
          <br />
          <input
            data-testid="photo-input"
            type="file"
            accept="image/*"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              if (f) onPhoto(f);
            }}
            style={{ marginTop: 6 }}
          />
          {busy === "extract" && <span className="muted"> reading letter…</span>}
        </div>

        {extracted && (
          <div data-testid="extracted" className="card" style={{ background: "#f4f6f8", margin: "12px 0" }}>
            <strong>Extracted {extracted.length} line item(s) from the photo:</strong>
            <ul style={{ margin: "8px 0 0" }}>
              {extracted.map((d, i) => (
                <li key={i}>
                  {d.label} — {formatUSD(d.amountCents)} —{" "}
                  <span className="muted">{d.category}</span>
                  {d.confidence !== undefined && d.confidence < CONFIDENCE_THRESHOLD && (
                    <strong data-testid="needs-review" style={{ color: "#8a5a00" }}>
                      {" "}
                      · needs review
                    </strong>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <button data-testid="adjudicate-btn" onClick={adjudicate} disabled={busy === "adjudicate"}>
          {busy === "adjudicate" ? "Adjudicating…" : "Adjudicate against California law"}
        </button>
      </section>

      {error && (
        <p data-testid="error" className="disclaimer" style={{ background: "#fde8e8", color: "#9b1c1c", borderColor: "#f5c2c2" }}>
          {error}
        </p>
      )}

      {/* 2 — Adjudication */}
      {adj && e && (
        <section className="card" style={{ marginBottom: 20 }}>
          <h2>2. What you're owed</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Computed by deterministic code; citations are verbatim from California
            law{adj.statuteFetchedAt ? `, fetched ${adj.statuteFetchedAt.slice(0, 10)}` : ""}.
          </p>
          <ul>
            <li>Days since move-out: <strong>{e.daysElapsed}</strong> {e.deadlineMissed ? "(past the 21-day deadline)" : "(within deadline)"}</li>
            <li>Wrongfully withheld: <strong data-testid="wrongfully-withheld">{formatUSD(e.wrongfullyWithheldCents)}</strong></li>
            <li>Statutory damages (up to 2× deposit): <strong>{formatUSD(e.statutoryDamagesMaxCents)}</strong></li>
            <li>Maximum recovery: <strong data-testid="max-recovery">{formatUSD(e.maxRecoveryCents)}</strong></li>
          </ul>

          <h3>Deduction rulings</h3>
          <ul>
            {adj.adjudication.rulings.map((r, i) => (
              <li key={i}>
                {r.deduction.label} ({formatUSD(r.deduction.amountCents)}) — <strong>{r.ruling}</strong>. {r.rationale}
              </li>
            ))}
          </ul>

          <h3>Statutory citations (verbatim)</h3>
          <div data-testid="citations">
            {adj.adjudication.citations.map((c) => (
              <p key={c.id} style={{ fontSize: "0.9rem" }}>
                <strong>Cal. Civ. Code § 1950.5{c.subdivision}</strong> — “{c.text}”
              </p>
            ))}
          </div>

          <h3>Demand letter</h3>
          <pre
            data-testid="letter-preview"
            style={{ whiteSpace: "pre-wrap", background: "#f4f6f8", padding: 16, borderRadius: 8, fontSize: "0.85rem", maxHeight: 320, overflow: "auto" }}
          >
            {adj.letter.text}
          </pre>

          <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
            {!confirming && (
              <button data-testid="send-btn" onClick={() => setConfirming(true)}>
                Send as certified mail →
              </button>
            )}
            <button data-testid="sc100-btn" onClick={downloadSc100} disabled={busy === "sc100"}>
              {busy === "sc100" ? "Generating…" : "Generate SC-100 (small claims)"}
            </button>
          </div>

          {/* Confirmation gate */}
          {confirming && !sent && (
            <div className="disclaimer" data-testid="confirm-gate" style={{ marginTop: 16 }}>
              <strong>This mails a real certified letter</strong> via USPS to {caseData().landlord.name}. This action cannot be undone.
              <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
                <button data-testid="confirm-send-btn" onClick={send} disabled={busy === "send"}>
                  {busy === "send" ? "Sending…" : "Confirm & mail it"}
                </button>
                <button onClick={() => setConfirming(false)} disabled={busy === "send"}>Cancel</button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3 — Act result */}
      {sent && (
        <section className="card" data-testid="sent-result" style={{ marginBottom: 20, borderColor: "var(--accent)" }}>
          <h2>3. Certified letter is in the mail</h2>
          <ul>
            <li>USPS tracking number: <strong data-testid="tracking-number">{sent.letter.trackingNumber}</strong></li>
            <li>Lob letter id: <code data-testid="letter-id">{sent.letter.id}</code></li>
            <li>Carrier: {sent.letter.carrier} · Expected delivery: {sent.letter.expectedDeliveryDate}</li>
            <li>Address verification: {sent.verification.deliverability ?? sent.verification.error}</li>
            <li>
              <a data-testid="render-url" href={sent.letter.renderUrl} target="_blank" rel="noreferrer">
                View the mailed PDF
              </a>{" "}
              (available shortly after sending)
            </li>
          </ul>
        </section>
      )}

      {sc100 && (
        <p data-testid="sc100-status" className="disclaimer" style={{ background: "#e8f5ee", color: "#1f6f4f", borderColor: "#bfe3cd" }}>
          {sc100}
        </p>
      )}

      <p className="disclaimer" style={{ marginTop: 24 }}>
        Deposit Hawk provides self-help document preparation with citations to
        primary legal sources. It is <strong>not legal advice</strong> and does
        not create an attorney–client relationship.
      </p>
    </main>
  );
}
