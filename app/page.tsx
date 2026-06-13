"use client";

import { useRef, useState } from "react";
import { DEMO_CASE } from "@/lib/case/demo";
import { formatUSD } from "@/lib/letter/demand";
import type { DepositCase, ClaimedDeduction } from "@/lib/case/types";
import type { Adjudication } from "@/lib/adjudicate/california";
import type { DemandLetter } from "@/lib/letter/demand";

const CONFIDENCE_THRESHOLD = 0.6;

type Lang = "es" | "en";
type Step = "landing" | "intake" | "reading" | "verdict" | "letter" | "sent";

/** UI chrome only — legal content (citations, letter, rulings, numbers) is bound
 * from the API, never hardcoded. Copy ported from the Claude Design handoff. */
const COPY = {
  es: {
    tag: "Recuperación de depósitos",
    back: "Atrás",
    lEyebrow: "Tu dinero, de vuelta",
    lTitle: "Recupera tu depósito",
    lSub: "Tu arrendador retuvo tu depósito. Leemos su carta, probamos lo que dice la ley y enviamos una carta de demanda certificada — por ti.",
    lCta: "Empezar",
    lTrust: "Sin abogados · Sin costos sorpresa · 10 minutos",
    lDiscTitle: "Preparación de documentos de autoayuda",
    lDiscBody:
      "Te ayudamos a preparar tus propios documentos legales. No somos un bufete y esto no es asesoría legal.",
    iStep: "Paso 1 de 3",
    iTitle: "Sube la carta de tu arrendador",
    iSub: "Toma una foto de la carta de deducciones. Leeremos cada línea por ti.",
    iCapture: "Tomar foto",
    iCaptureSub: "o sube un archivo · PDF, JPG",
    iDetailsTitle: "Solo unos datos",
    iDeposit: "Monto del depósito",
    iMoveout: "Fecha de mudanza",
    moRel: (d: number) =>
      d === 0 ? "hoy" : d === 1 ? "hace 1 día" : d < 0 ? `en ${-d} días` : `hace ${d} días`,
    iState: "Estado",
    iCta: "Analizar mi carta",
    rStep: "Paso 2 de 3",
    rTitle: "Leyendo tu carta",
    rScanSub: "Extrayendo cada deducción, línea por línea…",
    rDoneTitle: "Esto fue lo que encontramos",
    rDoneSub: "Confirma cualquier línea marcada antes de continuar.",
    rExtracted: "Extraído",
    rNeedsReview: "Necesita revisión",
    rConfirmed: "Confirmado",
    rConfirm: "Confirmar revisión",
    rTotalLabel: "Total retenido por el arrendador",
    rCta: "Ver veredicto",
    rCtaLocked: "Confirma la línea marcada para continuar",
    vStep: "Paso 3 de 3",
    vEyebrow: "Veredicto",
    vOwed: "Te deben hasta",
    withheld: "retenido",
    plusStatutory: "+ hasta",
    statutory: "en daños",
    vUpToNote:
      "“Hasta el doble del depósito” en daños por mala fe, a criterio del tribunal.",
    vBasis: "Conforme a",
    vClaims: "Cada deducción, revisada",
    vNotDeductible: "No deducible",
    lawfulBadge: "Permitida",
    lawHeading: "Lo que dice la ley (verbatim)",
    vDeadlineTag: "El factor decisivo",
    vDeadlineTitleMissed: "Se pasaron del plazo de 21 días",
    vDeadlineTitleOk: "Dentro del plazo de 21 días",
    vDeadlineBody: (d: number) =>
      `El arrendador tenía 21 días para enviar un estado detallado tras la mudanza; han pasado ${d} días.`,
    vDeadlineResult:
      "Al retener en mala fe, el arrendador pierde el derecho a quedarse con tu depósito (§ 1950.5(h)(7)).",
    vDays: "días",
    vDeadlineWord: "plazo",
    vArrived: "transcurridos",
    vLate: "tarde",
    vCta: "Preparar carta de demanda",
    leStep: "Revisar y enviar",
    leTitle: "Tu carta de demanda",
    leSub: "Léela con calma. Las citas legales ya están incluidas.",
    leAmountDemanded: "Monto exigido",
    leGateTitle: "Antes de enviar",
    leGateNote:
      "Esto envía una carta certificada física real por USPS. No se puede deshacer una vez enviada.",
    leCta: "Revisar y enviar carta certificada",
    leSending: "Enviando…",
    leConfirm: "Confirmar y enviar",
    leCancel: "Cancelar",
    leDisc: "No es asesoría legal · preparación de documentos de autoayuda.",
    sTitle: "Tu carta va en camino",
    sSub: "Enviada por USPS Certified Mail® con número de rastreo real.",
    sReceipt: "USPS Certified Mail®",
    sTracking: "NÚMERO DE RASTREO USPS",
    sLobId: "ID de carta (Lob)",
    sCarrier: "Transportista",
    sEta: "Entrega estimada",
    sVerification: "Verificación de dirección",
    sViewPdf: "Ver el PDF enviado",
    sTlSent: "Enviada · certificada",
    sTlTransit: "En tránsito (USPS)",
    sTlDelivered: "Entregada",
    sNextTitle: "Tu formulario para corte menor",
    sNextSub: "Si no pagan, presenta el SC-100. Ya lo llenamos con los datos de tu caso.",
    sc100Cta: "Generar paquete SC-100",
    sc100Gen: "Generando…",
    sc100Done: (n: string, kb: number) => `SC-100 lista · ${n} campos · ${kb} KB`,
  },
  en: {
    tag: "Deposit recovery",
    back: "Back",
    lEyebrow: "Your money, back",
    lTitle: "Recover your deposit",
    lSub: "Your landlord kept your deposit. We read their letter, prove what the law actually allows, and mail a certified demand letter — for you.",
    lCta: "Get started",
    lTrust: "No lawyers · No surprise fees · 10 minutes",
    lDiscTitle: "Self-help document preparation",
    lDiscBody:
      "We help you prepare your own legal documents. We are not a law firm and this is not legal advice.",
    iStep: "Step 1 of 3",
    iTitle: "Upload your landlord's letter",
    iSub: "Snap a photo of the deduction letter. We'll read every line for you.",
    iCapture: "Take a photo",
    iCaptureSub: "or upload a file · PDF, JPG",
    iDetailsTitle: "Just a few details",
    iDeposit: "Deposit amount",
    iMoveout: "Move-out date",
    moRel: (d: number) =>
      d === 0 ? "today" : d === 1 ? "1 day ago" : d < 0 ? `in ${-d} days` : `${d} days ago`,
    iState: "State",
    iCta: "Analyze my letter",
    rStep: "Step 2 of 3",
    rTitle: "Reading your letter",
    rScanSub: "Pulling out each deduction, line by line…",
    rDoneTitle: "Here's what we found",
    rDoneSub: "Confirm any flagged line before continuing.",
    rExtracted: "Extracted",
    rNeedsReview: "Needs review",
    rConfirmed: "Confirmed",
    rConfirm: "Confirm review",
    rTotalLabel: "Total withheld by landlord",
    rCta: "See the verdict",
    rCtaLocked: "Confirm the flagged line to continue",
    vStep: "Step 3 of 3",
    vEyebrow: "Verdict",
    vOwed: "You're owed up to",
    withheld: "withheld",
    plusStatutory: "+ up to",
    statutory: "in damages",
    vUpToNote:
      "“Up to twice the deposit” in bad-faith statutory damages, at the court's discretion.",
    vBasis: "Under",
    vClaims: "Every deduction, reviewed",
    vNotDeductible: "Not deductible",
    lawfulBadge: "Permitted",
    lawHeading: "What the law says (verbatim)",
    vDeadlineTag: "The deciding factor",
    vDeadlineTitleMissed: "They missed the 21-day deadline",
    vDeadlineTitleOk: "Within the 21-day deadline",
    vDeadlineBody: (d: number) =>
      `A landlord has 21 days after move-out to send an itemized statement; ${d} days have elapsed.`,
    vDeadlineResult:
      "By retaining in bad faith, the landlord forfeits the right to keep your deposit (§ 1950.5(h)(7)).",
    vDays: "days",
    vDeadlineWord: "deadline",
    vArrived: "elapsed",
    vLate: "late",
    vCta: "Prepare demand letter",
    leStep: "Review & send",
    leTitle: "Your demand letter",
    leSub: "Read it over. The legal citations are already included.",
    leAmountDemanded: "Amount demanded",
    leGateTitle: "Before you send",
    leGateNote:
      "This mails a real physical certified letter via USPS. It cannot be undone once sent.",
    leCta: "Review & send certified letter",
    leSending: "Sending…",
    leConfirm: "Confirm & send",
    leCancel: "Cancel",
    leDisc: "Not legal advice · self-help document preparation.",
    sTitle: "Your letter is on its way",
    sSub: "Sent via USPS Certified Mail® with a real tracking number.",
    sReceipt: "USPS Certified Mail®",
    sTracking: "USPS TRACKING NUMBER",
    sLobId: "Letter id (Lob)",
    sCarrier: "Carrier",
    sEta: "Expected delivery",
    sVerification: "Address verification",
    sViewPdf: "View the mailed PDF",
    sTlSent: "Sent · certified",
    sTlTransit: "In transit (USPS)",
    sTlDelivered: "Delivered",
    sNextTitle: "Your small-claims form",
    sNextSub: "If they don't pay, file the SC-100. We've already filled it in with your case.",
    sc100Cta: "Generate SC-100 packet",
    sc100Gen: "Generating…",
    sc100Done: (n: string, kb: number) => `SC-100 ready · ${n} fields · ${kb} KB`,
  },
} as const;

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

