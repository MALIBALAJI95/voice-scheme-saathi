/**
 * Pure string masking helper kept separate from Tesseract OCR so main bundle stays tiny.
 */
export function maskIdNumber(rawId: string): string {
  const clean = rawId.replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.length <= 4) return 'XXXX';
  const tail = clean.slice(-4);
  if (/^\d{12}$/.test(clean)) {
    return `XXXX-XXXX-${tail}`;
  }
  return `XXXX-${tail}`;
}
