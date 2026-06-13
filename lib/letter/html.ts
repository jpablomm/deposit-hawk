/** Render the demand letter as a full HTML document for Lob to print. */

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderLetterHtml(subject: string, bodyText: string): string {
  const body = esc(bodyText).replace(/\n/g, "<br/>");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: letter; margin: 0; }
    body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #111; margin: 1in; }
    .subject { font-weight: 700; margin-bottom: 18px; }
  </style></head><body><div class="subject">${esc(subject)}</div><div>${body}</div></body></html>`;
}