const Ico = {
  arrow: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="18" y2="12" /><polyline points="12 6 18 12 12 18" /></svg>
  ),
  backChevron: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
  ),
  x: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
  ),
  lock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
  ),
  camera: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="3" /><circle cx="12" cy="13.5" r="3.6" /><rect x="8" y="4" width="8" height="4" rx="1.2" /></svg>
  ),
  doc: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="18" rx="2" /><line x1="9" y1="9" x2="15" y2="9" /><line x1="9" y1="13" x2="15" y2="13" /></svg>
  ),
};

/** Downscale + re-encode a photo client-side before upload (serverless body
 * limit; also Claude vision's OCR sweet spot). Honors EXIF orientation. */
async function prepareImage(
  file: File
): Promise<{ imageBase64: string; mediaType: string }> {
  const MAX_EDGE = 1600;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    let quality = 0.85;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length > 3_500_000 && quality > 0.4) {
      quality -= 0.15;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    return { imageBase64: dataUrl.split(",")[1], mediaType: "image/jpeg" };
  } catch {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("could not read file"));
      r.readAsDataURL(file);
    });
    const comma = dataUrl.indexOf(",");
    return {
      imageBase64: dataUrl.slice(comma + 1),
      mediaType: dataUrl.slice(5, comma).split(";")[0] || "image/png",
    };
  }
}

