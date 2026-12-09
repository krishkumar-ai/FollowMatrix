import type { IgUser } from "./followStats";

export type PdfReportData = {
  accountName: string;
  syncedAt: string;
  followersCount: number;
  followingCount: number;
  notFollowingBack: IgUser[];
  youDontFollowBack: IgUser[];
  mutuals: IgUser[];
  newUnfollowers?: string[];
  newFollowers?: string[];
  followBackRate?: number;
  reciprocityScore?: number;
  fanRatio?: number;
};

function sanitizePdfText(input: string): string {
  return String(input || "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

type DrawLine = {
  text: string;
  bold?: boolean;
  size?: number;
  color?: [number, number, number];
  indent?: number;
  gapAfter?: number;
};

function buildReportLines(data: PdfReportData): DrawLine[] {
  const dateLabel = new Date(data.syncedAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const lines: DrawLine[] = [
    {
      text: "FOLLOWMATRIX — PRO ANALYTICS REPORT",
      bold: true,
      size: 16,
      color: [0.51, 0.23, 0.71],
      gapAfter: 6,
    },
    {
      text: `Account: @${data.accountName || "instagram_user"}   |   Generated: ${dateLabel}`,
      size: 10,
      color: [0.35, 0.35, 0.42],
      gapAfter: 14,
    },
    { text: "EXECUTIVE SUMMARY", bold: true, size: 12, color: [0.1, 0.1, 0.15], gapAfter: 6 },
    {
      text: `Followers: ${data.followersCount}   |   Following: ${data.followingCount}   |   Mutuals: ${data.mutuals.length}`,
      size: 10.5,
      gapAfter: 4,
    },
    {
      text: `Doesn't Follow You Back: ${data.notFollowingBack.length}   |   You Don't Follow Back: ${data.youDontFollowBack.length}`,
      size: 10.5,
      gapAfter: 4,
    },
  ];

  if (typeof data.followBackRate === "number") {
    lines.push({
      text: `Follow-Back Rate: ${data.followBackRate}%   |   Reciprocity Score: ${data.reciprocityScore ?? 0}%   |   Fan Ratio: ${data.fanRatio ?? 1}x`,
      size: 10.5,
      color: [0.15, 0.35, 0.65],
      gapAfter: 12,
    });
  } else {
    lines[lines.length - 1].gapAfter = 12;
  }

  if (data.newUnfollowers && data.newUnfollowers.length > 0) {
    lines.push({
      text: `NEW UNFOLLOWERS SINCE PREVIOUS SCAN (${data.newUnfollowers.length})`,
      bold: true,
      size: 11.5,
      color: [0.85, 0.15, 0.15],
      gapAfter: 5,
    });
    for (const chunk of chunkUsers(data.newUnfollowers.map((u) => `@${u}`), 3)) {
      lines.push({ text: chunk, size: 9.5, indent: 8, gapAfter: 3 });
    }
    lines.push({ text: "", size: 8, gapAfter: 6 });
  }

  if (data.newFollowers && data.newFollowers.length > 0) {
    lines.push({
      text: `NEW FOLLOWERS SINCE PREVIOUS SCAN (${data.newFollowers.length})`,
      bold: true,
      size: 11.5,
      color: [0.1, 0.55, 0.3],
      gapAfter: 5,
    });
    for (const chunk of chunkUsers(data.newFollowers.map((u) => `@${u}`), 3)) {
      lines.push({ text: chunk, size: 9.5, indent: 8, gapAfter: 3 });
    }
    lines.push({ text: "", size: 8, gapAfter: 6 });
  }

  lines.push({
    text: `DOESN'T FOLLOW YOU BACK (${data.notFollowingBack.length})`,
    bold: true,
    size: 12,
    color: [0.85, 0.15, 0.15],
    gapAfter: 6,
  });
  if (data.notFollowingBack.length === 0) {
    lines.push({ text: "Everyone you follow follows you back.", size: 9.5, indent: 8, gapAfter: 8 });
  } else {
    for (const chunk of chunkUsers(
      data.notFollowingBack.map((u) => `@${u.username}`),
      3
    )) {
      lines.push({ text: chunk, size: 9.5, indent: 8, gapAfter: 3 });
    }
  }

  lines.push({ text: "", size: 8, gapAfter: 8 });
  lines.push({
    text: `WHO YOU DON'T FOLLOW BACK (${data.youDontFollowBack.length})`,
    bold: true,
    size: 12,
    color: [0.05, 0.45, 0.78],
    gapAfter: 6,
  });
  if (data.youDontFollowBack.length === 0) {
    lines.push({ text: "You follow back all your followers.", size: 9.5, indent: 8, gapAfter: 8 });
  } else {
    for (const chunk of chunkUsers(
      data.youDontFollowBack.map((u) => `@${u.username}`),
      3
    )) {
      lines.push({ text: chunk, size: 9.5, indent: 8, gapAfter: 3 });
    }
  }

  return lines;
}

function chunkUsers(items: string[], cols: number): string[] {
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += cols) {
    rows.push(
      items
        .slice(i, i + cols)
        .map((s) => s.padEnd(26, " "))
        .join("  ")
        .trimEnd()
    );
  }
  return rows;
}

export function generatePdfBytes(data: PdfReportData): Uint8Array {
  const lines = buildReportLines(data);
  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 42;
  const topY = 795;
  const bottomY = 50;

  const pagesContent: string[] = [];
  let cmds: string[] = [];
  let y = topY;

  const pushPage = () => {
    if (cmds.length > 0) {
      pagesContent.push(cmds.join("\n"));
      cmds = [];
    }
    y = topY;
  };

  for (const line of lines) {
    const size = line.size ?? 10;
    const step = size + (line.gapAfter ?? 4);
    if (y - step < bottomY) {
      pushPage();
    }
    if (line.text) {
      const font = line.bold ? "/F2" : "/F1";
      const [r, g, b] = line.color ?? [0.12, 0.12, 0.16];
      const x = marginX + (line.indent ?? 0);
      cmds.push(
        `BT ${font} ${size} Tf ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ${x} ${y.toFixed(
          1
        )} Td (${sanitizePdfText(line.text)}) Tj ET`
      );
    }
    y -= step;
  }
  pushPage();

  if (pagesContent.length === 0) {
    pagesContent.push("BT /F1 12 Tf 42 790 Td (FOLLOWMATRIX Report) Tj ET");
  }

  // Build PDF objects: 1=Catalog, 2=Pages, 3=Helvetica, 4=Helvetica-Bold, 5..=Page+Stream pairs
  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");

  const pageObjNums: number[] = [];
  for (let i = 0; i < pagesContent.length; i++) {
    pageObjNums.push(5 + i * 2);
  }

  objects.push(
    `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${
      pageObjNums.length
    } >>`
  );
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  for (let i = 0; i < pagesContent.length; i++) {
    const pageNum = 5 + i * 2;
    const contentNum = pageNum + 1;
    const footer = `\nBT /F1 8 Tf 0.50 0.50 0.55 rg 42 28 Td (FOLLOWMATRIX Pro Report - Page ${
      i + 1
    } of ${pagesContent.length}) Tj ET`;
    const stream = pagesContent[i] + footer;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>`
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteOffset = 0;

  const append = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  append("%PDF-1.4\n");
  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    append(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefStart = byteOffset;
  append(`xref\n0 ${objects.length + 1}\n`);
  append("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    append(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  append(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function downloadFollowMatrixPdf(data: PdfReportData): void {
  const bytes = generatePdfBytes(data);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const datePart = new Date(data.syncedAt).toISOString().slice(0, 10);
  const safeAccount = (data.accountName || "instagram").replace(/[^a-zA-Z0-9_.-]/g, "_");
  const a = document.createElement("a");
  a.href = url;
  a.download = `followmatrix-${safeAccount}-${datePart}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
