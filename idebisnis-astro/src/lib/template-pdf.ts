/* Pembuat PDF dokumen Template SOP di sisi klien: satu standar
   dokumen untuk semua blueprint — kop kategori + nomor dokumen,
   judul, Tujuan, Kapan dipakai, lalu bagian bernomor (1, 2, ...)
   dengan poin bernomor bertingkat (1.1, 1.2, ...) yang sama persis
   dengan tampilan pembaca dan hasil salin teks. PDF disusun manual
   (Helvetica bawaan PDF, A4) supaya unduhan tetap jalan tanpa
   pustaka tambahan dan tanpa server. */

export interface TemplatePdfInput {
  /** Mis. "Dokumen 1 dari 9 · SOP pesanan" */
  kicker: string;
  title: string;
  /** Mis. "Snack Box Rumahan · Ide Bisnis Kasirsolo" */
  subtitle: string;
  purpose: string;
  useWhen: string;
  sections: { heading: string; items: string[] }[];
  /** Kaki halaman kiri, mis. "Ide Bisnis Kasirsolo · Snack Box Rumahan" */
  footer: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56;
const CONTENT_W = PAGE_W - MARGIN * 2;
const TOP = PAGE_H - 58;
const BOTTOM = 64;

const INK = "0.13 0.10 0.08";
const MUTED = "0.33 0.22 0.12";
const ACCENT = "0.68 0.27 0.01";
const SOFT = "1 0.945 0.894";
const LINE = "0.94 0.87 0.81";

/* Teks PDF memakai WinAnsiEncoding: petakan tanda baca umum ke
   kode WinAnsi-nya, buang/ganti karakter di luar itu (mis. emoji
   dari isian personalisasi) supaya file tetap valid. */
const WIN_ANSI: Record<string, number> = {
  "€": 128, "‚": 130, "„": 132, "…": 133, "†": 134, "‡": 135,
  "‰": 137, "‹": 139, "Œ": 140, "‘": 145, "’": 146, "“": 147,
  "”": 148, "•": 149, "–": 150, "—": 151, "˜": 152, "™": 153,
  "›": 155, "œ": 156, "Ÿ": 159,
};

function pdfText(text: string): string {
  let out = "";
  for (const ch of text.replaceAll("✓", "").replace(/\s+/g, " ").trim()) {
    const code = ch.codePointAt(0) ?? 63;
    const mapped = WIN_ANSI[ch];
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (code >= 32 && code <= 126) out += ch;
    else if (mapped !== undefined) out += `\\${mapped.toString(8).padStart(3, "0")}`;
    else if (code >= 160 && code <= 255)
      out += `\\${code.toString(8).padStart(3, "0")}`;
    else out += "?";
  }
  return out;
}

/* Perkiraan lebar Helvetica per karakter (fraksi ukuran font),
   sengaja sedikit longgar supaya baris tidak pernah meluber. */
function charWidth(ch: string): number {
  if (ch === " ") return 0.28;
  if ("ijlI.,:;!'|".includes(ch)) return 0.29;
  if ("ftr-()[]{}/\\".includes(ch)) return 0.37;
  if (ch >= "0" && ch <= "9") return 0.56;
  if ("mwMW".includes(ch)) return 0.9;
  if (ch >= "A" && ch <= "Z") return 0.73;
  if (ch === "_") return 0.56;
  if (ch === "@") return 0.98;
  if (ch === "%") return 0.89;
  if (ch === "&") return 0.67;
  if ("+=<>#*?\"$".includes(ch)) return 0.58;
  return 0.56;
}

function textWidth(text: string, size: number, bold: boolean): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return w * size * (bold ? 1.04 : 1.01);
}

/* Pecah teks jadi baris yang muat; kata sangat panjang (garis isian
   formulir "____________") dipotong per potongan yang muat. */
