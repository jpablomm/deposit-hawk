"use client";

import { useRef, useState } from "react";
import { DEMO_CASE } from "@/lib/case/demo";
import { formatUSD } from "@/lib/letter/demand";
import type { DepositCase, ClaimedDeduction } from "@/lib/case/types";
import type { Adjudication } from "@/lib/adjudicate/california";
import type { DemandLetter } from "@/lib/letter/demand";

const CONFIDENCE_THRESHOLD = 0.6;

type Lang = "es" | "en";

// UI chrome only — legal content (citations, letter, rulings) comes from the API.
const COPY = {
  es: {
    tag: "Auto-ayuda legal",
    lEyebrow: "TU DINERO, DE VUELTA",
    lTitle: "Recupera tu depósito",
    lSub: "Tu arrendador retuvo tu depósito. Leemos su carta, probamos lo que dice la ley y enviamos una carta de demanda certificada — por ti.",
    lDiscTitle: "Preparación de documentos de autoayuda",
    lDiscBody:
      "Te ayudamos a preparar tus propios documentos legales. No somos un bufete y esto no es asesoría legal.",
    lCta: "Empezar",
    lTrust: "Sin abogados · Sin costos sorpresa · 10 minutos",
    eyebrow: "CALIFORNIA · CÓD. CIV. § 1950.5",
    heroTitle: "Tu casero se quedó con tu depósito.",
    heroSub:
      "Verificamos la ley, calculamos lo que te deben con código, y enviamos una carta certificada real — con tu confirmación.",
    discTitle: "Esto no es asesoría legal",
    discBody:
      "Preparación de documentos de auto-ayuda con citas a la ley primaria. No somos tu abogado.",
    intakeTitle: "Tu situación",
    intakeSub:
      "Fotografía la carta de deducciones de tu casero, o ingresa los datos.",
    capture: "Fotografía la carta",
    captureSub: "La leemos con Claude (visión)",
    reading: "Leyendo tu carta…",
    readingSub: "Claude está leyendo cada línea de la carta de tu arrendador.",
    extractedTitle: (n: number) => `${n} deducción(es) detectada(s)`,
    needsReview: "revisar",
    detailsTitle: "Detalles del caso",
    deposit: "Depósito de garantía",
    moveout: "Fecha de mudanza",
    state: "Estado",
    adjudicate: "Analizar contra la ley de California",
    adjudicating: "Analizando…",
    verdictEyebrow: "VEREDICTO",
    owed: "Recuperación máxima",
    withheld: "retenido",
    plusStatutory: "+ hasta",
    statutory: "en daños",
    upToNote:
      "“Hasta el doble del depósito” en daños por mala fe, a criterio del tribunal.",
    basis: "Base legal",
    claims: "Deducciones impugnadas",
    notDeductible: "No deducible",
    lawful: "Permitida",
    review: "Revisar",
    lawHeading: "Lo que dice la ley (verbatim)",
    deadlineTag: "PLAZO DE 21 DÍAS",
    deadlineTitle: "El casero incumplió el plazo de 21 días",
    daysWord: "días",
    deadlineWord: "plazo",
    arrivedWord: "transcurridos",
    late: "tarde",
    metDeadline: "dentro del plazo",
    deadlineResult:
      "Al retener en mala fe, el casero pierde el derecho a quedarse con el depósito (§ 1950.5(h)(7)).",
    verdictCta: "Generar carta de demanda",
    letterTitle: "Tu carta de demanda",
    letterSub: "Generada con tus datos y citas verbatim de la ley.",
    gateTitle: "Confirmación antes de enviar",
    gateNote:
      "Esto envía una carta certificada real por USPS. No se puede deshacer.",
    sendCta: "Enviar como correo certificado",
    sending: "Enviando…",
    confirmCta: "Confirmar y enviar",
    cancel: "Cancelar",
    sc100Cta: "Generar formulario SC-100",
    sc100Gen: "Generando…",
    sentTitle: "Tu carta va en camino",
    sentSub: "Carta certificada creada con número de rastreo USPS real.",
    tracking: "NÚMERO DE RASTREO USPS",
    lobId: "ID de carta (Lob)",
    carrier: "Transportista",
    eta: "Entrega estimada",
    verification: "Verificación de dirección",
    viewPdf: "Ver el PDF enviado",
    tlSent: "Enviada · certificada",
    tlTransit: "En tránsito (USPS)",
    tlDelivered: "Entregada",
    footer:
      "Deposit Hawk ofrece preparación de documentos de auto-ayuda con citas a fuentes legales primarias. No es asesoría legal y no crea una relación abogado-cliente.",
    sc100Done: (n: string, kb: number) => `SC-100 lista · ${n} campos · ${kb} KB`,
  },
  en: {
    tag: "Legal self-help",
    lEyebrow: "YOUR MONEY, BACK",
    lTitle: "Get your deposit back",
    lSub: "Your landlord kept your deposit. We read their letter, prove what the law says, and mail a certified demand letter — for you.",
    lDiscTitle: "Self-help document preparation",
    lDiscBody:
      "We help you prepare your own legal documents. We are not a law firm and this is not legal advice.",
    lCta: "Get started",
    lTrust: "No lawyers · No surprise fees · 10 minutes",
    eyebrow: "CALIFORNIA · CIV. CODE § 1950.5",
    heroTitle: "Your landlord kept your deposit.",
    heroSub:
      "We verify the statute, do the math in code, and mail a real certified letter — with your confirmation.",
    discTitle: "This is not legal advice",
    discBody:
      "Self-help document preparation with citations to primary law. We are not your attorney.",
    intakeTitle: "Your situation",
    intakeSub:
      "Photograph your landlord's deduction letter, or enter the details.",
    capture: "Photograph the letter",
    captureSub: "Read by Claude vision",
    reading: "Reading your letter…",
    readingSub: "Claude is reading every line of your landlord's letter.",
    extractedTitle: (n: number) => `${n} deduction(s) detected`,
    needsReview: "review",
    detailsTitle: "Case details",
    deposit: "Security deposit",
    moveout: "Move-out date",
    state: "State",
    adjudicate: "Adjudicate against California law",
    adjudicating: "Adjudicating…",
    verdictEyebrow: "VERDICT",
    owed: "Maximum recovery",
    withheld: "withheld",
    plusStatutory: "+ up to",
    statutory: "in damages",
    upToNote:
      "“Up to twice the deposit” in bad-faith statutory damages, at the court's discretion.",
    basis: "Legal basis",
    claims: "Challenged deductions",
    notDeductible: "Not deductible",
    lawful: "Permitted",
    review: "Review",
    lawHeading: "What the law says (verbatim)",
    deadlineTag: "21-DAY DEADLINE",
    deadlineTitle: "The landlord missed the 21-day deadline",
    daysWord: "days",
    deadlineWord: "deadline",
    arrivedWord: "elapsed",
    late: "late",
    metDeadline: "within deadline",
    deadlineResult:
      "By retaining in bad faith, the landlord forfeits the right to keep the deposit (§ 1950.5(h)(7)).",
    verdictCta: "Generate demand letter",
    letterTitle: "Your demand letter",
    letterSub: "Generated from your data with verbatim citations to the law.",
    gateTitle: "Confirm before sending",
    gateNote: "This mails a real certified USPS letter. It cannot be undone.",
    sendCta: "Send as certified mail",
    sending: "Sending…",
    confirmCta: "Confirm & send",
    cancel: "Cancel",
    sc100Cta: "Generate SC-100 form",
    sc100Gen: "Generating…",
    sentTitle: "Your letter is on its way",
    sentSub: "Certified letter created with a real USPS tracking number.",
    tracking: "USPS TRACKING NUMBER",
    lobId: "Letter id (Lob)",
    carrier: "Carrier",
    eta: "Expected delivery",
    verification: "Address verification",
    viewPdf: "View the mailed PDF",
    tlSent: "Sent · certified",
    tlTransit: "In transit (USPS)",
    tlDelivered: "Delivered",
    footer:
      "Deposit Hawk provides self-help document preparation with citations to primary legal sources. It is not legal advice and does not create an attorney–client relationship.",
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

/* ---- tiny inline icons (stroke = currentColor) ---- */
const Ico = {
  arrow: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="18" y2="12" /><polyline points="12 6 18 12 12 18" /></svg>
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

/** Downscale + re-encode a photo client-side before upload. Phone photos are
 * many MB; base64 inflates them ~33% and blows past the serverless request-body
 * limit. Capping the long edge at ~1600px (well within Claude vision's sweet
 * spot for OCR) keeps the payload to a few hundred KB. Honors EXIF orientation. */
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
    ctx.fillStyle = "#fff"; // flatten any transparency for JPEG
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
    // Fallback (e.g. createImageBitmap unsupported): raw read, small images only.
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

export default function Home() {
  const [lang, setLang] = useState<Lang>("es");
  const t = COPY[lang];

  const [started, setStarted] = useState(false);
  const [depositDollars, setDepositDollars] = useState(DEMO_CASE.depositCents / 100);
  const [moveOutDate, setMoveOutDate] = useState(DEMO_CASE.moveOutDate);
  const [adj, setAdj] = useState<AdjudicateResponse | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState<SendResponse | null>(null);
  const [sc100, setSc100] = useState<{ fields: string; kb: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ClaimedDeduction[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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

  const langBtn = (l: Lang) =>
    `px-3 py-1 rounded-[9px] text-[13px] font-semibold transition-colors ${
      lang === l ? "bg-paper text-forest shadow-sm" : "text-muted"
    }`;

  const primaryBtn =
    "flex items-center justify-center gap-2 w-full h-14 rounded-[15px] bg-pine text-[#F4F1E9] font-semibold text-[16px] shadow-btn hover:bg-pine-dark disabled:opacity-60 transition-colors";

  return (
    <div className="min-h-screen bg-sand">
      {/* ===== Header ===== */}
      <header className="sticky top-0 z-50 flex items-center justify-between gap-4 px-5 py-3 bg-paper/90 backdrop-blur border-b border-line">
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

      {!started ? (
        /* ===== Screen 0 · Landing ===== */
        <main className="mx-auto w-full max-w-[460px] px-5 pt-8 pb-7 flex flex-col gap-6 min-h-[calc(100vh-61px)]">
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
            <span className="text-[12px] font-bold tracking-[1.6px] text-pine">{t.lEyebrow}</span>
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
            <button data-testid="start-btn" onClick={() => setStarted(true)} className={primaryBtn}>
              {t.lCta}{Ico.arrow}
            </button>
            <span className="text-center text-[12px] text-subtle font-medium">{t.lTrust}</span>
          </div>
        </main>
      ) : (
      <main className="mx-auto w-full max-w-[460px] px-4 py-6 flex flex-col gap-5">
        {/* ===== Intake ===== */}
        <section className="rounded-[24px] bg-paper border border-line shadow-card p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-serif text-[24px] font-semibold text-forest m-0">{t.intakeTitle}</h2>
            <p className="text-[14.5px] leading-[1.5] text-muted m-0">{t.intakeSub}</p>
          </div>

          {/* hidden file input — always present (upload trigger + e2e hook) */}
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

          {busy === "extract" ? (
            /* ===== Screen 2 · Reading (scan animation) ===== */
            <div data-testid="reading" className="flex flex-col items-center justify-center gap-6 py-9">
              <div
                className="relative w-[152px] h-[190px] rounded-[12px] overflow-hidden border border-line2 shadow-[0_16px_30px_-16px_rgba(20,45,30,.35)]"
                style={{ background: "repeating-linear-gradient(135deg,#F0ECE2,#F0ECE2 9px,#F6F3EB 9px,#F6F3EB 18px)" }}
              >
                <div className="absolute left-[14px] right-[14px] top-5 flex flex-col gap-[9px]">
                  <div className="h-1.5 w-[80%] rounded-[3px]" style={{ background: "rgba(120,128,112,.28)" }} />
                  <div className="h-1.5 w-[64%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                  <div className="h-1.5 w-[90%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                  <div className="h-1.5 w-[50%] rounded-[3px]" style={{ background: "rgba(120,128,112,.22)" }} />
                </div>
                <div
                  className="dh-scan absolute left-0 right-0 h-[3px]"
                  style={{ background: "linear-gradient(90deg,transparent,#3a8f63,transparent)", boxShadow: "0 0 16px 4px rgba(58,143,99,.55)" }}
                />
              </div>
              <div className="flex flex-col items-center gap-2">
                <h3 className="font-serif text-[22px] font-semibold text-forest m-0">{t.reading}</h3>
                <p className="text-[14px] text-muted text-center max-w-[240px] leading-[1.5] m-0">{t.readingSub}</p>
              </div>
              <div className="flex gap-1.5">
                <span className="w-2 h-2 rounded-full bg-pine dh-pulse" />
                <span className="w-2 h-2 rounded-full bg-pine dh-pulse" style={{ animationDelay: ".2s" }} />
                <span className="w-2 h-2 rounded-full bg-pine dh-pulse" style={{ animationDelay: ".4s" }} />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center justify-center gap-3 w-full py-8 px-4 border-2 border-dashed border-[#C9D2C8] rounded-[18px] bg-[#F4F6F1] hover:bg-[#EEF3EC] transition-colors"
            >
              <span className="grid place-items-center w-[58px] h-[58px] rounded-[18px] bg-pine text-[#F4F1E9] shadow-btn">{Ico.camera}</span>
              <span className="flex flex-col items-center gap-0.5">
                <span className="text-[16px] font-bold text-ink">{t.capture}</span>
                <span className="text-[13px] text-label">{t.captureSub}</span>
              </span>
            </button>
          )}

          {extracted && busy !== "extract" && (
            <ul data-testid="extracted" className="list-none m-0 p-0 flex flex-col gap-2">
              {extracted.map((d, i) => {
                const low = d.confidence !== undefined && d.confidence < CONFIDENCE_THRESHOLD;
                return (
                  <li key={i} className="flex items-center justify-between gap-2.5 bg-paper border border-line rounded-[14px] px-3.5 py-3">
                    <span className="text-[14.5px] font-semibold text-ink">{d.label}</span>
                    <span className="flex items-center gap-2.5 flex-none">
                      <span className="text-[14.5px] font-bold text-ink">{formatUSD(d.amountCents)}</span>
                      {low ? (
                        <span data-testid="needs-review" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[9px] text-[11.5px] font-bold bg-warn-bg text-warn-ink border border-warn-line">
                          {Ico.lock}{t.needsReview}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-[9px] text-[11.5px] font-bold bg-neutralchip-bg text-neutralchip-ink border border-neutralchip-line">{d.category}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* details */}
          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-bold text-[#3a4b42]">{t.detailsTitle}</span>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-semibold text-label">{t.deposit}</span>
              <span className="flex items-center h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5">
                <span className="text-ink font-semibold">$</span>
                <input
                  data-testid="deposit-input"
                  type="number"
                  value={depositDollars}
                  onChange={(ev) => setDepositDollars(Number(ev.target.value))}
                  className="w-full ml-1 bg-transparent outline-none text-[16px] font-semibold text-ink"
                />
              </span>
            </label>
            <div className="flex gap-2.5">
              <label className="flex-1 flex flex-col gap-1.5">
                <span className="text-[12.5px] font-semibold text-label">{t.moveout}</span>
                <input
                  data-testid="moveout-input"
                  type="date"
                  value={moveOutDate}
                  onChange={(ev) => setMoveOutDate(ev.target.value)}
                  className="h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5 text-[14.5px] font-semibold text-ink outline-none"
                />
              </label>
              <label className="flex-1 flex flex-col gap-1.5">
                <span className="text-[12.5px] font-semibold text-label">{t.state}</span>
                <span className="flex items-center h-[52px] rounded-[12px] border-[1.5px] border-line2 bg-white px-3.5 text-[16px] font-semibold text-ink">California</span>
              </label>
            </div>
          </div>

          <button data-testid="adjudicate-btn" onClick={adjudicate} disabled={busy === "adjudicate"} className={primaryBtn}>
            {busy === "adjudicate" ? t.adjudicating : t.adjudicate}
            {busy !== "adjudicate" && Ico.arrow}
          </button>
        </section>

        {error && (
          <p data-testid="error" className="rounded-[14px] bg-danger-bg text-danger-ink border border-danger-line px-4 py-3 text-[13.5px]">
            {error}
          </p>
        )}

        {/* ===== Verdict (hero) ===== */}
        {adj && e && (
          <>
            <section className="flex flex-col gap-4">
              {/* hero panel */}
              <div className="relative overflow-hidden rounded-[24px] bg-forest px-6 py-7 flex flex-col gap-3 text-[#F5F1E6]">
                <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full" style={{ background: "radial-gradient(circle,rgba(120,180,140,.22),transparent 70%)" }} />
                <span className="relative text-[11px] font-bold tracking-[2.4px] text-[#8FB8A0]">{t.verdictEyebrow}</span>
                <div className="relative">
                  <span className="text-[15px] text-[#AFC8B7] font-medium">{t.owed}</span>
                  <div data-testid="max-recovery" className="font-serif text-[60px] leading-none font-semibold text-[#F5F1E6] -tracking-[1.5px] mt-1.5">
                    {formatUSD(e.maxRecoveryCents)}
                  </div>
                </div>
                <div className="relative self-start inline-flex bg-white/[0.08] border border-white/[0.13] rounded-[11px] px-3 py-2 text-[12.5px] text-[#DCEAE0]">
                  <span data-testid="wrongfully-withheld" className="font-semibold">{formatUSD(e.wrongfullyWithheldCents)}</span>
                  <span className="ml-1">{t.withheld} {t.plusStatutory} {formatUSD(e.statutoryDamagesMaxCents)} {t.statutory}</span>
                </div>
                <p className="relative m-0 text-[11.5px] leading-[1.45] text-[#90B09E]">{t.upToNote}</p>
                <div className="relative flex items-center gap-2 pt-3 border-t border-white/10">
                  <span className="text-[12px] text-[#AFC8B7]">{t.basis}:</span>
                  <span className="font-mono text-[12px] font-semibold text-[#F2E9C9] tracking-[0.3px]">Cal. Civ. Code § 1950.5</span>
                </div>
              </div>

              {/* per-deduction rulings */}
              <span className="text-[13px] font-bold text-[#3a4b42] px-0.5">{t.claims}</span>
              {adj.adjudication.rulings.map((r, i) => {
                const isUnlawful = r.ruling === "unlawful";
                const isReview = r.ruling === "needs_review";
                const badgeCls = isUnlawful
                  ? "bg-danger-bg text-danger-ink border-danger-line"
                  : isReview
                    ? "bg-warn-bg text-warn-ink border-warn-line"
                    : "bg-cite-bg text-cite-ink border-cite-line";
                const badgeText = isUnlawful ? t.notDeductible : isReview ? t.review : t.lawful;
                return (
                  <div key={i} className="bg-paper border border-line rounded-[16px] p-4 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[15.5px] font-bold text-ink">{r.deduction.label}</span>
                        <span className={`text-[13px] ${isUnlawful ? "text-faint line-through" : "text-muted"}`}>{formatUSD(r.deduction.amountCents)}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[9px] text-[12px] font-bold border flex-none ${badgeCls}`}>
                        {isUnlawful ? Ico.x : Ico.check}{badgeText}
                      </span>
                    </div>
                    <p className="m-0 text-[13.5px] leading-[1.55] text-muted">{r.rationale}</p>
                    <span className="self-start inline-flex items-center gap-1.5 px-2 py-1 rounded-[8px] bg-neutralchip-bg border border-neutralchip-line text-[#3B4A40]">
                      {Ico.doc}
                      <span className="font-mono text-[11.5px] font-semibold">Cal. Civ. Code § 1950.5{subOf[r.citationId] ?? ""}</span>
                    </span>
                  </div>
                );
              })}

              {/* verbatim citations (the proof) */}
              <span className="text-[13px] font-bold text-[#3a4b42] px-0.5">{t.lawHeading}</span>
              <div data-testid="citations" className="flex flex-col gap-2.5">
                {adj.adjudication.citations.map((c) => (
                  <div key={c.id} className="bg-paper border border-line rounded-[14px] p-3.5 flex flex-col gap-2">
                    <span className="self-start font-mono text-[11.5px] font-semibold text-cite-ink bg-cite-bg border border-cite-line rounded-[7px] px-2 py-1">
                      Cal. Civ. Code § 1950.5{c.subdivision}
                    </span>
                    <p className="m-0 font-serif text-[14px] leading-[1.55] text-[#33403a]">“{c.text}”</p>
                  </div>
                ))}
              </div>

              {/* deadline day-count panel */}
              <div className="bg-forest rounded-[18px] p-[18px] flex flex-col gap-3 text-[#F4F1E9]">
                <span className="self-start inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[1.2px] text-[#9EC4AC]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></svg>
                  {t.deadlineTag}
                </span>
                <h3 className="font-serif text-[20px] font-semibold leading-[1.2] m-0">
                  {e.deadlineMissed ? t.deadlineTitle : t.metDeadline}
                </h3>
                <div className="flex items-center gap-3 p-3 bg-white/[0.06] rounded-[13px]">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="font-serif text-[26px] font-semibold leading-none">{e.deadlineDays}</span>
                    <span className="text-[10px] text-[#9EC4AC]">{t.daysWord} · {t.deadlineWord}</span>
                  </div>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6E9580" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="18" y2="12" /><polyline points="12 6 18 12 12 18" /></svg>
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="font-serif text-[26px] font-semibold leading-none">{e.daysElapsed}</span>
                    <span className="text-[10px] text-[#9EC4AC]">{t.daysWord} · {t.arrivedWord}</span>
                  </div>
                  {e.deadlineMissed && (
                    <span className="ml-auto inline-flex items-center px-2.5 py-1.5 rounded-[9px] text-[12px] font-bold" style={{ background: "rgba(196,90,55,.22)", color: "#F0B9A6" }}>
                      {e.daysElapsed - e.deadlineDays} {t.daysWord} {t.late}
                    </span>
                  )}
                </div>
                <p className="m-0 text-[13.5px] leading-[1.5] font-medium text-[#C7D6CB]">{t.deadlineResult}</p>
              </div>
            </section>

            {/* ===== Letter + confirmation gate ===== */}
            <section className="rounded-[24px] bg-paper border border-line shadow-card p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <h2 className="font-serif text-[23px] font-semibold text-forest m-0">{t.letterTitle}</h2>
                <p className="text-[14px] leading-[1.45] text-muted m-0">{t.letterSub}</p>
              </div>
              <pre
                data-testid="letter-preview"
                className="whitespace-pre-wrap font-serif text-[13px] leading-[1.6] text-[#33403a] bg-[#FFFDF7] border border-[#E9E3D6] rounded-[14px] p-5 max-h-[340px] overflow-auto"
              >
                {adj.letter.text}
              </pre>

              <div className="flex flex-col gap-2.5">
                <span className="text-[13px] font-bold text-[#3a4b42]">{t.gateTitle}</span>
                <div className="flex gap-2.5 items-start p-3 bg-warn-bg border border-warn-line rounded-[12px]">
                  <span className="text-warn-ink flex-none mt-0.5">{Ico.lock}</span>
                  <span className="text-[12.5px] leading-[1.45] text-warn-ink">{t.gateNote}</span>
                </div>
              </div>

              {!confirming && !sent && (
                <button data-testid="send-btn" onClick={() => setConfirming(true)} className={primaryBtn}>
                  {Ico.lock}{t.sendCta}
                </button>
              )}

              {confirming && !sent && (
                <div data-testid="confirm-gate" className="flex flex-col gap-3 rounded-[15px] border border-warn-line bg-warn-bg p-4">
                  <span className="text-[13.5px] leading-[1.45] text-warn-ink font-medium">{t.gateNote}</span>
                  <div className="flex gap-2.5">
                    <button data-testid="confirm-send-btn" onClick={send} disabled={busy === "send"} className="flex-1 h-12 rounded-[12px] bg-forest text-[#F4F1E9] font-semibold disabled:opacity-60">
                      {busy === "send" ? t.sending : t.confirmCta}
                    </button>
                    <button onClick={() => setConfirming(false)} disabled={busy === "send"} className="flex-1 h-12 rounded-[12px] border border-line2 bg-white text-[#3a4b42] font-semibold">
                      {t.cancel}
                    </button>
                  </div>
                </div>
              )}

              <button
                data-testid="sc100-btn"
                onClick={downloadSc100}
                disabled={busy === "sc100"}
                className="flex items-center justify-center gap-2 w-full h-[50px] rounded-[13px] border-[1.5px] border-pine bg-white text-pine font-semibold text-[15px] disabled:opacity-60"
              >
                {Ico.doc}{busy === "sc100" ? t.sc100Gen : t.sc100Cta}
              </button>
            </section>
          </>
        )}

        {/* ===== Sent / success ===== */}
        {sent && (
          <section data-testid="sent-result" className="rounded-[24px] bg-paper border border-line shadow-card p-6 flex flex-col gap-5">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid place-items-center w-16 h-16 rounded-full bg-pine text-white shadow-btn">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              </span>
              <h2 className="font-serif text-[25px] font-semibold text-forest m-0 leading-tight">{t.sentTitle}</h2>
              <p className="text-[14px] text-muted leading-[1.5] m-0 max-w-[280px]">{t.sentSub}</p>
            </div>

            <div className="rounded-[18px] border border-line2 overflow-hidden">
              <div className="px-4 py-3 bg-forest text-[#EAF1EC] text-[12.5px] font-bold tracking-[0.4px]">{t.tracking}</div>
              <div className="p-4 flex flex-col gap-3">
                <div className="font-mono text-[17px] font-semibold text-forest tracking-[0.5px] select-all break-all" data-testid="tracking-number">
                  {sent.letter.trackingNumber}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px] m-0">
                  <dt className="text-label">{t.lobId}</dt>
                  <dd className="m-0 font-mono text-ink" data-testid="letter-id">{sent.letter.id}</dd>
                  <dt className="text-label">{t.carrier}</dt>
                  <dd className="m-0 text-ink">{sent.letter.carrier} · {sent.letter.expectedDeliveryDate}</dd>
                  <dt className="text-label">{t.verification}</dt>
                  <dd className="m-0 text-ink">{sent.verification.deliverability ?? sent.verification.error}</dd>
                </dl>
              </div>
            </div>

            {/* timeline */}
            <div className="flex flex-col px-1">
              <div className="flex gap-3 items-start">
                <div className="flex flex-col items-center self-stretch">
                  <span className="grid place-items-center w-[18px] h-[18px] rounded-full bg-pine text-white flex-none"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg></span>
                  <span className="w-0.5 flex-1 bg-cite-line min-h-[20px]" />
                </div>
                <div className="pb-4"><div className="text-[14px] font-bold text-ink">{t.tlSent}</div><div className="text-[12.5px] text-label">{sent.letter.id}</div></div>
              </div>
              <div className="flex gap-3 items-start">
                <div className="flex flex-col items-center self-stretch">
                  <span className="w-[18px] h-[18px] rounded-full border-[3px] border-pine bg-white flex-none dh-pulse" />
                  <span className="w-0.5 flex-1 bg-line2 min-h-[20px]" />
                </div>
                <div className="pb-4"><div className="text-[14px] font-bold text-ink">{t.tlTransit}</div><div className="text-[12.5px] text-label">USPS · {sent.letter.carrier}</div></div>
              </div>
              <div className="flex gap-3 items-start">
                <span className="w-[18px] h-[18px] rounded-full border-2 border-[#CDD6CE] bg-white flex-none" />
                <div><div className="text-[14px] font-bold text-faint">{t.tlDelivered}</div><div className="text-[12.5px] text-faint">{sent.letter.expectedDeliveryDate}</div></div>
              </div>
            </div>

            <a data-testid="render-url" href={sent.letter.renderUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full h-[50px] rounded-[13px] border-[1.5px] border-pine bg-white text-pine font-semibold text-[15px]">
              {Ico.doc}{t.viewPdf}
            </a>
          </section>
        )}

        {sc100 && (
          <p data-testid="sc100-status" className="rounded-[14px] bg-cite-bg text-cite-ink border border-cite-line px-4 py-3 text-[13.5px] font-semibold">
            {t.sc100Done(sc100.fields, sc100.kb)}
          </p>
        )}

        {/* ===== Footer disclosure (not legal advice) ===== */}
        <p className="rounded-[15px] bg-[#F1EFE8] border border-line2 px-4 py-3.5 text-[12px] leading-[1.5] text-muted">
          {t.footer}
        </p>
      </main>
      )}
    </div>
  );
}
