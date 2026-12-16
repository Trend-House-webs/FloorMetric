export interface PdfReportData {
  title: string;
  subtitle?: string;
  unitLabel: string;
  inputs: { label: string; value: string }[];
  kpis: { label: string; value: string }[];
  tableHeaders?: string[];
  tableRows?: string[][];
  assumptions: string[];
  svgElement?: SVGSVGElement | null;
  filename: string;
}

function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '');
  // Neutralize CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(headers: string[], rows: (string | number)[][], filename: string): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function downloadSvg(svgElement: SVGSVGElement | null, filename: string): void {
  if (!svgElement) return;
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  const serializer = new XMLSerializer();
  const source = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`);
}

export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

async function svgToPngDataUrl(svgElement: SVGSVGElement): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const viewBox = svgElement.getAttribute('viewBox');
    let vbW = 720;
    let vbH = 440;
    if (viewBox) {
      const parts = viewBox.split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        vbW = parts[2];
        vbH = parts[3];
      }
    }
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1600, Math.round(vbW * scale));
    canvas.height = Math.min(1200, Math.round(vbH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const clone = svgElement.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(canvas.width));
    clone.setAttribute('height', String(canvas.height));
    const svgStr = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG image load failed'));
      img.src = url;
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  }
}

export async function downloadPdfReport(report: PdfReportData): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 16;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(8, 123, 114);
  doc.text('FloorMetric', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 84, 103);
  doc.text(`Units: ${report.unitLabel}  |  Generated ${new Date().toISOString().slice(0, 10)}`, pageWidth - margin, y, {
    align: 'right',
  });
  y += 6;

  doc.setDrawColor(220, 227, 232);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(16, 24, 40);
  doc.text(report.title, margin, y);
  y += 6;

  if (report.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 84, 103);
    const subLines = doc.splitTextToSize(report.subtitle, contentWidth);
    doc.text(subLines, margin, y);
    y += subLines.length * 4.5 + 3;
  }

  // KPI strip
  if (report.kpis.length > 0) {
    ensureSpace(22);
    const boxW = (contentWidth - (report.kpis.length - 1) * 3) / report.kpis.length;
    report.kpis.forEach((kpi, idx) => {
      const bx = margin + idx * (boxW + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(220, 227, 232);
      doc.roundedRect(bx, y, boxW, 17, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(16, 24, 40);
      doc.text(String(kpi.value).slice(0, 22), bx + boxW / 2, y + 7.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 84, 103);
      doc.text(String(kpi.label).slice(0, 28), bx + boxW / 2, y + 13, { align: 'center' });
    });
    y += 23;
  }

  // Diagram if present
  if (report.svgElement) {
    const png = await svgToPngDataUrl(report.svgElement);
    if (png) {
      const maxDiagramH = 82;
      const ratio = png.height / png.width;
      let drawW = contentWidth;
      let drawH = drawW * ratio;
      if (drawH > maxDiagramH) {
        drawH = maxDiagramH;
        drawW = drawH / ratio;
      }
      ensureSpace(drawH + 8);
      const xOffset = margin + (contentWidth - drawW) / 2;
      doc.setDrawColor(220, 227, 232);
      doc.rect(margin, y, contentWidth, drawH + 4);
      doc.addImage(png.dataUrl, 'PNG', xOffset, y + 2, drawW, drawH);
      y += drawH + 10;
    }
  }

  // Inputs
  if (report.inputs.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 24, 40);
    doc.text('Project Inputs', margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    report.inputs.forEach((item, idx) => {
      ensureSpace(6);
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 3.5, contentWidth, 5.5, 'F');
      }
      doc.setTextColor(71, 84, 103);
      doc.text(item.label, margin + 2, y);
      doc.setTextColor(16, 24, 40);
      doc.text(String(item.value), pageWidth - margin - 2, y, { align: 'right' });
      y += 5.5;
    });
    y += 4;
  }

  // Detailed breakdown table
  if (report.tableHeaders && report.tableRows && report.tableRows.length > 0) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 24, 40);
    doc.text('Detailed Breakdown', margin, y);
    y += 5;

    const colCount = report.tableHeaders.length;
    const colW = contentWidth / colCount;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 3.5, contentWidth, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(16, 24, 40);
    report.tableHeaders.forEach((h, ci) => {
      doc.text(String(h).slice(0, 22), margin + ci * colW + 1.5, y);
    });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const maxRows = Math.min(report.tableRows.length, 45);
    for (let ri = 0; ri < maxRows; ri++) {
      ensureSpace(5.5);
      const row = report.tableRows[ri];
      if (ri % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 3.5, contentWidth, 5, 'F');
      }
      doc.setTextColor(16, 24, 40);
      row.forEach((cell, ci) => {
        doc.text(String(cell ?? '').slice(0, 24), margin + ci * colW + 1.5, y);
      });
      y += 5;
    }
    if (report.tableRows.length > maxRows) {
      doc.setTextColor(71, 84, 103);
      doc.text(`Showing first ${maxRows} of ${report.tableRows.length} rows. Export CSV for the full schedule.`, margin, y + 2);
      y += 6;
    } else {
      y += 3;
    }
  }

  // Assumptions
  if (report.assumptions.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(16, 24, 40);
    doc.text('Assumptions & Notes', margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 84, 103);
    report.assumptions.forEach((note) => {
      const lines = doc.splitTextToSize(`• ${note}`, contentWidth);
      ensureSpace(lines.length * 4 + 2);
      doc.text(lines, margin, y);
      y += lines.length * 4 + 1;
    });
  }

  doc.save(report.filename.endsWith('.pdf') ? report.filename : `${report.filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const STORAGE_PREFIX = 'floormetric_saved_v1_';

export function saveProjectToDevice<T>(slug: string, state: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(`${STORAGE_PREFIX}${slug}`, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadProjectFromDevice<T>(slug: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${slug}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function clearProjectFromDevice(slug: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(`${STORAGE_PREFIX}${slug}`);
  } catch {
    // ignore
  }
}
