const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Sanitizes text for PDF Type1 WinAnsiEncoding and escapes PDF literal string characters.
 */
function sanitizePdfText(input) {
  if (!input) return '';
  return String(input)
    .replace(/₹/g, 'Rs. ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/•/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfString(str) {
  return sanitizePdfText(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Word-wraps text to fit within maxCharsPerLine.
 */
function wrapText(text, maxCharsPerLine) {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines = [];
  let currentLine = '';

  for (const word of words) {
    if (!currentLine) {
      currentLine = word;
    } else if ((currentLine + ' ' + word).length <= maxCharsPerLine) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Formats a date nicely for an official Indian Government Order.
 */
function formatOrderDate(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Generates PDF path commands for a circle centered at (cx, cy) with radius r.
 */
function circleCommands(cx, cy, r) {
  const k = 0.5522847498 * r;
  return [
    `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`,
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
  ].join('\n');
}

/**
 * Draws an Ashoka-inspired 16-spoke official emblem centered at (cx, cy).
 */
function drawOfficialEmblem(cx, cy, outerR) {
  const cmds = [];
  const innerR = outerR * 0.28;
  // Navy blue stroke
  cmds.push('0.106 0.212 0.365 RG');
  cmds.push('1.1 w');
  cmds.push(circleCommands(cx, cy, outerR));
  cmds.push('S');

  cmds.push('0.6 w');
  cmds.push(circleCommands(cx, cy, outerR * 0.86));
  cmds.push('S');

  cmds.push(circleCommands(cx, cy, innerR));
  cmds.push('S');

  // Gold center dot
  cmds.push('0.718 0.475 0.122 rg');
  cmds.push(circleCommands(cx, cy, innerR * 0.55));
  cmds.push('f');

  // 16 spokes
  cmds.push('0.106 0.212 0.365 RG');
  cmds.push('0.45 w');
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI * 2) / 16;
    const x1 = cx + Math.cos(angle) * innerR;
    const y1 = cy + Math.sin(angle) * innerR;
    const x2 = cx + Math.cos(angle) * (outerR * 0.86);
    const y2 = cy + Math.sin(angle) * (outerR * 0.86);
    cmds.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }
  return cmds.join('\n');
}

/**
 * Helper to place a single line of text at (x, y).
 */
function drawText(font, size, x, y, text, colorRgb = '0.07 0.09 0.13') {
  return [
    'BT',
    `${colorRgb} rg`,
    `/${font} ${size} Tf`,
    `1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`,
    `(${escapePdfString(text)}) Tj`,
    'ET',
  ].join('\n');
}

/**
 * Helper to place centered text at y within page width (595.28 pt).
 * Uses approximate average character width for standard PDF fonts.
 */
function drawCenteredText(font, size, y, text, colorRgb = '0.07 0.09 0.13') {
  const clean = sanitizePdfText(text);
  const avgFactor = font.includes('Bold') ? 0.52 : 0.48;
  const estWidth = clean.length * size * avgFactor;
  const x = Math.max(46, (595.28 - estWidth) / 2);
  return drawText(font, size, x, y, clean, colorRgb);
}

/**
 * Creates a professional, official Indian Government Order PDF 1.4 buffer.
 * Supports both (orderNumber, title, department, options) and (orderObject).
 */
function createPDFBuffer(orderNumberOrObj, titleArg, departmentArg, options = {}) {
  let orderNumber = 'GO-2026-000';
  let title = 'Official Government Order';
  let department = 'General Administration';
  let description = '';
  let category = 'Notification';
  let publicationDate = new Date();
  let status = 'published';

  if (orderNumberOrObj && typeof orderNumberOrObj === 'object') {
    const ord = orderNumberOrObj;
    orderNumber = ord.orderNumber || orderNumber;
    title = (ord.title && (ord.title.en || ord.title)) || title;
    department = ord.department || department;
    description = (ord.description && (ord.description.en || ord.description)) || '';
    category = ord.category || category;
    publicationDate = ord.publicationDate || publicationDate;
    status = ord.status || status;
  } else {
    orderNumber = orderNumberOrObj || orderNumber;
    title = titleArg || title;
    department = departmentArg || department;
    description = options.description || '';
    category = options.category || category;
    publicationDate = options.publicationDate || publicationDate;
    status = options.status || status;
  }

  const formattedDate = formatOrderDate(publicationDate);
  const docHash = crypto
    .createHash('sha256')
    .update(`${orderNumber}|${title}|${department}|${formattedDate}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();

  const statusLabel = String(status).toLowerCase() === 'draft' ? 'DRAFT (INTERNAL)' : 'PUBLISHED / OFFICIAL';
  const streamOps = [];

  // 1. Page Outer & Inner Official Gazette Frame (A4: 595.28 x 841.89)
  streamOps.push('0.106 0.212 0.365 RG'); // Navy
  streamOps.push('1.2 w');
  streamOps.push('28 28 539.28 785.89 re S');
  streamOps.push('0.45 0.50 0.58 RG');
  streamOps.push('0.5 w');
  streamOps.push('32 32 531.28 777.89 re S');

  // 2. Top Gazette Header
  streamOps.push(drawCenteredText('F2', 13.5, 788, 'THE OFFICIAL GAZETTE OF INDIA', '0.106 0.212 0.365'));
  streamOps.push(drawCenteredText('F5', 7.5, 774, 'EXTRAORDINARY   |   PART II - SECTION 3 - SUB-SECTION (ii)', '0.32 0.37 0.44'));
  streamOps.push(drawCenteredText('F3', 8.5, 761, 'PUBLISHED BY AUTHORITY', '0.22 0.26 0.32'));

  // 3. Tricolor Divider Bar (y = 750)
  const barX = 48;
  const barW = 499.28;
  const segW = barW / 3;
  streamOps.push(`0.957 0.510 0.122 rg ${barX} 749 ${segW.toFixed(2)} 2.5 re f`); // Saffron
  streamOps.push(`0.880 0.900 0.920 rg ${(barX + segW).toFixed(2)} 749 ${segW.toFixed(2)} 2.5 re f`); // White/Silver
  streamOps.push(`0.075 0.533 0.031 rg ${(barX + segW * 2).toFixed(2)} 749 ${segW.toFixed(2)} 2.5 re f`); // Green

  // 4. Official Emblem & Ministry / Department Header
  streamOps.push(drawOfficialEmblem(297.64, 722, 16));
  streamOps.push(drawCenteredText('F2', 12.5, 692, 'GOVERNMENT OF INDIA', '0.07 0.09 0.13'));
  streamOps.push(drawCenteredText('F5', 9.5, 678, `DEPARTMENT OF ${String(department).toUpperCase()}`, '0.106 0.212 0.365'));
  streamOps.push(drawCenteredText('F3', 8.5, 665, 'e-RajPatra Digital Gazette & Public Orders Portal', '0.38 0.43 0.50'));

  // Divider line
  streamOps.push('0.78 0.82 0.87 RG 0.7 w 48 656 m 547.28 656 l S');

  // 5. Metadata Box (Order No, Date, Category, Status)
  streamOps.push('0.965 0.975 0.988 rg 48 606 499.28 42 re f');
  streamOps.push('0.80 0.84 0.90 RG 0.6 w 48 606 499.28 42 re S');

  streamOps.push(drawText('F5', 8.5, 58, 633, 'ORDER NO.:', '0.32 0.37 0.44'));
  streamOps.push(drawText('F5', 9.5, 118, 633, orderNumber, '0.106 0.212 0.365'));

  streamOps.push(drawText('F5', 8.5, 58, 616, 'CATEGORY:', '0.32 0.37 0.44'));
  streamOps.push(drawText('F4', 9.0, 118, 616, category, '0.10 0.12 0.16'));

  streamOps.push(drawText('F5', 8.5, 330, 633, 'DATE OF ISSUE:', '0.32 0.37 0.44'));
  streamOps.push(drawText('F4', 9.0, 412, 633, formattedDate, '0.10 0.12 0.16'));

  streamOps.push(drawText('F5', 8.5, 330, 616, 'STATUS:', '0.32 0.37 0.44'));
  streamOps.push(drawText('F5', 8.5, 412, 616, statusLabel, statusLabel.includes('DRAFT') ? '0.72 0.28 0.05' : '0.075 0.45 0.18'));

  // 6. Document Type Heading
  streamOps.push(drawCenteredText('F2', 11.5, 582, 'NOTIFICATION / GOVERNMENT ORDER', '0.106 0.212 0.365'));
  streamOps.push('0.106 0.212 0.365 RG 0.8 w 200 578 m 395.28 578 l S');

  // 7. Subject Block
  let cursorY = 554;
  streamOps.push(drawText('F2', 10.5, 48, cursorY, 'Subject:', '0.106 0.212 0.365'));
  const subjectLines = wrapText(title, 74);
  subjectLines.forEach((line, idx) => {
    streamOps.push(drawText('F2', 10.5, idx === 0 ? 96 : 96, cursorY, line, '0.07 0.09 0.13'));
    cursorY -= 14;
  });

  cursorY -= 6;
  streamOps.push(`0.85 0.88 0.92 RG 0.5 w 48 ${cursorY.toFixed(2)} m 547.28 ${cursorY.toFixed(2)} l S`);
  cursorY -= 18;

  // 8. Formal Preamble
  const preamble = `In exercise of the powers conferred by the competent authority and in pursuance of public administrative policy, the Department of ${department} hereby notifies and issues the following official order for immediate cognizance, public record, and implementation:`;
  const preambleLines = wrapText(preamble, 90);
  for (const line of preambleLines) {
    streamOps.push(drawText('F1', 10, 48, cursorY, line, '0.12 0.14 0.18'));
    cursorY -= 14;
  }

  cursorY -= 8;

  // 9. Main Order Provisions (Description)
  if (description && sanitizePdfText(description).length > 0) {
    streamOps.push(drawText('F2', 10, 48, cursorY, '1. Order Particulars & Operative Directions:', '0.106 0.212 0.365'));
    cursorY -= 15;
    const descLines = wrapText(description, 88);
    for (const line of descLines) {
      if (cursorY < 235) break;
      streamOps.push(drawText('F1', 10, 62, cursorY, line, '0.10 0.12 0.16'));
      cursorY -= 14;
    }
    cursorY -= 8;
  }

  // 10. Standard Gazette Clauses
  const clauses = [
    {
      heading: description ? '2. Short Title & Commencement:' : '1. Short Title & Commencement:',
      body: `This Order may be cited as Official Order No. ${orderNumber} (${category}) and shall come into force with immediate effect from ${formattedDate}, unless otherwise specified.`,
    },
    {
      heading: description ? '3. Compliance & Implementation:' : '2. Compliance & Implementation:',
      body: `All concerned heads of departments, district administrative authorities, and nodal officers under the Department of ${department} are directed to ensure strict compliance and timely execution.`,
    },
    {
      heading: description ? '4. Authentication & Public Record:' : '3. Authentication & Public Record:',
      body: `Released for public record and official notification through the e-RajPatra Digital Gazette Portal. This electronic copy bears full authenticity for administrative reference.`,
    },
  ];

  for (const clause of clauses) {
    if (cursorY < 225) break;
    streamOps.push(drawText('F2', 9.5, 48, cursorY, clause.heading, '0.106 0.212 0.365'));
    cursorY -= 13;
    const lines = wrapText(clause.body, 88);
    for (const line of lines) {
      if (cursorY < 210) break;
      streamOps.push(drawText('F1', 9.5, 62, cursorY, line, '0.15 0.18 0.22'));
      cursorY -= 13;
    }
    cursorY -= 6;
  }

  // 11. Official Signature & Copy Forwarded Block (fixed lower section)
  const sigTopY = 192;
  streamOps.push(`0.78 0.82 0.87 RG 0.6 w 48 ${sigTopY} m 547.28 ${sigTopY} l S`);

  // Left: Copy forwarded to
  streamOps.push(drawText('F5', 8, 48, 174, 'Copy forwarded for information & necessary action to:', '0.106 0.212 0.365'));
  const copies = [
    '1. All District Magistrates / Heads of Departments',
    `2. Office of the Principal Secretary, ${department}`,
    '3. Controller of Publications, Official Gazette Archive',
    '4. Guard File / e-RajPatra Digital Repository',
  ];
  let copyY = 160;
  for (const c of copies) {
    streamOps.push(drawText('F1', 8, 48, copyY, c, '0.22 0.26 0.32'));
    copyY -= 12;
  }

  // Right: Circular Official Seal Stamp + Signatory
  const stampCx = 408;
  const stampCy = 136;
  streamOps.push('0.106 0.212 0.365 RG 0.9 w');
  streamOps.push(circleCommands(stampCx, stampCy, 24));
  streamOps.push('S');
  streamOps.push('0.5 w');
  streamOps.push(circleCommands(stampCx, stampCy, 20));
  streamOps.push('S');
  streamOps.push(drawText('F5', 5.5, stampCx - 16, stampCy + 4, 'e-RAJPATRA', '0.106 0.212 0.365'));
  streamOps.push(drawText('F5', 5.2, stampCx - 13, stampCy - 4, 'VERIFIED', '0.106 0.212 0.365'));

  streamOps.push(drawText('F3', 8.5, 442, 174, 'By Order & in the name of', '0.25 0.30 0.36'));
  streamOps.push(drawText('F3', 8.5, 442, 163, 'the Competent Authority,', '0.25 0.30 0.36'));
  streamOps.push(drawText('F2', 9, 442, 137, '(Authorized Signatory)', '0.106 0.212 0.365'));
  streamOps.push(drawText('F1', 8.5, 442, 124, 'Principal Secretary to Govt.', '0.15 0.18 0.22'));
  streamOps.push(drawText('F4', 7.5, 442, 113, sanitizePdfText(department).slice(0, 28), '0.32 0.37 0.44'));

  // 12. Footer
  streamOps.push('0.80 0.84 0.90 RG 0.6 w 48 64 m 547.28 64 l S');
  streamOps.push(
    drawText('F4', 7.5, 48, 49, `e-RajPatra Official Gazette Portal  |  Ref: ${orderNumber}`, '0.38 0.43 0.50')
  );
  streamOps.push(
    drawText('F6', 7.5, 368, 49, `Doc ID: ${docHash}  |  Page 1 of 1`, '0.38 0.43 0.50')
  );

  const contentStream = streamOps.join('\n');
  const streamLength = Buffer.byteLength(contentStream, 'utf8');

  // Assemble PDF objects with exact byte offsets
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R /F4 8 0 R /F5 9 0 R /F6 10 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    '7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>\nendobj\n',
    '8 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '9 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    '10 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n',
  ];

  let pdfBody = '%PDF-1.4\n';
  const offsets = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdfBody, 'utf8'));
    pdfBody += obj;
  }

  const xrefOffset = Buffer.byteLength(pdfBody, 'utf8');
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdfBody + xref + trailer, 'utf8');
}

/**
 * Ensures sample PDF exists on disk in uploads directory
 */
function ensureSamplePDF(orderNumberOrObj, title, department, options = {}) {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const orderNumber =
    orderNumberOrObj && typeof orderNumberOrObj === 'object'
      ? orderNumberOrObj.orderNumber
      : orderNumberOrObj;

  const filename = `order_${String(orderNumber).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const filePath = path.join(uploadsDir, filename);

  const shouldWrite =
    options.force ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).size < 2500;

  if (shouldWrite) {
    const buffer = createPDFBuffer(orderNumberOrObj, title, department, options);
    fs.writeFileSync(filePath, buffer);
  }

  return {
    filename,
    url: `/uploads/${filename}`,
    size: fs.statSync(filePath).size,
  };
}

function ensureFileOnDisk(filename, orderNumberOrObj, title, department, options = {}) {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const safeFilename = path.basename(filename);
  const filePath = path.join(uploadsDir, safeFilename);

  const shouldWrite =
    options.force ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).size < 2500;

  if (shouldWrite) {
    const buffer = createPDFBuffer(
      orderNumberOrObj,
      title || 'Official Gazette Document',
      department || 'General Administration',
      options
    );
    fs.writeFileSync(filePath, buffer);
  }

  return filePath;
}

module.exports = {
  createPDFBuffer,
  ensureSamplePDF,
  ensureFileOnDisk,
};
