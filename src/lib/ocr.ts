import { createWorker, OEM } from 'tesseract.js';
import type { DocumentType } from '../types';
import { maskIdNumber } from './masking';

export { maskIdNumber };

export interface OCRParseResult {
  rawText: string;
  confidence: number;
  holderName: string;
  dob: string;
  address: string;
  maskedId: string;
  isUnreadable: boolean;
  unreadableReason?: string;
}

/**
 * Extract structured ID fields from raw OCR text (Aadhaar, Ration Card, Bank Passbook, etc.).
 */
export function parseDocumentOCRText(rawText: string, confidence: number): OCRParseResult {
  const normalized = rawText.replace(/\r/g, '').trim();
  const lines = normalized
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2);

  const alphaCount = (normalized.match(/[a-zA-Z0-9]/g) || []).length;
  const isUnreadable = confidence < 42 || alphaCount < 12;

  let holderName = '';
  let dob = '';
  let address = '';
  let rawId = '';

  // 1. Explicit Name line (e.g., "Name: Lakshmi Devi" or line before DOB)
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const nameLabelMatch = line.match(
      /(?:^|\b)(?:name|holder|account\s*holder|beneficiary)\s*[:\-]\s*([A-Za-z][A-Za-z.\s]{2,40})/i
    );
    if (nameLabelMatch && !holderName) {
      holderName = nameLabelMatch[1].trim();
    }

    const dobMatch = line.match(
      /(?:DOB|Date\s*of\s*Birth|Year\s*of\s*Birth|YOB)?\s*[:\-]?\s*(\d{2}[/-]\d{2}[/-](?:19|20)\d{2}|(?:19|20)\d{2})/i
    );
    if (dobMatch && !dob && !/(issue|print|valid|checked)/i.test(line)) {
      dob = dobMatch[1];
    }

    const addrMatch = line.match(/(?:address|addr|village|ward|taluk)\s*[:\-]?\s*(.+)/i);
    if (addrMatch && !address) {
      address = addrMatch[1].trim();
    }

    // Aadhaar 12-digit or ration/account ID patterns (require word boundary + digits in alnum ID)
    const aadhaarMatch = line.match(/\b(\d{4}\s?\d{4}\s?\d{4})\b/);
    if (aadhaarMatch && !rawId) {
      rawId = aadhaarMatch[1];
    } else {
      const alnumId = line.match(/\b(?:ID|No\.?|Account|A\/C|RC)\s*[:\-]\s*([A-Z0-9\-\/]*\d[A-Z0-9\-\/]{4,17})/i);
      if (alnumId && !rawId) {
        rawId = alnumId[1];
      }
    }
  }

  // Fallback name heuristic: first clean alphabetic line that isn't a government header
  if (!holderName) {
    const headerBlacklist = /(government|india|aadhaar|uidai|ration|bank|passbook|state|republic|card)/i;
    const candidate = lines.find(
      (l) => !headerBlacklist.test(l) && /^[A-Za-z][A-Za-z.\s]{3,35}$/.test(l)
    );
    if (candidate) holderName = candidate;
  }

  return {
    rawText: normalized,
    confidence: Math.round(confidence),
    holderName,
    dob,
    address,
    maskedId: maskIdNumber(rawId),
    isUnreadable,
    unreadableReason: isUnreadable
      ? 'Photo looks blurry or too dark to read clearly. Please retake in bright light or edit fields manually.'
      : undefined
  };
}

/**
 * Run Tesseract.js OCR strictly using bundled local assets in /public/tesseract and /public/tessdata.
 */
export async function runLocalDocumentOCR(
  imageSource: string | File | Blob,
  onProgress?: (pct: number, status: string) => void
): Promise<OCRParseResult> {
  let latestStatus = 'Starting OCR engine';
  const baseUrl =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    '/';
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: `${baseUrl}tesseract/worker.min.js`,
    corePath: `${baseUrl}tesseract`,
    langPath: `${baseUrl}tessdata`,
    workerBlobURL: false,
    logger: (msg) => {
      if (msg.status) {
        latestStatus = msg.status;
      }
      if (typeof msg.progress === 'number') {
        onProgress?.(Math.round(msg.progress * 100), latestStatus);
      }
    }
  });

  try {
    const result = await worker.recognize(imageSource);
    const text = result?.data?.text || '';
    const confidence = result?.data?.confidence ?? 0;
    onProgress?.(100, 'Complete');
    return parseDocumentOCRText(text, confidence);
  } finally {
    await worker.terminate();
  }
}

/**
 * Generates a crisp synthetic document photo (PNG Data URL) on an HTML canvas for testing
 * the real Tesseract.js OCR pipeline when no physical paper card is next to the user.
 */
export function renderTestDocumentPhoto(
  docType: DocumentType,
  variant: 'matching' | 'mismatch'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clean high-contrast header band
  ctx.fillStyle = docType === 'ration_card' ? '#9a3412' : '#1e3a8a';
  ctx.fillRect(0, 0, canvas.width, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  const title =
    docType === 'aadhaar'
      ? 'GOVERNMENT SAMPLE IDENTITY CARD'
      : docType === 'ration_card'
        ? 'STATE FOOD & RATION CARD'
        : docType === 'bank_passbook'
          ? 'GRAMIN BANK PASSBOOK'
          : 'OFFICIAL CERTIFICATE SAMPLE';
  ctx.fillText(title, 36, 52);

  // High-contrast printed fields for reliable OCR recognition
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 30px monospace';
  const nameLine =
    variant === 'mismatch' && docType === 'ration_card'
      ? 'Name: Laxmi Devi K'
      : 'Name: Lakshmi Devi';
  ctx.fillText(nameLine, 42, 165);

  ctx.font = '26px monospace';
  ctx.fillText('DOB: 12-04-1964', 42, 235);
  ctx.fillText('Address: Ward 4 Hosakote Bengaluru Karnataka', 42, 305);

  const idLine =
    docType === 'aadhaar'
      ? 'ID: 4821 9034 4821'
      : docType === 'ration_card'
        ? 'ID: RC992014'
        : 'ID: ACCT7730';
  ctx.fillText(idLine, 42, 385);

  ctx.fillStyle = '#4b5563';
  ctx.font = '20px sans-serif';
  ctx.fillText('FICTIONAL SAMPLE FOR PROTOTYPE OCR VERIFICATION', 42, 480);

  return canvas.toDataURL('image/png');
}