function wrapText(
  text: string,
  size: number,
  bold: boolean,
  maxWidth: number,
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  const pushWord = (word: string) => {
    let rest = word;
    while (textWidth(rest, size, bold) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > maxWidth)
        cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  };
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size, bold) <= maxWidth) line = candidate;
    else {
      if (line) lines.push(line);
      line = "";
      pushWord(word);
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

interface DrawLine {
  text: string;
  x: number;
  size: number;
  bold: boolean;
  color: string;
  leading: number;
  gapBefore?: number;
  /** Nomor poin di kolom kiri (hanging indent), mis. "1.1" */
  number?: string;
  /** Latar lembut selebar konten di belakang baris (judul bagian) */
  band?: boolean;
  rule?: boolean;
}

export function buildTemplatePdf(input: TemplatePdfInput): Blob {
  const lines: DrawLine[] = [
    {
      text: input.kicker.toUpperCase(),
      x: MARGIN, size: 8.5, bold: true, color: ACCENT, leading: 12,
    },
  ];
  for (const [i, part] of wrapText(input.title, 20, true, CONTENT_W).entries())
    lines.push({
      text: part, x: MARGIN, size: 20, bold: true, color: INK,
      leading: 25, gapBefore: i === 0 ? 6 : 0,
    });
  lines.push({
    text: input.subtitle, x: MARGIN, size: 10.5, bold: false,
    color: MUTED, leading: 15, gapBefore: 4,
  });
  lines.push({
    text: "", x: MARGIN, size: 4, bold: false, color: INK,
    leading: 4, gapBefore: 8, rule: true,
  });

  const labelBlock = (label: string, body: string) => {
    lines.push({
      text: label, x: MARGIN, size: 10, bold: true, color: ACCENT,
      leading: 14, gapBefore: 14,
    });
    for (const part of wrapText(body, 10.5, false, CONTENT_W))
      lines.push({
        text: part, x: MARGIN, size: 10.5, bold: false, color: MUTED,
        leading: 15.5, gapBefore: 2,
      });
  };
  labelBlock("Tujuan dokumen", input.purpose);
  labelBlock("Kapan dipakai", input.useWhen);

  input.sections.forEach((section, si) => {
    const heading = `${si + 1}. ${section.heading}`;
    wrapText(heading, 13, true, CONTENT_W - 24).forEach((part, i) =>
      lines.push({
        text: part, x: MARGIN + 12, size: 13, bold: true, color: INK,
        leading: 19, gapBefore: i === 0 ? 20 : 0, band: true,
      }),
    );
    section.items.forEach((item, ii) => {
      const number = `${si + 1}.${ii + 1}`;
      wrapText(item, 10.5, false, CONTENT_W - 40).forEach((part, i) =>
        lines.push({
          text: part, x: MARGIN + 40, size: 10.5, bold: false,
          color: MUTED, leading: 15.5,
          gapBefore: i === 0 ? 8 : 0,
          number: i === 0 ? number : undefined,
        }),
      );
    });
  });

  /* Bagi baris ke halaman; judul bagian tidak ditinggal sendirian
     di kaki halaman. */
  const pages: { line: DrawLine; y: number }[][] = [];
  let page: { line: DrawLine; y: number }[] = [];
  let y = TOP;
  const newPage = () => {
    pages.push(page);
    page = [];
    y = TOP;
  };
  lines.forEach((line, idx) => {
    const need = (line.gapBefore ?? 0) + line.leading;
    const next = lines[idx + 1];
    const keepWithNext = line.band && next ? next.leading + 8 : 0;
    if (page.length && y - need - keepWithNext < BOTTOM) newPage();
    y -= line.gapBefore ?? 0;
    y -= line.leading;
    page.push({ line, y: y + line.leading - line.size });
  });
  pages.push(page);

  const pageStreams = pages.map((entries, pi) => {
    const ops: string[] = [];
    if (pi > 0) {
      ops.push(
        `BT /F2 9 Tf ${MUTED} rg 1 0 0 1 ${MARGIN} ${PAGE_H - 40} Tm (${pdfText(input.title)}) Tj ET`,
        `${LINE} RG 0.7 w ${MARGIN} ${PAGE_H - 48} m ${PAGE_W - MARGIN} ${PAGE_H - 48} l S`,
      );
    }
    for (const { line, y: baseline } of entries) {
      if (line.band)
        ops.push(
          `${SOFT} rg ${MARGIN} ${baseline - 6} ${CONTENT_W} ${line.leading + 4} re f`,
        );
      if (line.rule)
        ops.push(
          `${ACCENT} RG 1.6 w ${MARGIN} ${baseline + 2} m ${PAGE_W - MARGIN} ${baseline + 2} l S`,
        );
      if (line.number)
        ops.push(
          `BT /F2 ${line.size} Tf ${ACCENT} rg 1 0 0 1 ${MARGIN} ${baseline} Tm (${pdfText(line.number)}) Tj ET`,
        );
      if (line.text)
        ops.push(
          `BT /${line.bold ? "F2" : "F1"} ${line.size} Tf ${line.color} rg 1 0 0 1 ${line.x} ${baseline} Tm (${pdfText(line.text)}) Tj ET`,
        );
    }
    const pageLabel = `Halaman ${pi + 1} dari ${pages.length}`;
    ops.push(
      `${LINE} RG 0.7 w ${MARGIN} 48 m ${PAGE_W - MARGIN} 48 l S`,
      `BT /F1 8.5 Tf ${MUTED} rg 1 0 0 1 ${MARGIN} 36 Tm (${pdfText(input.footer)}) Tj ET`,
      `BT /F1 8.5 Tf ${MUTED} rg 1 0 0 1 ${PAGE_W - MARGIN - textWidth(pageLabel, 8.5, false)} 36 Tm (${pdfText(pageLabel)}) Tj ET`,
    );
    return ops.join("\n");
  });

  /* Rakit objek PDF + tabel xref dengan offset byte yang tepat. */
  const objects: string[] = [];
  const addObject = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  /* Objek 1 = katalog dan 2 = daftar halaman disisipkan di depan
     saat perakitan, jadi rujukan font/halaman di sini digeser +2. */
  const fontId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  );
  const fontBoldId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  );
  const pageIds: number[] = [];
  for (const stream of pageStreams) {
    const contentId = addObject(
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
    const pageId = addObject(
      `<< /Type /Page /Parent PAGES_ID 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${fontId + 2} 0 R /F2 ${fontBoldId + 2} 0 R >> >> ` +
        `/Contents ${contentId + 2} 0 R >>`,
    );
    pageIds.push(pageId + 2);
  }
  const pagesObj =
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] ` +
    `/Count ${pageIds.length} >>`;
  const catalogObj = "<< /Type /Catalog /Pages 2 0 R >>";
  const infoObj =
    `<< /Title (${pdfText(input.title)}) ` +
    `/Author (Ide Bisnis Kasirsolo) /Creator (Ide Bisnis Kasirsolo) >>`;
  const all = [
    catalogObj,
    pagesObj,
    ...objects.map((body) => body.replaceAll("PAGES_ID", "2")),
    infoObj,
  ];

  let pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets: number[] = [];
  all.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = pdf.length;
  pdf += `xref\n0 ${all.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf +=
    `trailer\n<< /Size ${all.length + 1} /Root 1 0 R /Info ${all.length} 0 R >>\n` +
    `startxref\n${xrefAt}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1)
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: "application/pdf" });
}