/** Whole calendar days from ISO date `a` to ISO date `b` (b − a), or null if
 * either is unparseable. Used for the human-readable "N days ago" intake hint,
 * referenced to the same as-of date the adjudication engine uses. */
function daysBetween(a: string, b: string): number | null {
  const pa = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a);
  const pb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b);
  if (!pa || !pb) return null;
  const ua = Date.UTC(+pa[1], +pa[2] - 1, +pa[3]);
  const ub = Date.UTC(+pb[1], +pb[2] - 1, +pb[3]);
  return Math.round((ub - ua) / 86_400_000);
}

const CARD = "rounded-[24px] bg-paper border border-line shadow-card p-6 flex flex-col gap-4";
const PRIMARY =
  "flex items-center justify-center gap-2 w-full h-14 rounded-[15px] bg-pine text-[#F4F1E9] font-semibold text-[16px] shadow-btn hover:bg-pine-dark disabled:bg-[#DBDED6] disabled:text-[#9DA89E] disabled:shadow-none transition-colors";

export default function Home() {
  const [lang, setLang] = useState<Lang>("es");
  const t = COPY[lang];

  const [step, setStep] = useState<Step>("landing");
  const [history, setHistory] = useState<Step[]>([]);
  const [depositDollars, setDepositDollars] = useState(DEMO_CASE.depositCents / 100);
  const [moveOutDate, setMoveOutDate] = useState(DEMO_CASE.moveOutDate);
  const [adj, setAdj] = useState<AdjudicateResponse | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState<SendResponse | null>(null);
  const [sc100, setSc100] = useState<{ fields: string; kb: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ClaimedDeduction[] | null>(null);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function go(s: Step) {
    setHistory((h) => [...h, step]);
    setStep(s);
  }
  function back() {
    setHistory((h) => {
      if (!h.length) return h;
      setStep(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }

  const caseData = (): DepositCase => ({
    ...DEMO_CASE,
    depositCents: Math.round(depositDollars * 100),
    moveOutDate,
    deductions: extracted ?? DEMO_CASE.deductions,
  });

  async function onPhoto(file: File) {
    setError(null);
    setAdj(null);
    setSent(null);
    setSc100(null);
    setExtracted(null);
    setReviewConfirmed(false);
    setBusy("extract");
    go("reading");
    try {
      const { imageBase64, mediaType } = await prepareImage(file);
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
      go("verdict");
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
      go("sent");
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
      const fields = res.headers.get("X-SC100-Fields") ?? "?";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "SC-100-prepared.pdf";
      a.click();
      URL.revokeObjectURL(url);
      setSc100({ fields, kb: Math.round(blob.size / 1024) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const e = adj?.adjudication.entitlement;
  const subOf: Record<string, string> = {};
  for (const c of adj?.adjudication.citations ?? []) subOf[c.id] = c.subdivision;
  const relDays = daysBetween(moveOutDate, DEMO_CASE.asOfDate);
  const needsReviewItems = (extracted ?? []).filter(
    (d) => d.confidence !== undefined && d.confidence < CONFIDENCE_THRESHOLD
  );
  const reviewGateOk = needsReviewItems.length === 0 || reviewConfirmed;

  const langBtn = (l: Lang) =>
    `px-3 py-1 rounded-[9px] text-[13px] font-semibold transition-colors ${
      lang === l ? "bg-paper text-forest shadow-sm" : "text-muted"
    }`;

  const topBar = (label: string) => (
    <div className="flex items-center gap-3 pt-1 pb-2">
      <button
        type="button"
        onClick={back}
        aria-label={t.back}
        className="grid place-items-center w-[38px] h-[38px] rounded-[11px] border border-line2 bg-white text-[#3a4b42] flex-none"
      >
        {Ico.backChevron}
      </button>
      <div className="flex-1 text-center">
        <span className="text-[12px] font-semibold text-muted bg-[#EFEBE1] px-3 py-1.5 rounded-full">{label}</span>
      </div>
      <div className="w-[38px] flex-none" />
    </div>
  );

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-sand">
      <header className="flex-none z-50 flex items-center justify-between gap-4 px-5 py-3 bg-paper/90 backdrop-blur border-b border-line">
        <div className="flex items-center gap-3">
          <div className="grid place-items-center w-9 h-9 rounded-[10px] bg-forest">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F4F1E9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="5 14 12 7 19 14" /><polyline points="5 19 12 12 19 19" /></svg>
          </div>
          <div className="leading-tight">
            <h1 className="text-[15px] font-bold text-forest tracking-tight">Deposit Hawk</h1>
            <span className="text-[11px] text-subtle font-medium">{t.tag}</span>
          </div>
        </div>
        <div role="group" aria-label="Idioma / Language" className="flex gap-0.5 p-[3px] bg-toggle rounded-[11px]">
          <button onClick={() => setLang("es")} aria-pressed={lang === "es"} className={langBtn("es")}>ES</button>
          <button onClick={() => setLang("en")} aria-pressed={lang === "en"} className={langBtn("en")}>EN</button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto">
        <div className="mx-auto w-full max-w-[460px] px-4 py-5 flex flex-col">
        {error && (
          <p data-testid="error" className="rounded-[14px] bg-danger-bg text-danger-ink border border-danger-line px-4 py-3 text-[13.5px] mb-4">
            {error}
          </p>
        )}

        <div key={step} className="dh-in flex flex-col">
          {/* ===== Screen 0 · Landing ===== */}
          {step === "landing" && (
            <div className="flex flex-col gap-6 min-h-[calc(100dvh-104px)] pt-2">
              <div className="flex justify-center pt-2 pb-1">
                <div className="relative w-[172px] h-[152px]">
                  <div className="absolute left-[30px] top-[10px] w-[116px] h-[140px] bg-white border border-[#E7E2D7] rounded-[11px] -rotate-[5deg] py-4 px-3.5 flex flex-col gap-2 shadow-[0_18px_32px_-16px_rgba(20,45,30,.4)]">
                    <div className="h-[7px] w-[62%] rounded bg-[#E7E2D6]" />
                    <div className="h-[7px] w-[88%] rounded bg-[#EDE8DD]" />
                    <div className="h-[7px] w-[74%] rounded bg-[#EDE8DD]" />
                    <div className="h-[18px] w-[70%] rounded-md bg-cite-bg flex items-center px-[7px] mt-0.5">
                      <span className="font-mono text-[9px] font-semibold text-cite-ink">§1950.5</span>
                    </div>
                    <div className="h-[7px] w-[84%] rounded bg-[#EDE8DD]" />
                    <div className="h-[7px] w-[56%] rounded bg-[#EDE8DD]" />
                  </div>
                  <div className="absolute right-[2px] bottom-0 w-[54px] h-[54px] rounded-full bg-pine grid place-items-center border-[3px] border-paper shadow-[0_12px_24px_-8px_rgba(44,106,74,.75)]">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-bold tracking-[1.6px] text-pine uppercase">{t.lEyebrow}</span>
                <h2 className="font-serif text-[38px] leading-[1.05] font-semibold text-forest -tracking-[0.5px] m-0">{t.lTitle}</h2>
                <p className="text-[16px] leading-[1.55] text-muted m-0">{t.lSub}</p>
              </div>
              <div className="flex-1" />
              <div className="flex gap-3 items-start p-3.5 bg-[#F1EFE8] border border-line2 rounded-[15px]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2C6A4A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="flex-none mt-0.5"><path d="M12 3l7 3v6c0 4-3 7-7 8-4-1-7-4-7-8V6z" /><polyline points="9 12 11 14 15 9" /></svg>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13.5px] font-bold text-[#2a382f]">{t.lDiscTitle}</span>
                  <span className="text-[12.5px] leading-[1.45] text-muted">{t.lDiscBody}</span>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <button data-testid="start-btn" onClick={() => go("intake")} className={PRIMARY}>
                  {t.lCta}{Ico.arrow}
                </button>
                <span className="text-center text-[12px] text-subtle font-medium">{t.lTrust}</span>
              </div>
            </div>
          )}

          {/* ===== Screen 1 · Intake ===== */}
          {step === "intake" && (
            <>
              {topBar(t.iStep)}
              <section className={CARD}>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-serif text-[24px] font-semibold text-forest m-0">{t.iTitle}</h2>
                  <p className="text-[14.5px] leading-[1.5] text-muted m-0">{t.iSub}</p>
                </div>

                <input
                  ref={fileRef}
                  data-testid="photo-input"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    if (f) onPhoto(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-3 w-full py-8 px-4 border-2 border-dashed border-[#C9D2C8] rounded-[18px] bg-[#F4F6F1] hover:bg-[#EEF3EC] transition-colors"
                >
                  <span className="grid place-items-center w-[58px] h-[58px] rounded-[18px] bg-pine text-[#F4F1E9] shadow-btn">{Ico.camera}</span>
                  <span className="flex flex-col items-center gap-0.5">
                    <span className="text-[16px] font-bold text-ink">{t.iCapture}</span>
                    <span className="text-[13px] text-label">{t.iCaptureSub}</span>
                  </span>
                </button>

                <div className="flex flex-col gap-3">
                  <span className="text-[13px] font-bold text-[#3a4b42]">{t.iDetailsTitle}</span>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12.5px] font-semibold text-label">{t.iDeposit}</span>
                    <span className="flex items-center h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5">
                      <span className="text-ink font-semibold">$</span>
                      <input data-testid="deposit-input" type="number" value={depositDollars} onChange={(ev) => setDepositDollars(Number(ev.target.value))} className="w-full ml-1 bg-transparent outline-none text-[16px] font-semibold text-ink" />
                    </span>
                  </label>
                  <div className="flex gap-2.5">
                    <label className="flex-1 flex flex-col gap-1.5">
                      <span className="text-[12.5px] font-semibold text-label">{t.iMoveout}</span>
                      <input data-testid="moveout-input" type="date" value={moveOutDate} onChange={(ev) => setMoveOutDate(ev.target.value)} className="h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5 text-[14.5px] font-semibold text-ink outline-none" />
                      {relDays !== null && relDays >= 0 && (
                        <span data-testid="moveout-rel" className="text-[11.5px] text-subtle font-medium">{t.moRel(relDays)}</span>
                      )}
                    </label>
                    <label className="flex-1 flex flex-col gap-1.5">
                      <span className="text-[12.5px] font-semibold text-label">{t.iState}</span>
                      <span className="flex items-center h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5 text-[16px] font-semibold text-ink">California</span>
                    </label>
                  </div>
                </div>

                <button data-testid="adjudicate-btn" onClick={adjudicate} disabled={busy === "adjudicate"} className={PRIMARY}>
                  {busy === "adjudicate" ? "…" : t.iCta}{busy !== "adjudicate" && Ico.arrow}
                </button>
              </section>
            </>
          )}

          {/* ===== Screen 2 · Reading ===== */}
          {step === "reading" && (
            <>
              {topBar(t.rStep)}
              <section className={CARD}>
                {busy === "extract" ? (
                  <div data-testid="reading" className="flex flex-col items-center justify-center gap-6 py-8">
                    <div className="relative w-[152px] h-[190px] rounded-[12px] overflow-hidden border border-line2 shadow-[0_16px_30px_-16px_rgba(20,45,30,.35)]" style={{ background: "repeating-linear-gradient(135deg,#F0ECE2,#F0ECE2 9px,#F6F3EB 9px,#F6F3EB 18px)" }}>
                      <div className="absolute left-[14px] right-[14px] top-5 flex flex-col gap-[9px]">
                        <div className="h-1.5 w-[80%] rounded-[3px]" style={{ background: "rgba(120,128,112,.28)" }} />
                        <div className="h-1.5 w-[64%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                        <div className="h-1.5 w-[90%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                        <div className="h-1.5 w-[50%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                      </div>
                      <div className="dh-scan absolute left-0 right-0 h-[3px]" style={{ background: "linear-gradient(90deg,transparent,#3a8f63,transparent)", boxShadow: "0 0 16px 4px rgba(58,143,99,.55)" }} />
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <h3 className="font-serif text-[22px] font-semibold text-forest m-0">{t.rTitle}</h3>
                      <p className="text-[14px] text-muted text-center max-w-[240px] leading-[1.5] m-0">{t.rScanSub}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-pine dh-pulse" />
                      <span className="w-2 h-2 rounded-full bg-pine dh-pulse" style={{ animationDelay: ".2s" }} />
                      <span className="w-2 h-2 rounded-full bg-pine dh-pulse" style={{ animationDelay: ".4s" }} />
                    </div>
                  </div>
                ) : extracted ? (
                  <>
                    <div className="flex flex-col gap-1">
                      <h2 className="font-serif text-[23px] font-semibold text-forest m-0">{t.rDoneTitle}</h2>
                      <p className="text-[14px] text-muted leading-[1.45] m-0">{t.rDoneSub}</p>
                    </div>
                    <ul data-testid="extracted" className="list-none m-0 p-0 flex flex-col gap-2.5">
                      {extracted.map((d, i) => {
                        const low = d.confidence !== undefined && d.confidence < CONFIDENCE_THRESHOLD;
                        const flagged = low && !reviewConfirmed;
                        return (
                          <li key={i} className={`bg-white border rounded-[14px] px-3.5 py-3 ${flagged ? "border-warn-line" : "border-line"}`}>
                            <div className="flex items-center justify-between gap-2.5">
                              <span className="text-[15px] font-semibold text-ink">{d.label}</span>
                              <span className="flex items-center gap-2.5 flex-none">
                                <span className="text-[15px] font-bold text-ink">{formatUSD(d.amountCents)}</span>
                                {low ? (
                                  <span data-testid="needs-review" className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[9px] text-[11.5px] font-bold border ${reviewConfirmed ? "bg-cite-bg text-cite-ink border-cite-line" : "bg-warn-bg text-warn-ink border-warn-line"}`}>
                                    {reviewConfirmed ? Ico.check : Ico.lock}{reviewConfirmed ? t.rConfirmed : t.rNeedsReview}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[9px] text-[11.5px] font-bold bg-neutralchip-bg text-neutralchip-ink border border-neutralchip-line">{t.rExtracted}</span>
                                )}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {needsReviewItems.length > 0 && !reviewConfirmed && (
                      <div className="flex flex-col gap-2.5 p-3 bg-warn-bg border border-warn-line rounded-[12px]">
                        <span className="text-[12.5px] leading-[1.45] text-warn-ink">{t.rCtaLocked}</span>
                        <button onClick={() => setReviewConfirmed(true)} className="self-start h-[38px] px-4 rounded-[10px] bg-forest text-[#F4F1E9] text-[13px] font-semibold">{t.rConfirm}</button>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[13.5px] text-muted font-medium">{t.rTotalLabel}</span>
                      <span className="font-serif text-[20px] font-semibold text-ink">{formatUSD(extracted.reduce((a, d) => a + d.amountCents, 0))}</span>
                    </div>
                    <button data-testid="adjudicate-btn" onClick={adjudicate} disabled={!reviewGateOk || busy === "adjudicate"} className={PRIMARY}>
                      {busy === "adjudicate" ? "…" : t.rCta}{busy !== "adjudicate" && reviewGateOk && Ico.arrow}
                    </button>
                  </>
                ) : null}
              </section>
            </>
          )}

          {/* ===== Screen 3 · Verdict ===== */}
          {step === "verdict" && e && adj && (
            <>
              {topBar(t.vStep)}
              <div className="flex flex-col gap-4">
                <div className="relative overflow-hidden rounded-[24px] bg-forest px-6 py-7 flex flex-col gap-3 text-[#F5F1E6]">
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full" style={{ background: "radial-gradient(circle,rgba(120,180,140,.22),transparent 70%)" }} />
                  <span className="relative text-[11px] font-bold tracking-[2.4px] text-[#8FB8A0] uppercase">{t.vEyebrow}</span>
                  <div className="relative">
                    <span className="text-[15px] text-[#AFC8B7] font-medium">{t.vOwed}</span>
                    <div data-testid="max-recovery" className="font-serif text-[60px] leading-none font-semibold text-[#F5F1E6] -tracking-[1.5px] mt-1.5">{formatUSD(e.maxRecoveryCents)}</div>
                  </div>
                  <div className="relative self-start inline-flex bg-white/[0.08] border border-white/[0.13] rounded-[11px] px-3 py-2 text-[12.5px] text-[#DCEAE0]">
                    <span data-testid="wrongfully-withheld" className="font-semibold">{formatUSD(e.wrongfullyWithheldCents)}</span>
                    <span className="ml-1">{t.withheld} {t.plusStatutory} {formatUSD(e.statutoryDamagesMaxCents)} {t.statutory}</span>
                  </div>
                  <p className="relative m-0 text-[11.5px] leading-[1.45] text-[#90B09E]">{t.vUpToNote}</p>
                  <div className="relative flex items-center gap-2 pt-3 border-t border-white/10">
                    <span className="text-[12px] text-[#AFC8B7]">{t.vBasis}:</span>
                    <span className="font-mono text-[12px] font-semibold text-[#F2E9C9] tracking-[0.3px]">Cal. Civ. Code § 1950.5</span>
                  </div>
                </div>

                <span className="text-[13px] font-bold text-[#3a4b42] px-0.5">{t.vClaims}</span>
                {adj.adjudication.rulings.map((r, i) => {
                  const isUnlawful = r.ruling === "unlawful";
                  const isReview = r.ruling === "needs_review";
                  const badgeCls = isUnlawful ? "bg-danger-bg text-danger-ink border-danger-line" : isReview ? "bg-warn-bg text-warn-ink border-warn-line" : "bg-cite-bg text-cite-ink border-cite-line";
                  const badgeText = isUnlawful ? t.vNotDeductible : isReview ? t.rNeedsReview : t.lawfulBadge;
                  return (
                    <div key={i} className="bg-paper border border-line rounded-[16px] p-4 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[15.5px] font-bold text-ink">{r.deduction.label}</span>
                          <span className={`text-[13px] ${isUnlawful ? "text-faint line-through" : "text-muted"}`}>{formatUSD(r.deduction.amountCents)}</span>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[9px] text-[12px] font-bold border flex-none ${badgeCls}`}>{isUnlawful ? Ico.x : Ico.check}{badgeText}</span>
                      </div>
                      <p className="m-0 text-[13.5px] leading-[1.55] text-muted">{r.rationale}</p>
                      <span className="self-start inline-flex items-center gap-1.5 px-2 py-1 rounded-[8px] bg-neutralchip-bg border border-neutralchip-line text-[#3B4A40]">{Ico.doc}<span className="font-mono text-[11.5px] font-semibold">Cal. Civ. Code § 1950.5{subOf[r.citationId] ?? ""}</span></span>
                    </div>
                  );
                })}

                <span className="text-[13px] font-bold text-[#3a4b42] px-0.5">{t.lawHeading}</span>
                <div data-testid="citations" className="flex flex-col gap-2.5">
                  {adj.adjudication.citations.map((c) => (
                    <div key={c.id} className="bg-paper border border-line rounded-[14px] p-3.5 flex flex-col gap-2">
                      <span className="self-start font-mono text-[11.5px] font-semibold text-cite-ink bg-cite-bg border border-cite-line rounded-[7px] px-2 py-1">Cal. Civ. Code § 1950.5{c.subdivision}</span>
                      <p className="m-0 font-serif text-[14px] leading-[1.55] text-[#33403a]">“{c.text}”</p>
                    </div>
                  ))}
                </div>

                <div className="bg-forest rounded-[18px] p-[18px] flex flex-col gap-3 text-[#F4F1E9]">
                  <span className="self-start inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[1.2px] uppercase text-[#9EC4AC]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></svg>
                    {t.vDeadlineTag}
                  </span>
                  <h3 className="font-serif text-[20px] font-semibold leading-[1.2] m-0">{e.deadlineMissed ? t.vDeadlineTitleMissed : t.vDeadlineTitleOk}</h3>
                  <div className="flex items-center gap-3 p-3 bg-white/[0.06] rounded-[13px]">
                    <div className="flex flex-col items-center gap-0.5"><span className="font-serif text-[26px] font-semibold leading-none">{e.deadlineDays}</span><span className="text-[10px] text-[#9EC4AC]">{t.vDays} · {t.vDeadlineWord}</span></div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6E9580" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="18" y2="12" /><polyline points="12 6 18 12 12 18" /></svg>
                    <div className="flex flex-col items-center gap-0.5"><span className="font-serif text-[26px] font-semibold leading-none">{e.daysElapsed}</span><span className="text-[10px] text-[#9EC4AC]">{t.vDays} · {t.vArrived}</span></div>
                    {e.deadlineMissed && (<span className="ml-auto inline-flex items-center px-2.5 py-1.5 rounded-[9px] text-[12px] font-bold" style={{ background: "rgba(196,90,55,.22)", color: "#F0B9A6" }}>+{e.daysElapsed - e.deadlineDays} {t.vDays} {t.vLate}</span>)}
                  </div>
                  <p className="m-0 text-[13.5px] leading-[1.5] text-[#C7D6CB]">{t.vDeadlineBody(e.daysElapsed)}</p>
                  <div className="pt-3 border-t border-white/10"><p className="m-0 text-[14px] leading-[1.5] font-semibold text-[#F4F1E9]">{t.vDeadlineResult}</p></div>
                </div>

                <button data-testid="to-letter-btn" onClick={() => go("letter")} className={PRIMARY}>{t.vCta}{Ico.arrow}</button>
              </div>
            </>
          )}

          {/* ===== Screen 4 · Letter ===== */}
          {step === "letter" && adj && (
            <>
              {topBar(t.leStep)}
              <section className={CARD}>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-serif text-[23px] font-semibold text-forest m-0">{t.leTitle}</h2>
                  <p className="text-[14px] leading-[1.45] text-muted m-0">{t.leSub}</p>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[12px] bg-cite-bg border border-cite-line px-4 py-3">
                  <span className="text-[11px] font-bold tracking-[1.4px] uppercase text-cite-ink">{t.leAmountDemanded}</span>
                  <span data-testid="amount-demanded" className="font-serif text-[22px] font-semibold text-forest -tracking-[0.3px]">{formatUSD(adj.letter.demandCents)}</span>
                </div>
                <pre data-testid="letter-preview" className="whitespace-pre-wrap font-serif text-[13px] leading-[1.6] text-[#33403a] bg-[#FFFDF7] border border-[#E9E3D6] rounded-[14px] p-5 max-h-[340px] overflow-auto">{adj.letter.text}</pre>

                <div className="flex flex-col gap-2.5">
                  <span className="text-[13px] font-bold text-[#3a4b42]">{t.leGateTitle}</span>
                  <div className="flex gap-2.5 items-start p-3 bg-warn-bg border border-warn-line rounded-[12px]">
                    <span className="text-warn-ink flex-none mt-0.5">{Ico.lock}</span>
                    <span className="text-[12.5px] leading-[1.45] text-warn-ink">{t.leGateNote}</span>
                  </div>
                </div>

                {!confirming && !sent && (
                  <button data-testid="send-btn" onClick={() => setConfirming(true)} className={PRIMARY}>{Ico.lock}{t.leCta}</button>
                )}
                {confirming && !sent && (
                  <div data-testid="confirm-gate" className="flex flex-col gap-3 rounded-[15px] border border-warn-line bg-warn-bg p-4">
                    <span className="text-[13.5px] leading-[1.45] text-warn-ink font-medium">{t.leGateNote}</span>
                    <div className="flex gap-2.5">
                      <button data-testid="confirm-send-btn" onClick={send} disabled={busy === "send"} className="flex-1 h-12 rounded-[12px] bg-forest text-[#F4F1E9] font-semibold disabled:opacity-60">{busy === "send" ? t.leSending : t.leConfirm}</button>
                      <button onClick={() => setConfirming(false)} disabled={busy === "send"} className="flex-1 h-12 rounded-[12px] border border-line2 bg-white text-[#3a4b42] font-semibold">{t.leCancel}</button>
                    </div>
                  </div>
                )}
                <span className="text-center text-[11.5px] text-subtle">{t.leDisc}</span>
              </section>
            </>
          )}

          {/* ===== Screen 5 · Sent ===== */}
          {step === "sent" && sent && (
            <section data-testid="sent-result" className={`${CARD} gap-5`}>
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="grid place-items-center w-16 h-16 rounded-full bg-pine text-white shadow-btn"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg></span>
                <h2 className="font-serif text-[25px] font-semibold text-forest m-0 leading-tight">{t.sTitle}</h2>
                <p className="text-[14px] text-muted leading-[1.5] m-0 max-w-[280px]">{t.sSub}</p>
              </div>

              <div className="rounded-[18px] border border-line2 overflow-hidden">
                <div className="px-4 py-3 bg-forest text-[#EAF1EC] text-[12.5px] font-bold tracking-[0.4px]">{t.sTracking}</div>
                <div className="p-4 flex flex-col gap-3">
                  <div className="font-mono text-[17px] font-semibold text-forest tracking-[0.5px] select-all break-all" data-testid="tracking-number">{sent.letter.trackingNumber}</div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px] m-0">
                    <dt className="text-label">{t.sLobId}</dt>
                    <dd className="m-0 font-mono text-ink" data-testid="letter-id">{sent.letter.id}</dd>
                    <dt className="text-label">{t.sCarrier}</dt>
                    <dd className="m-0 text-ink">{sent.letter.carrier} · {sent.letter.expectedDeliveryDate}</dd>
                    <dt className="text-label">{t.sVerification}</dt>
                    <dd className="m-0 text-ink">{sent.verification.deliverability ?? sent.verification.error}</dd>
                  </dl>
                </div>
              </div>

              <div className="flex flex-col px-1">
                <div className="flex gap-3 items-start">
                  <div className="flex flex-col items-center self-stretch"><span className="grid place-items-center w-[18px] h-[18px] rounded-full bg-pine text-white flex-none"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg></span><span className="w-0.5 flex-1 bg-cite-line min-h-[20px]" /></div>
                  <div className="pb-4"><div className="text-[14px] font-bold text-ink">{t.sTlSent}</div><div className="text-[12.5px] text-label">{sent.letter.id}</div></div>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex flex-col items-center self-stretch"><span className="w-[18px] h-[18px] rounded-full border-[3px] border-pine bg-white flex-none dh-pulse" /><span className="w-0.5 flex-1 bg-line2 min-h-[20px]" /></div>
                  <div className="pb-4"><div className="text-[14px] font-bold text-ink">{t.sTlTransit}</div><div className="text-[12.5px] text-label">USPS · {sent.letter.carrier}</div></div>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="w-[18px] h-[18px] rounded-full border-2 border-[#CDD6CE] bg-white flex-none" />
                  <div><div className="text-[14px] font-bold text-faint">{t.sTlDelivered}</div><div className="text-[12.5px] text-faint">{sent.letter.expectedDeliveryDate}</div></div>
                </div>
              </div>

              <a data-testid="render-url" href={sent.letter.renderUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full h-[50px] rounded-[13px] border-[1.5px] border-pine bg-white text-pine font-semibold text-[15px]">{Ico.doc}{t.sViewPdf}</a>

              <div className="flex gap-3 items-start bg-white border border-line rounded-[16px] p-4">
                <span className="grid place-items-center w-[46px] h-[46px] rounded-[12px] bg-neutralchip-bg text-pine flex-none">{Ico.doc}</span>
                <div className="flex-1 flex flex-col gap-0.5"><span className="text-[14px] font-bold text-ink leading-tight">{t.sNextTitle}</span><span className="text-[12.5px] text-muted leading-[1.4]">{t.sNextSub}</span></div>
              </div>
              <button data-testid="sc100-btn" onClick={downloadSc100} disabled={busy === "sc100"} className={PRIMARY}>{Ico.doc}{busy === "sc100" ? t.sc100Gen : t.sc100Cta}</button>
              {sc100 && (
                <p data-testid="sc100-status" className="rounded-[14px] bg-cite-bg text-cite-ink border border-cite-line px-4 py-3 text-[13.5px] font-semibold text-center">{t.sc100Done(sc100.fields, sc100.kb)}</p>
              )}
            </section>
          )}
        </div>
        </div>
      </main>
    </div>
  );
}
