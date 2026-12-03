/**
 * Minimal, standards-compliant PDF 1.4 generator that embeds a baseline JPEG
 * stream directly using /DCTDecode without any external library overhead.
 */
export async function createSingleImagePdfBlob(
  jpegBlob: Blob,
  imageWidth: number,
  imageHeight: number
): Promise<Blob> {
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const encoder = new TextEncoder();

  // Scale MediaBox so small exam images (e.g., 140x60) still display at a comfortable
  // size in PDF viewers while preserving the exact aspect ratio.
  const minDisplayPoints = 320;
  const maxSide = Math.max(imageWidth, imageHeight, 1);
  const scale = maxSide < minDisplayPoints ? minDisplayPoints / maxSide : 1;
  const pageWidth = Number((imageWidth * scale).toFixed(2));
  const pageHeight = Number((imageHeight * scale).toFixed(2));

  const contentStream = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im0 Do\nQ\n`;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };

  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // 1: Catalog
  offsets.push(cursor);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(cursor);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(cursor);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (JPEG DCTDecode)
  offsets.push(cursor);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // 5: Page Content Stream
  offsets.push(cursor);
  pushText(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // Cross-reference table
  const xrefOffset = cursor;
  pushText(`xref\n0 ${offsets.length + 1}\n`);
  pushText('0000000000 65535 f \n');
  for (const offset of offsets) {
    pushText(`${String(offset).padStart(10, '0')} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}
