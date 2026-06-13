/**
 * SC-100 fill + read-back via MuPDF. MuPDF is the only engine that parses the
 * encrypted, XFA-hybrid official form (pdf-lib cannot). Imported dynamically so
 * the module loads in both the CLI gate and the Next server runtime.
 *
 * MuPDF stays OUT of the client bundle (server/CLI only) and is declared a Next
 * serverExternalPackage so its WASM is required at runtime, not webpack-bundled.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
async function openDoc(bytes: Uint8Array): Promise<any> {
  const mupdf: any = await import("mupdf");
  return mupdf.PDFDocument.openDocument(bytes, "application/pdf");
}

/** Set the given text fields on the SC-100 and return the filled PDF bytes. */
export async function fillSc100(
  values: Record<string, string>,
  source: Uint8Array
): Promise<Uint8Array> {
  const doc = await openDoc(source);
  const remaining = new Set(Object.keys(values));
  const pages = doc.countPages();
  for (let i = 0; i < pages; i++) {
    for (const w of doc.loadPage(i).getWidgets()) {
      const name: string = w.getName();
      if (name in values) {
        w.setTextValue(values[name]);
        remaining.delete(name);
      }
    }
  }
  if (remaining.size > 0) {
    throw new Error(`SC-100 fields not found: ${[...remaining].join(", ")}`);
  }
  const buf = doc.saveToBuffer("incremental");
  const u8: Uint8Array = buf.asUint8Array ? buf.asUint8Array() : buf;
  return new Uint8Array(u8);
}

/** Read back the current values of the named fields from a (filled) SC-100. */
export async function readSc100Fields(
  pdf: Uint8Array,
  names: string[]
): Promise<Record<string, string>> {
  const doc = await openDoc(pdf);
  const want = new Set(names);
  const out: Record<string, string> = {};
  const pages = doc.countPages();
  for (let i = 0; i < pages; i++) {
    for (const w of doc.loadPage(i).getWidgets()) {
      const name: string = w.getName();
      if (want.has(name)) out[name] = w.getValue();
    }
  }
  return out;
}
